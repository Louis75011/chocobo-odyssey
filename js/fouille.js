"use strict";

/* Creuse ! Chocobo ! : solo, two local players, or everyone coming from the party board. */

const digCanvas = document.getElementById('canvas-dig');
const digCtx = digCanvas.getContext('2d');
const digState = {
    running: false, mode: '1p', time: 60, last: 0,
    cols: 12, rows: 7, cell: 64,
    treasures: [], marks: [], players: [], loot: [],
    partyParticipants: null // set when launched from the party board
};

function initDigIdle() {
    document.getElementById('dig-flair').textContent = getEffectiveStats().flair;
    document.getElementById('dig-timer').textContent = `${currentDiff().digTime.toFixed(1)}s`;
    document.getElementById('dig-start').textContent = `▶ Lancer (${currentDiff().digTime}s)`;
    document.getElementById('dig-overlay').classList.add('hidden');
    digState.players = [];
    drawDigBg();
    digCtx.fillStyle = '#fde047';
    digCtx.font = 'bold 20px Georgia';
    digCtx.textAlign = 'center';
    digCtx.fillText('APPUYEZ SUR « LANCER » POUR FOUILLER LA FORÊT', 384, 244);
}

function startDigGame(partyPlayers = null) {
    if (!partyPlayers && partyState.inMiniGame) return;
    if (!partyPlayers && digState.running) {
        Salle.confirm('Abandonner la fouille en cours et recommencer ?', { ok: 'Recommencer' }).then(yes => {
            if (yes) { digState.running = false; startDigGame(); }
        });
        return;
    }
    audio.init();
    const diff = currentDiff();
    digState.partyParticipants = partyPlayers;
    digState.mode = partyPlayers ? 'party' : document.getElementById('dig-mode').value;
    digState.running = true;
    digState.time = partyPlayers ? 35.0 : diff.digTime;
    digState.marks = [];
    digState.loot = [];
    document.getElementById('dig-overlay').classList.add('hidden');
    document.getElementById('dig-timer').textContent = `${digState.time.toFixed(1)}s`;

    const flair = getEffectiveStats().flair;
    const baseDepth = Math.max(40, 105 - flair * 0.65) * (partyPlayers ? 1 : diff.digDepth);
    const totalChests = partyPlayers ? 8 : 5;
    document.getElementById('dig-count').textContent = `0 / ${totalChests}`;

    digState.treasures = [];
    const used = new Set();
    const pool = [
        { label: '150 Gils', fn: () => { gameState.gils += 150; } },
        { label: "Fragment d'Or", fn: () => { gameState.relics.gold_shard++; } },
        { label: 'Légume Sylkis', fn: () => { gameState.greens.sylkis++; } },
        { label: 'Plume Ancienne', fn: () => { gameState.relics.old_feather++; } },
        { label: 'Cristal Brut', fn: () => { gameState.relics.raw_crystal++; } }
    ];

    for (let i = 0; i < totalChests; i++) {
        let gx, gy;
        do { gx = Math.floor(Math.random() * 12); gy = Math.floor(Math.random() * 7); } while (used.has(`${gx},${gy}`));
        used.add(`${gx},${gy}`);
        digState.treasures.push({ gx, gy, depth: baseDepth, found: false, loot: pool[i % pool.length] });
    }

    const base = { score: 0, bubble: null, bTimer: 0, peck: 0, frame: 0, aiTarget: null, aiCooldown: 0, cool: 0 };
    if (partyPlayers) {
        const spawns = [[160, 140], [600, 140], [160, 340], [600, 340]];
        digState.players = partyPlayers.map((pp, idx) => ({
            ...base, id: idx, name: pp.name, isHuman: pp.isHuman, slot: pp.isHuman ? pp.humanSlot - 1 : -1,
            aiLevel: pp.aiLevel, plumage: pp.plumage, x: spawns[idx][0], y: spawns[idx][1], dir: idx % 2 === 0 ? 1 : -1
        }));
    } else {
        digState.players = [{ ...base, id: 0, name: gameState.name, isHuman: true, slot: 0, plumage: gameState.plumage, x: 220, y: 240, dir: 1 }];
        if (digState.mode === '2p') {
            digState.players.push({ ...base, id: 1, name: 'Joueur 2', isHuman: true, slot: 1, plumage: 'blue', x: 540, y: 240, dir: -1 });
        }
    }
    drawDig();
    clearKeys();
    showField('canvas-dig');
    if (!partyPlayers) Salle.firstGuide('dig');
}

function digAction(idx) {
    const p = digState.players[idx];
    if (!p || !digState.running || p.cool > 0) return;
    p.cool = 0.16;
    p.peck = 8;
    if (p.isHuman) audio.sfxDig();

    const gx = Math.floor(p.x / 64);
    const gy = Math.floor(p.y / 64);
    digState.marks.push({ gx, gy });

    let near = null, minD = 999;
    digState.treasures.forEach(t => {
        if (t.found) return;
        const d = Math.hypot(t.gx - gx, t.gy - gy);
        if (d < minD) { minD = d; near = t; }
    });
    if (!near) return;

    const power = 28 + getEffectiveStats().flair * 0.45;
    if (minD === 0) {
        near.depth -= power;
        p.bubble = { text: 'KOU-KOUÉÉÉ !!', c: '#f43f5e' }; p.bTimer = 40;
        if (p.isHuman) audio.sfxKweh(3);
        if (near.depth <= 0) {
            near.found = true;
            p.score++;
            if (!digState.partyParticipants) {
                near.loot.fn();
                digState.loot.push(near.loot.label);
                saveGame();
            }
            audio.sfxCoin();
            const foundN = digState.treasures.filter(t => t.found).length;
            document.getElementById('dig-count').textContent = `${foundN} / ${digState.treasures.length}`;
            if (foundN >= digState.treasures.length) finishDigGame();
        }
    } else if (minD <= 2.3) {
        p.bubble = { text: 'Kou-Koué !', c: '#facc15' }; p.bTimer = 32;
        if (p.isHuman) audio.sfxKweh(2);
    } else {
        p.bubble = { text: 'Koué...', c: '#38bdf8' }; p.bTimer = 26;
        if (p.isHuman) audio.sfxKweh(1);
    }
}

function finishDigGame() {
    digState.running = false;
    const ov = document.getElementById('dig-overlay');
    const body = document.getElementById('dig-end-body');
    const btn = document.getElementById('dig-replay-btn');
    ov.classList.remove('hidden');
    drawDig();

    if (digState.partyParticipants) {
        const ranked = [...digState.players].sort((a, b) => b.score - a.score);
        body.innerHTML = ranked.map((r, i) => `<div><strong>#${i + 1} ${r.name}</strong> : ${r.score} coffre(s)</div>`).join('');
        btn.textContent = '🎲 Retour au Plateau';
        btn.onclick = () => resolvePartyMiniGame(ranked.map(r => r.id));
    } else {
        if (digState.mode === '1p') Salle.best('fouille_coffres', digState.players[0].score, 'max');
        const scores = digState.mode === '2p'
            ? digState.players.map(p => `<div><strong>${p.name}</strong> : ${p.score} coffre(s)</div>`).join('') + '<hr>'
            : '';
        body.innerHTML = scores + (digState.loot.length
            ? digState.loot.map(x => `<div>• ${x}</div>`).join('')
            : '<div>Aucun coffre déterré cette fois.</div>');
        btn.textContent = 'Rejouer';
        btn.onclick = () => startDigGame();
    }
}

function drawDigBg() {
    for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 12; c++) {
            digCtx.fillStyle = (r + c) % 2 === 0 ? '#166534' : '#15803d';
            digCtx.fillRect(c * 64, r * 64, 64, 64);
        }
    }
    digCtx.fillStyle = '#15803d';
    digCtx.fillRect(0, 448, 768, 32);
}

function updateDigAI(p, idx, dt) {
    const ai = aiProfile(p.aiLevel);
    if (!p.aiTarget || p.aiTarget.found) {
        const rem = digState.treasures.filter(t => !t.found);
        if (rem.length) p.aiTarget = rem[Math.floor(Math.random() * rem.length)];
    }
    if (!p.aiTarget) return { dx: 0, dy: 0 };
    const tx = p.aiTarget.gx * 64 + 32;
    const ty = p.aiTarget.gy * 64 + 32;
    const dist = Math.hypot(tx - p.x, ty - p.y);
    if (dist > 14) return { dx: (tx - p.x) / dist, dy: (ty - p.y) / dist };
    p.aiCooldown -= dt;
    if (p.aiCooldown <= 0) {
        digAction(idx);
        p.aiCooldown = ai.peck;
    }
    return { dx: 0, dy: 0 };
}

function tickDigGame(dt) {
    if (currentScreen !== 'dig' || !digState.running) return;
    digState.time = Math.max(0, digState.time - dt);
    document.getElementById('dig-timer').textContent = `${digState.time.toFixed(1)}s`;
    if (digState.time <= 0) { finishDigGame(); return; }

    const spd = 3.5 + getEffectiveStats().speed * 0.03;
    const humans = digState.players.filter(p => p.isHuman).length;

    digState.players.forEach((p, idx) => {
        if (!digState.running) return;
        p.cool = Math.max(0, p.cool - dt);
        const { dx, dy } = p.isHuman ? playerInput(p.slot, humans) : updateDigAI(p, idx, dt);
        if (dx || dy) {
            const l = Math.hypot(dx, dy);
            const s = p.isHuman ? spd : spd * aiProfile(p.aiLevel).walk;
            p.x = Math.max(24, Math.min(744, p.x + (dx / l) * s));
            p.y = Math.max(24, Math.min(456, p.y + (dy / l) * s));
            if (dx < 0) p.dir = -1;
            if (dx > 0) p.dir = 1;
            p.frame++;
        }
    });

    if (digState.running) drawDig();
}

function drawDig() {
    drawDigBg();
    digState.marks.forEach(m => {
        digCtx.fillStyle = 'rgba(82, 46, 20, 0.5)';
        digCtx.beginPath(); digCtx.arc(m.gx * 64 + 32, m.gy * 64 + 34, 15, 0, Math.PI * 2); digCtx.fill();
    });
    digState.treasures.forEach(t => {
        if (t.found) {
            digCtx.fillStyle = '#b45309'; digCtx.fillRect(t.gx * 64 + 16, t.gy * 64 + 18, 32, 24);
            digCtx.fillStyle = '#facc15'; digCtx.fillRect(t.gx * 64 + 16, t.gy * 64 + 26, 32, 4);
        }
    });
    const humans = digState.players.filter(p => p.isHuman).length;
    digState.players.forEach(p => {
        drawChocobo(digCtx, p.x, p.y + (p.peck > 0 ? 4 : 0), { plumageId: p.plumage, dir: p.dir, frame: p.frame, scale: 1.35, withCart: false });
        if (p.peck > 0) p.peck--;
        if (humans > 1 && p.isHuman) drawPlayerTag(digCtx, `J${p.slot + 1}`, p.x, p.y + 30);
        if (p.bTimer > 0) {
            p.bTimer--;
            const bx = Math.max(54, Math.min(digCanvas.width - 54, p.x)); // stays inside the field
            digCtx.fillStyle = '#14100c'; digCtx.fillRect(bx - 52, p.y - 44, 104, 20);
            digCtx.fillStyle = p.bubble.c; digCtx.font = 'bold 11px sans-serif'; digCtx.textAlign = 'center';
            digCtx.fillText(p.bubble.text, bx, p.y - 30);
        }
    });
}
