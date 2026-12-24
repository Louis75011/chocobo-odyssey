"use strict";

/* Grand Prix des Chariots (FF7) and Slalom aux Ballons (FF10). */

const raceCanvas = document.getElementById('canvas-race');
const raceCtx = raceCanvas.getContext('2d');
const BALLOON_FINISH = 2250;
const raceState = {
    running: false, type: 'gp', mode: '1p', elapsed: 0,
    racers: [], waypoints: [], mud: [], pads: [], balloons: [], birds: [],
    partyParticipants: null, diff: null
};

function updateRaceLabels() {
    const t = document.getElementById('race-type').value;
    document.getElementById('race-title').textContent = t === 'gp'
        ? '🏁 GRAND PRIX DES CHARIOTS (GOLD SAUCER)'
        : '🎈 SLALOM AUX BALLONS (PLAINE FÉLICITÉ FF10)';
    document.getElementById('race-desc').textContent = t === 'gp'
        ? '3 tours ! Gérez votre Endurance pour le Turbo et évitez la boue.'
        : 'Foncez vers l’arrivée : chaque ballon retire 3 secondes, chaque oiseau en ajoute 3.';
    document.getElementById('race-progress-lbl').textContent = t === 'gp' ? 'Tour :' : 'Ballons :';
}

function initRaceIdle() {
    document.getElementById('race-overlay').classList.add('hidden');
    document.getElementById('race-time').textContent = '0.0s';
    document.getElementById('race-progress').textContent = document.getElementById('race-type').value === 'gp' ? '1 / 3' : '🎈0 | 🦅0';
    document.getElementById('race-p1-stam').style.width = '100%';
    document.getElementById('race-p2-stam').style.width = '100%';
    raceState.racers = [];
    raceCtx.fillStyle = '#15803d'; raceCtx.fillRect(0, 0, 800, 440);
    raceCtx.fillStyle = '#fde047'; raceCtx.font = 'bold 20px Georgia'; raceCtx.textAlign = 'center';
    raceCtx.fillText('APPUYEZ SUR « DÉPART ! » POUR LANCER LA COURSE', 400, 226);
}

function startRaceGame(partyPlayers = null, forcedType = null) {
    if (!partyPlayers && partyState.inMiniGame) return;
    if (!partyPlayers && raceState.running) {
        Salle.confirm('Abandonner la course en cours et recommencer ?', { ok: 'Recommencer' }).then(yes => {
            if (yes) { raceState.running = false; startRaceGame(); }
        });
        return;
    }
    audio.init();
    raceState.partyParticipants = partyPlayers;
    if (forcedType) document.getElementById('race-type').value = forcedType;
    raceState.type = document.getElementById('race-type').value;
    raceState.mode = partyPlayers ? 'party' : document.getElementById('race-players').value;
    raceState.running = true;
    raceState.elapsed = 0;
    raceState.diff = currentDiff();
    document.getElementById('race-overlay').classList.add('hidden');
    updateRaceLabels();

    const eff = getEffectiveStats();
    const diff = raceState.diff;

    // slot: rank of the local player (0 to 3), -1 for the computer.
    const entrant = (pp, i) => ({
        partyId: i, name: pp.name, isHuman: pp.isHuman, slot: pp.isHuman ? pp.humanSlot - 1 : -1,
        ai: pp.isHuman ? null : aiProfile(pp.aiLevel), plumage: pp.plumage, cart: pp.cart || 'sulky'
    });
    const rival = (partyId, name, plumage, cart) => ({ partyId, name, isHuman: false, slot: -1, ai: diff, plumage, cart });
    const human = (partyId, name, slot, plumage, cart) => ({ partyId, name, isHuman: true, slot, ai: null, plumage, cart });
    const two = raceState.mode === '2p';

    if (raceState.type === 'gp') {
        raceState.waypoints = [
            { x: 400, y: 370 }, { x: 665, y: 360 }, { x: 710, y: 220 }, { x: 645, y: 80 },
            { x: 400, y: 90 },  { x: 155, y: 80 },  { x: 90,  y: 220 }, { x: 135, y: 360 }
        ];
        raceState.mud  = [{ x: 540, y: 360, r: 28 }, { x: 260, y: 85, r: 28 }];
        raceState.pads = [{ x: 705, y: 220, r: 22 }, { x: 95,  y: 220, r: 22 }];

        const totalLaps = partyPlayers ? 2 : 3;
        const baseList = partyPlayers
            ? partyPlayers.map((pp, i) => {
                const e = entrant(pp, i);
                return { ...e, speed: (i === 0 ? eff.speed : 18 + i * 2) * (e.ai ? e.ai.speed : 1), stamina: 22, agility: 20, yOff: -18 + i * 12 };
            })
            : [
                { ...human(0, `${gameState.name} (J1)`, 0, gameState.plumage, gameState.cart), speed: eff.speed, stamina: eff.stamina, agility: eff.agility, yOff: -14 },
                { ...(two ? human(1, 'Joueur 2', 1, 'black', 'magitek') : rival(1, 'Teioh (IA)', 'black', 'magitek')), speed: Math.max(16, eff.speed + 1) * (two ? 1 : diff.speed), stamina: 22, agility: 18, yOff: 14 },
                { ...rival(2, 'Choco-Cid (IA)', 'blue', 'sulky'), speed: Math.max(14, eff.speed - 1) * diff.speed, stamina: 20, agility: 24, yOff: -24 },
                { ...rival(3, 'Lady Yuffie (IA)', 'green', 'royal'), speed: Math.max(13, eff.speed - 2) * diff.speed, stamina: 18, agility: 20, yOff: 24 }
            ];

        raceState.racers = baseList.map(c => ({
            ...c, x: 340, y: 370 + c.yOff, vx: 0, vy: 0, dir: 1, stam: 100,
            wp: 0, lap: 1, maxLaps: totalLaps, finished: false, time: 0, frame: 0, boost: false
        }));
    } else {
        raceState.balloons = [];
        raceState.birds = [];
        for (let i = 0; i < 18; i++) {
            raceState.balloons.push({ x: 280 + i * 110, y: 65 + Math.random() * 310, taken: false, gold: i % 5 === 0 });
        }
        const birds = partyPlayers ? 11 : diff.birds;
        for (let i = 0; i < birds; i++) {
            raceState.birds.push({ x: 520 + i * (1980 / birds), y: 60 + Math.random() * 320, vx: -2.4 - Math.random() * 1.3, vy: (Math.random() - 0.5) * 1.8 });
        }

        const baseList = partyPlayers
            ? partyPlayers.map((pp, i) => {
                const e = entrant(pp, i);
                return { ...e, speed: (i === 0 ? eff.speed : 18 + i * 2) * (e.ai ? e.ai.speed : 1), agility: 20, y: 90 + i * 85 };
            })
            : [
                { ...human(0, `${gameState.name} (J1)`, 0, gameState.plumage, gameState.cart), speed: eff.speed, agility: eff.agility, y: 165 },
                { ...(two ? human(1, 'Joueur 2', 1, 'blue', 'sulky') : rival(1, 'Dresseuse (IA)', 'blue', 'sulky')), speed: Math.max(15, eff.speed) * (two ? 1 : diff.speed), agility: 22, y: 275 }
            ];

        raceState.racers = baseList.map(c => ({
            ...c, x: 100, stam: 100, caught: 0, hits: 0, stun: 0, finished: false, netTime: 0, rawTime: 0, frame: 0, boost: false
        }));
    }
    if (raceState.type === 'gp') drawGP(); else drawBalloons();
    clearKeys();
    showField('canvas-race');
    if (!partyPlayers) Salle.firstGuide('race');
}

function tickRaceGame(dt) {
    if (currentScreen !== 'race' || !raceState.running) return;
    raceState.elapsed += dt;
    if (raceState.type === 'gp') updateGP(dt);
    else updateBalloons(dt);
}

function raceHumans() { return raceState.racers.filter(r => r.isHuman); }

function updateGP(dt) {
    const cartObj = CARTS[gameState.cart] || CARTS.sulky;
    const humans = raceHumans().length;
    raceState.racers.forEach(r => {
        if (r.finished) return;
        r.frame++;
        let ax = 0, ay = 0, boost = false;

        if (r.isHuman) {
            const input = playerInput(r.slot, humans);
            ax = input.dx; ay = input.dy;
            boost = input.act && r.stam > 5;
        } else {
            const wp = raceState.waypoints[r.wp];
            const d = Math.hypot(wp.x - r.x, wp.y - r.y);
            if (d > 1) { ax = (wp.x - r.x) / d; ay = (wp.y - r.y) / d; }
            if (r.stam > 65 && Math.random() < r.ai.boost) boost = true;
        }

        if (boost) r.stam = Math.max(0, r.stam - 26 * dt);
        else r.stam = Math.min(100, r.stam + 16 * dt);

        let mult = 1.0;
        const mudImm = (r.slot === 0 && cartObj.mudResist) || r.cart === 'magitek' || r.cart === 'aero';
        if (!mudImm && raceState.mud.some(m => Math.hypot(r.x - m.x, r.y - m.y) < m.r)) mult = 0.6;
        if (raceState.pads.some(p => Math.hypot(r.x - p.x, r.y - p.y) < p.r)) { mult = 1.4; boost = true; }

        const maxV = (2.8 + r.speed * 0.032) * (boost ? 1.3 : 1.0) * mult;
        const acc = 0.28 + r.agility * 0.005;
        if (ax || ay) {
            const l = Math.hypot(ax, ay);
            r.vx += (ax / l) * acc;
            r.vy += (ay / l) * acc;
        }
        r.vx *= 0.92; r.vy *= 0.92;
        const cv = Math.hypot(r.vx, r.vy);
        if (cv > maxV) { r.vx = (r.vx / cv) * maxV; r.vy = (r.vy / cv) * maxV; }

        r.x = Math.max(45, Math.min(755, r.x + r.vx));
        r.y = Math.max(45, Math.min(395, r.y + r.vy));
        if (r.vx < -0.2) r.dir = -1;
        if (r.vx > 0.2) r.dir = 1;
        r.boost = boost;

        const wp = raceState.waypoints[r.wp];
        if (Math.hypot(r.x - wp.x, r.y - wp.y) < 68) {
            r.wp++;
            if (r.wp >= raceState.waypoints.length) {
                r.wp = 0; r.lap++;
                if (r.isHuman) audio.sfxCoin();
                if (r.lap > r.maxLaps) {
                    r.finished = true; r.time = raceState.elapsed;
                }
            }
        }
    });

    const p1 = raceState.racers[0];
    document.getElementById('race-time').textContent = `${raceState.elapsed.toFixed(1)}s`;
    document.getElementById('race-progress').textContent = `${Math.min(p1.maxLaps, p1.lap)} / ${p1.maxLaps}`;
    document.getElementById('race-p1-stam').style.width = `${p1.stam}%`;
    if (raceState.racers[1]) document.getElementById('race-p2-stam').style.width = `${raceState.racers[1].stam}%`;

    drawGP();
    // The race ends when every local player has crossed the line.
    if (raceHumans().every(r => r.finished)) finishGP();
}

function drawGP() {
    raceCtx.fillStyle = '#15803d'; raceCtx.fillRect(0, 0, 800, 440);
    raceCtx.strokeStyle = '#d97706'; raceCtx.lineWidth = 84;
    raceCtx.beginPath(); raceCtx.roundRect(95, 80, 610, 285, 110); raceCtx.stroke();
    raceCtx.fillStyle = '#fff'; raceCtx.fillRect(395, 328, 10, 82);
    raceState.mud.forEach(m => { raceCtx.fillStyle = '#451a03'; raceCtx.beginPath(); raceCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2); raceCtx.fill(); });
    raceState.pads.forEach(p => { raceCtx.fillStyle = '#06b6d4'; raceCtx.beginPath(); raceCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2); raceCtx.fill(); });
    raceState.racers.forEach(r => drawChocobo(raceCtx, r.x, r.y, { plumageId: r.plumage, cartId: r.cart, dir: r.dir, frame: r.frame, boost: r.boost }));
    const many = raceHumans().length > 1;
    raceState.racers.forEach(r => { if (r.isHuman) drawPlayerTag(raceCtx, many ? `J${r.slot + 1}` : 'VOUS', r.x - 4, r.y - 28); });
}

function finishGP() {
    raceState.running = false;
    audio.sfxFanfare();
    const sorted = [...raceState.racers].sort((a, b) => {
        if (a.finished && b.finished) return a.time - b.time;
        if (a.finished) return -1;
        if (b.finished) return 1;
        return (b.lap * 100 + b.wp * 10) - (a.lap * 100 + a.wp * 10);
    });

    const ov = document.getElementById('race-overlay');
    const body = document.getElementById('race-end-body');
    const btn = document.getElementById('race-replay-btn');
    ov.classList.remove('hidden');

    if (raceState.partyParticipants) {
        body.innerHTML = sorted.map((r, i) => `<div><strong>#${i + 1} ${r.name}</strong> : ${r.finished ? r.time.toFixed(2) + 's' : 'Tour ' + r.lap}</div>`).join('');
        btn.textContent = '🎲 Retour au Plateau';
        btn.onclick = () => resolvePartyMiniGame(sorted.map(r => r.partyId));
    } else {
        const me = raceState.racers[0];
        const rank = sorted.indexOf(me) + 1;
        const mult = (CARTS[gameState.cart] || CARTS.sulky).gilsBonus;
        const gils = Math.round(([350, 200, 100, 50][rank - 1] || 50) * mult);
        gameState.gils += gils;
        if (rank === 1) {
            gameState.trophies++;
            gameState.gpWins++;
            Salle.add('gp_victoires');
        }
        if (me.finished) Salle.best('gp_temps', Math.round(me.time * 100) / 100, 'min');
        saveGame();
        body.innerHTML = sorted.map((r, i) => `<div>#${i + 1} ${r.name}</div>`).join('') + `<hr><strong>Récompense : +${gils} Gils ${rank === 1 ? '+ 1 Trophée 🏆' : ''}</strong>`;
        btn.textContent = 'Nouvelle course';
        btn.onclick = () => startRaceGame();
        checkQuest();
    }
}

/* Net time of the balloon slalom. It can go below zero: that keeps the ranking free of ties. */
function netTimeOf(r, penalty = 0) { return raceState.elapsed - r.caught * 3.0 + r.hits * 3.0 + penalty; }

function updateBalloons(dt) {
    const humans = raceHumans().length;
    raceState.racers.forEach(r => {
        if (r.finished) return;
        r.frame++;
        if (r.stun > 0) { r.stun -= dt; return; }
        let dy = 0, boost = false;
        if (r.isHuman) {
            const input = playerInput(r.slot, humans);
            dy = input.dy;
            boost = input.act && r.stam > 5;
        } else {
            const nb = raceState.balloons.find(b => !b.taken && b.x > r.x && b.x < r.x + 300);
            if (nb) dy = Math.abs(nb.y - r.y) > 4 ? Math.sign(nb.y - r.y) : 0;
            // A sharp computer dodges the birds coming at it, a gentle one dawdles.
            const bird = raceState.birds.find(b => b.x > r.x && b.x < r.x + 110 && Math.abs(b.y - r.y) < 34);
            if (bird && r.ai.dodge) dy = bird.y > r.y ? -1 : 1;
            if (r.ai.wander && Math.sin(r.frame / 25 + r.partyId) > 0.6) dy = 0;
        }

        r.stam = boost ? Math.max(0, r.stam - 24 * dt) : Math.min(100, r.stam + 16 * dt);
        r.x += (3.5 + r.speed * 0.03) * (boost ? 1.28 : 1.0);
        r.y = Math.max(40, Math.min(400, r.y + dy * (3.1 + r.agility * 0.03)));
        r.boost = boost;

        raceState.balloons.forEach(b => {
            if (!b.taken && Math.hypot(r.x - b.x, r.y - b.y) < 28) {
                b.taken = true; r.caught++;
                if (r.isHuman) audio.sfxBalloon();
            }
        });
        raceState.birds.forEach(bird => {
            if (Math.hypot(r.x - bird.x, r.y - bird.y) < 24) {
                bird.x -= 120; r.hits++; r.stun = 0.6;
                if (r.isHuman) audio.sfxHit();
            }
        });

        if (r.x >= BALLOON_FINISH) {
            r.finished = true;
            r.rawTime = netTimeOf(r);
            r.netTime = Math.max(0, r.rawTime);
        }
    });

    raceState.birds.forEach(b => { b.x += b.vx; b.y += b.vy; if (b.y < 35 || b.y > 405) b.vy *= -1; });

    const p1 = raceState.racers[0];
    document.getElementById('race-time').textContent = `${Math.max(0, p1.finished ? p1.rawTime : netTimeOf(p1)).toFixed(1)}s`;
    document.getElementById('race-progress').textContent = `🎈${p1.caught} | 🦅${p1.hits}`;
    document.getElementById('race-p1-stam').style.width = `${p1.stam}%`;
    if (raceState.racers[1]) document.getElementById('race-p2-stam').style.width = `${raceState.racers[1].stam}%`;

    drawBalloons();
    if (raceHumans().every(r => r.finished)) finishBalloons();
}

function drawBalloons() {
    // The camera follows the local players, staying with the one behind without losing the leader.
    const xs = raceHumans().map(r => r.x);
    const back = Math.min(...xs), front = Math.max(...xs);
    const camX = Math.max(0, Math.max(back - 160, Math.min(back - 40, front - 700)));
    raceCtx.fillStyle = '#854d0e'; raceCtx.fillRect(0, 0, 800, 440);
    raceCtx.save(); raceCtx.translate(-camX, 0);
    raceCtx.fillStyle = '#fff'; raceCtx.fillRect(BALLOON_FINISH, 0, 12, 440);
    raceState.balloons.forEach(b => {
        if (b.taken) return;
        raceCtx.fillStyle = b.gold ? '#facc15' : '#ef4444';
        raceCtx.beginPath(); raceCtx.arc(b.x, b.y, 13, 0, Math.PI * 2); raceCtx.fill();
    });
    raceState.birds.forEach(b => {
        raceCtx.fillStyle = '#1e293b';
        raceCtx.beginPath(); raceCtx.moveTo(b.x - 14, b.y); raceCtx.lineTo(b.x + 10, b.y - 8); raceCtx.lineTo(b.x + 6, b.y + 8); raceCtx.fill();
    });
    raceState.racers.forEach(r => drawChocobo(raceCtx, r.x, r.y, { plumageId: r.plumage, cartId: r.cart, frame: r.frame, boost: r.boost }));
    const many = xs.length > 1;
    raceState.racers.forEach(r => { if (r.isHuman) drawPlayerTag(raceCtx, many ? `J${r.slot + 1}` : 'VOUS', Math.max(camX + 16, Math.min(camX + 784, r.x - 4)), r.y - 28); });
    raceCtx.restore();
}

function finishBalloons() {
    raceState.running = false;
    audio.sfxFanfare();
    raceState.racers.forEach(r => {
        if (!r.finished) { r.rawTime = netTimeOf(r, 5); r.netTime = Math.max(0, r.rawTime); }
    });
    const sorted = [...raceState.racers].sort((a, b) => a.rawTime - b.rawTime);
    const line = (r, i) => `<div><strong>#${i + 1} ${r.name}</strong> : ${r.netTime.toFixed(2)}s <small>(🎈${r.caught} 🦅${r.hits})</small></div>`;

    const ov = document.getElementById('race-overlay');
    const body = document.getElementById('race-end-body');
    const btn = document.getElementById('race-replay-btn');
    ov.classList.remove('hidden');

    if (raceState.partyParticipants) {
        body.innerHTML = sorted.map(line).join('');
        btn.textContent = '🎲 Retour au Plateau';
        btn.onclick = () => resolvePartyMiniGame(sorted.map(r => r.partyId));
    } else {
        const p1 = raceState.racers[0];
        const mult = (CARTS[gameState.cart] || CARTS.sulky).gilsBonus;
        let gils = Math.round((120 + p1.caught * 25) * mult);
        const trophy = p1.netTime <= raceState.diff.trophyNet;
        if (trophy) { gils += 400; gameState.trophies++; }
        if (sorted[0] === p1 && p1.finished) gameState.slalomWins++;
        Salle.best('ballons_max', p1.caught, 'max');
        gameState.gils += gils; saveGame();
        body.innerHTML = sorted.map(line).join('') + `<hr><div>Ballons : ${p1.caught} | Oiseaux : ${p1.hits}</div><strong>Gain : +${gils} Gils${trophy ? ' + 1 Trophée 🏆' : ''}</strong>`;
        btn.textContent = 'Nouvelle course';
        btn.onclick = () => startRaceGame();
        checkQuest();
    }
}
