"use strict";

/**
 * ============================================================================
 * 11. MODULE MINI-JEU 3 : DONJON MYSTÈRE (TOUR PAR TOUR)
 * ============================================================================
 */
const dngCanvas = document.getElementById('canvas-dungeon');
const dngCtx = dngCanvas.getContext('2d');
const dngState = {
    active: false, gameOver: false, mode: '1p', maxFloors: 5, floor: 1,
    cols: 20, rows: 14, ts: 32, grid: [], exp: [], vis: [],
    stairs: { x: 0, y: 0 }, chests: [], traps: [], enemies: [], heroes: [], turnIdx: 0,
    bag: { gils: 0, shards: 0, relics: [] }, logs: [], frame: 0
};

dngCanvas.addEventListener('click', (e) => {
    if (!dngState.active || dngState.gameOver) return;
    const r = dngCanvas.getBoundingClientRect();
    const gx = Math.floor(((e.clientX - r.left) * (dngCanvas.width / r.width)) / 32);
    const gy = Math.floor(((e.clientY - r.top) * (dngCanvas.height / r.height)) / 32);
    const h = dngState.heroes[dngState.turnIdx];
    if (!h || h.hp <= 0) return;
    if (gx === h.x && gy === h.y) dngWait();
    else if (Math.abs(gx - h.x) <= 1 && Math.abs(gy - h.y) <= 1) dngMove(Math.sign(gx - h.x), Math.sign(gy - h.y));
});

function initDungeonIdle() {
    document.getElementById('dng-overlay').classList.add('hidden');
    if (!dngState.active) {
        if (dngState.gameOver) { document.getElementById('dng-turn-lbl').textContent = 'En attente'; }
        dngCtx.fillStyle = '#090d1e'; dngCtx.fillRect(0, 0, 640, 448);
        dngCtx.fillStyle = '#e9d5ff'; dngCtx.font = 'bold 16px Georgia'; dngCtx.textAlign = 'center';
        dngCtx.fillText('LES RUINES MYSTÈRES VOUS ATTENDENT', 320, 224);
    }
}

function dngLog(txt, color = '#f8fafc') {
    dngState.logs.unshift({ txt, color });
    if (dngState.logs.length > 25) dngState.logs.pop();
    document.getElementById('dng-log').innerHTML = dngState.logs.map(l => `<div style="color:${l.color}">• ${l.txt}</div>`).join('');
}

/* The hero whose turn it is, only while an expedition is running. */
function dngHero() {
    if (!dngState.active || dngState.gameOver) return null;
    const h = dngState.heroes[dngState.turnIdx];
    return h && h.hp > 0 ? h : null;
}

function startDungeon() {
    if (dngState.active && !dngState.gameOver) {
        Salle.confirm('Abandonner l’expédition en cours ?\nLe butin du sac sera perdu.', { ok: 'Abandonner' }).then(yes => {
            if (yes) { dngState.active = false; startDungeon(); }
        });
        return;
    }
    audio.init(); audio.playSong('dungeon');
    dngState.diff = currentDiff();
    dngState.diffName = Salle.difficulty();
    dngState.mode = document.getElementById('dng-mode').value;
    dngState.maxFloors = parseInt(document.getElementById('dng-floors').value, 10) || 5;
    dngState.active = true; dngState.gameOver = false;
    dngState.bag = { gils: 0, shards: 0, relics: [] };
    dngState.logs = [];
    dngState.slain = null;
    document.getElementById('dng-overlay').classList.add('hidden');

    const eff = getEffectiveStats();
    const tal = TALONS[gameState.talon] || TALONS.wood_talons;
    const col = COLLARS[gameState.collar] || COLLARS.leather_collar;
    const hp1 = 65 + eff.stamina * 3 + col.hp + (gameState.collarUp || 0) * 10;
    const mp1 = 12 + Math.floor(eff.flair * 0.4);
    const atk1 = 10 + Math.floor(eff.speed * 0.45) + tal.atk + (gameState.talonUp || 0) * 3;
    const def1 = 4 + Math.floor(eff.stamina * 0.3) + col.def + (gameState.collarUp || 0) * 2;

    dngState.heroes = [{ id: 0, name: gameState.name, plumage: gameState.plumage, x: 2, y: 2, dir: 1, hp: hp1, maxHp: hp1, mp: mp1, maxMp: mp1, atk: atk1, def: def1, speed: eff.speed, flair: eff.flair, agility: eff.agility }];
    if (dngState.mode === '2p') {
        dngState.heroes.push({ id: 1, name: 'Chicobo (J2)', plumage: 'blue', x: 3, y: 2, dir: 1, hp: Math.round(hp1 * 0.9), maxHp: Math.round(hp1 * 0.9), mp: mp1, maxMp: mp1, atk: Math.round(atk1 * 0.9), def: Math.round(def1 * 0.9), speed: eff.speed, flair: eff.flair, agility: eff.agility });
    }
    dngLog(`Descente dans les ruines (${dngState.maxFloors} étages)...`, '#fde047');
    buildDungeonFloor(1);
    clearKeys();
    showField('canvas-dungeon');
    Salle.firstGuide('dungeon');
}

function buildDungeonFloor(fl) {
    dngState.floor = fl;
    dngState.grid = Array.from({ length: 14 }, () => Array(20).fill(0));
    dngState.exp  = Array.from({ length: 14 }, () => Array(20).fill(false));
    dngState.vis  = Array.from({ length: 14 }, () => Array(20).fill(false));

    const rooms = [];
    for (let i = 0; i < 24 && rooms.length < 6; i++) {
        const w = 3 + Math.floor(Math.random() * 4), h = 3 + Math.floor(Math.random() * 3);
        const x = 1 + Math.floor(Math.random() * (18 - w)), y = 1 + Math.floor(Math.random() * (12 - h));
        if (!rooms.some(r => x - 1 < r.x + r.w && x + w + 1 > r.x && y - 1 < r.y + r.h && y + h + 1 > r.y)) {
            rooms.push({ x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) });
            for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) dngState.grid[yy][xx] = 1;
        }
    }
    for (let i = 1; i < rooms.length; i++) {
        let x = rooms[i - 1].cx, y = rooms[i - 1].cy;
        while (x !== rooms[i].cx) { dngState.grid[y][x] = 1; x += Math.sign(rooms[i].cx - x); }
        while (y !== rooms[i].cy) { dngState.grid[y][x] = 1; y += Math.sign(rooms[i].cy - y); }
    }

    const r0 = rooms[0] || { cx: 2, cy: 2 };
    const rLast = rooms[rooms.length - 1] || { cx: 16, cy: 11 };
    dngState.heroes[0].x = r0.cx; dngState.heroes[0].y = r0.cy;
    if (dngState.heroes[1]) { dngState.heroes[1].x = r0.cx; dngState.heroes[1].y = r0.cy; }
    dngState.stairs = { x: rLast.cx, y: rLast.cy };

    const free = [];
    for (let y = 1; y < 13; y++) for (let x = 1; x < 19; x++) {
        if (dngState.grid[y][x] === 1 && !(x === r0.cx && y === r0.cy) && !(x === rLast.cx && y === rLast.cy)) free.push({ x, y });
    }
    const popFree = () => free.length ? free.splice(Math.floor(Math.random() * free.length), 1)[0] : null;

    dngState.chests = [];
    for (let i = 0; i < 3; i++) { const t = popFree(); if (t) dngState.chests.push({ ...t, open: false }); }

    dngState.traps = [];
    for (let i = 0; i < 3; i++) { const t = popFree(); if (t) dngState.traps.push({ ...t, rev: false }); }

    dngState.enemies = [];
    const mult = 1 + (fl - 1) * 0.16;
    const diff = dngState.diff;
    if (fl === dngState.maxFloors) {
        const boss = spawnGuardian(dngState.maxFloors, rLast.cx, rLast.cy, mult, diff);
        dngState.enemies.push(boss);
        dngLog(`⚠️ Étage ${fl} : ${boss.name} bloque l'escalier !`, '#fca5a5');
        dngLog(GUARDIANS[boss.guardian].hint, '#fdba74');
    }
    for (let i = 0; i < diff.dngEnemies; i++) {
        const t = popFree(); if (!t) break;
        const hp = Math.round(26 * mult * diff.dngHp);
        dngState.enemies.push({ name: i % 2 === 0 ? 'Gobelin' : 'Bombo', isBoss: false, ...t, hp, maxHp: hp, atk: Math.round(10 * mult * diff.dngAtk), def: 3, color: i % 2 === 0 ? '#ef4444' : '#f97316', gils: 40 });
    }

    dngState.turnIdx = dngState.heroes[0].hp > 0 ? 0 : 1;
    updateDngVis();
    renderDngUI();
}

function updateDngVis() {
    for (let y = 0; y < 14; y++) dngState.vis[y].fill(false);
    dngState.heroes.forEach(h => {
        if (h.hp <= 0) return;
        const rad = 3 + Math.floor(h.flair / 28);
        for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
            const nx = h.x + dx, ny = h.y + dy;
            if (nx >= 0 && nx < 20 && ny >= 0 && ny < 14 && Math.hypot(dx, dy) <= rad + 0.5) {
                dngState.vis[ny][nx] = true;
                dngState.exp[ny][nx] = true;
                const tr = dngState.traps.find(t => t.x === nx && t.y === ny && !t.rev);
                if (tr && Math.hypot(dx, dy) <= 1.5 && Math.random() < h.flair * 0.009) {
                    tr.rev = true;
                    dngLog(`🔍 Le flair de ${h.name} révèle un piège !`, '#67e8f9');
                }
            }
        }
    });
}

function defeatEnemy(en) {
    dngState.bag.gils += en.gils;
    if (Math.random() < 0.38 || en.isBoss) dngState.bag.shards += en.isBoss ? 3 : 1;
    dngLog(`✨ ${en.name} vaincu (+${en.gils} G) !`, '#6ee7b7');
    if (en.isBoss) {
        dngState.bag.relics.push(GUARDIANS[en.guardian].relic);
        dngState.slain = en.guardian;
        en.mark = null;
    }
}

function dngMove(dx, dy) {
    const h = dngHero();
    if (!h) return;
    if (dx < 0) h.dir = -1; if (dx > 0) h.dir = 1;
    const nx = h.x + dx, ny = h.y + dy;
    if (nx < 0 || nx >= 20 || ny < 0 || ny >= 14) return;

    const en = dngState.enemies.find(e => e.hp > 0 && e.x === nx && e.y === ny);
    if (en) {
        const dmg = hurtEnemy(en, Math.max(2, h.atk - Math.floor(en.def * 0.5) + Math.floor(Math.random() * 4)));
        audio.sfxHit();
        dngLog(`${h.name} frappe ${en.name} (-${dmg} PV) !`);
        if (en.hp <= 0) {
            defeatEnemy(en);
            if (en.isBoss) { endDungeon(true, `Vous avez vaincu ${en.guardian === 'tarasque' ? 'la' : 'le'} ${en.name} !`); return; }
        }
        nextDngTurn();
        return;
    }

    if (dngState.grid[ny][nx] === 0) return;
    h.x = nx; h.y = ny;
    audio.sfxStep();

    const ch = dngState.chests.find(c => !c.open && c.x === nx && c.y === ny);
    if (ch) {
        ch.open = true; audio.sfxCoin();
        if (Math.random() < 0.5) { dngState.bag.gils += 75; dngLog('🎁 Coffre : +75 Gils !', '#fde047'); }
        else { dngState.bag.relics.push('raw_crystal'); dngLog('🎁 Coffre : Cristal Brut !', '#d8b4fe'); }
    }

    const tr = dngState.traps.find(t => t.x === nx && t.y === ny);
    if (tr) {
        tr.rev = true;
        if (Math.random() < h.agility * 0.007) dngLog(`🌪️ ${h.name} esquive un piège !`, '#67e8f9');
        else {
            const dmg = Math.round((8 + dngState.floor * 2) * dngState.diff.trap);
            h.hp = Math.max(0, h.hp - dmg);
            audio.sfxHit();
            dngLog(`⚠️ Piège à pics ! ${h.name} perd ${dmg} PV !`, '#fca5a5');
            if (dngState.heroes.every(x => x.hp <= 0)) { endDungeon(false, 'Votre équipe est tombée au combat...'); return; }
        }
    }

    if (nx === dngState.stairs.x && ny === dngState.stairs.y) {
        if (dngState.enemies.some(e => e.isBoss && e.hp > 0)) dngLog('🔒 Escalier scellé par le Gardien !', '#fca5a5');
        else if (dngState.floor < dngState.maxFloors) {
            audio.sfxCoin();
            dngLog(`🪜 Descente à l'étage ${dngState.floor + 1}...`, '#fde047');
            buildDungeonFloor(dngState.floor + 1);
            return;
        }
    }
    nextDngTurn();
}

function dngWait() { const h = dngHero(); if (!h) return; h.mp = Math.min(h.maxMp, h.mp + 1); dngLog(`${h.name} attend (+1 PM).`); nextDngTurn(); }
function dngObserve() {
    const h = dngHero(); if (!h) return; h.mp = Math.min(h.maxMp, h.mp + 2);
    dngState.traps.forEach(t => { if (Math.hypot(t.x - h.x, t.y - h.y) <= 4.5) t.rev = true; });
    dngLog(`👁️ ${h.name} observe les alentours (+2 PM).`, '#67e8f9');
    nextDngTurn();
}
function dngUseSkill() {
    const h = dngHero();
    if (!h) return;
    const pl = PLUMAGES[h.plumage] || PLUMAGES.yellow;
    if (h.mp < pl.cost) { showToast('PM insuffisants !'); return; }
    h.mp -= pl.cost; audio.sfxKweh(3);
    const range = pl.id === 'yellow' ? 1.6 : (pl.id === 'gold' ? 7 : 3.4);
    const targets = dngState.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - h.x, e.y - h.y) <= range);
    if (pl.id === 'gold') dngState.heroes.forEach(x => { if (x.hp > 0) x.hp = Math.min(x.maxHp, x.hp + Math.round(x.maxHp * 0.3)); });
    dngLog(`✨ ${h.name} lance ${pl.skill} !`, '#fde047');
    targets.forEach(en => {
        hurtEnemy(en, Math.round(h.atk * 1.85));
        if (en.hp <= 0) defeatEnemy(en);
    });
    if (targets.some(en => en.isBoss && en.hp <= 0)) endDungeon(true, 'Victoire éclatante contre le Gardien !');
    if (!dngState.gameOver) nextDngTurn();
}
function dngHealGreen() {
    const h = dngHero();
    if (!h) return;
    if ((gameState.greens.gysahl || 0) > 0) {
        gameState.greens.gysahl--; h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.5)); saveGame();
        dngLog(`🌿 ${h.name} mange un Légume Gysahl !`, '#6ee7b7'); nextDngTurn();
    } else showToast('Aucun Légume Gysahl en stock !');
}
function dngEscapeFeather() {
    if (!dngHero()) return;
    if ((gameState.escapeFeathers || 0) <= 0) { showToast('Aucune Plume de Téléportation en stock !'); return; }
    Salle.confirm('Utiliser une Plume de Téléportation et quitter les ruines avec le butin ?', { ok: 'Utiliser' }).then(yes => {
        if (!yes || !dngHero()) return;
        gameState.escapeFeathers--; saveGame();
        endDungeon(true, 'Extraction réussie avec une Plume de Téléportation !');
    });
}

function nextDngTurn() {
    if (dngState.gameOver) return;
    if (dngState.mode === '2p' && dngState.turnIdx === 0 && dngState.heroes[1] && dngState.heroes[1].hp > 0) {
        dngState.turnIdx = 1; updateDngVis(); renderDngUI(); return;
    }
    dngState.enemies.forEach(en => {
        if (en.hp <= 0 || dngState.gameOver) return;
        const target = dngState.heroes.filter(h => h.hp > 0).sort((a, b) => Math.hypot(a.x - en.x, a.y - en.y) - Math.hypot(b.x - en.x, b.y - en.y))[0];
        if (!target) return;
        const d = Math.hypot(target.x - en.x, target.y - en.y);
        if (d > 7 && !en.mark) return;
        if (en.isBoss && guardianTurn(en, target)) {
            if (dngState.heroes.every(x => x.hp <= 0)) endDungeon(false, 'Votre équipe a été vaincue...');
            return;
        }
        if (d <= 1.45) {
            const dmg = Math.max(1, en.atk - Math.floor(target.def * 0.5));
            target.hp = Math.max(0, target.hp - dmg);
            audio.sfxHit();
            dngLog(`💥 ${en.name} attaque ${target.name} (-${dmg} PV) !`, '#fca5a5');
            if (dngState.heroes.every(x => x.hp <= 0)) endDungeon(false, 'Votre équipe a été vaincue...');
        } else {
            const nx = en.x + Math.sign(target.x - en.x), ny = en.y + Math.sign(target.y - en.y);
            if (dngState.grid[ny] && dngState.grid[ny][nx] === 1 && !dngState.enemies.some(o => o.hp > 0 && o.x === nx && o.y === ny) && !dngState.heroes.some(h => h.hp > 0 && h.x === nx && h.y === ny)) {
                en.x = nx; en.y = ny;
            }
        }
    });
    dngState.turnIdx = dngState.heroes[0].hp > 0 ? 0 : 1;
    updateDngVis();
    renderDngUI();
}

function endDungeon(ok, reason) {
    dngState.gameOver = true; dngState.active = false;
    const f = ok ? 1.0 : 0.5;
    const g = Math.floor(dngState.bag.gils * f);
    const sh = Math.floor(dngState.bag.shards * f);
    const rels = dngState.bag.relics.slice(0, Math.ceil(dngState.bag.relics.length * f));
    gameState.gils += g; gameState.mythrilShards = (gameState.mythrilShards || 0) + sh;
    rels.forEach(r => gameState.relics[r] = (gameState.relics[r] || 0) + 1);
    if (ok && dngState.slain) {
        gameState.trophies++; gameState.bossKills++;
        if (!gameState.guardians.includes(dngState.slain)) gameState.guardians.push(dngState.slain);
    }
    Salle.best('donjon_etage', dngState.floor, 'max');
    saveGame(); renderDngUI();

    document.getElementById('dng-end-title').textContent = ok ? '🏆 EXPÉDITION RÉUSSIE !' : '💀 DÉFAITE';
    document.getElementById('dng-end-body').innerHTML = `<p>${reason}</p><hr><div>💰 Gils : +${g} | 🔩 Mythril : +${sh} | 🏺 Reliques : ${rels.length}</div>`;
    document.getElementById('dng-overlay').classList.remove('hidden');
    checkQuest();
}

function renderDngUI() {
    document.getElementById('dng-floor-lbl').textContent = `${dngState.floor} / ${dngState.maxFloors}`;
    const h = dngState.heroes[dngState.turnIdx];
    document.getElementById('dng-turn-lbl').textContent = dngState.active && h ? h.name : 'En attente';
    document.getElementById('dng-bag-lbl').textContent = `${dngState.bag.gils} G | ${dngState.bag.relics.length + dngState.bag.shards} obj`;
    document.getElementById('dng-heroes-ui').innerHTML = dngState.heroes.map((x, i) => `
        <div class="parchment-box" style="padding:6px 8px; border-color:${i === dngState.turnIdx ? '#2e8b57' : '#b88414'};">
            <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:0.86rem;"><span>${x.name}</span><span>PV ${x.hp}/${x.maxHp} | PM ${x.mp}/${x.maxMp}</span></div>
            <div class="bar-track" style="height:8px;margin-top:3px;"><div class="bar-fill" style="width:${Math.max(0, x.hp / x.maxHp * 100)}%;background:#2e8b57;"></div></div>
        </div>
    `).join('');
    if (h) {
        const pl = PLUMAGES[h.plumage] || PLUMAGES.yellow;
        document.getElementById('dng-skill-sub').textContent = `${pl.skill} (${pl.cost} PM)`;
    }
    document.getElementById('dng-heal-sub').textContent = `Gysahl (${gameState.greens.gysahl || 0})`;
    document.getElementById('dng-esc-sub').textContent = `Stock (${gameState.escapeFeathers || 0})`;
}

function tickDungeonCanvas() {
    if (currentScreen !== 'dungeon' || !dngState.active) return;
    dngState.frame++;
    dngCtx.fillStyle = '#070a17'; dngCtx.fillRect(0, 0, 640, 448);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 20; x++) {
        if (!dngState.exp[y][x]) continue;
        const v = dngState.vis[y][x];
        dngCtx.fillStyle = dngState.grid[y][x] === 0 ? (v ? '#312e81' : '#1e1b4b') : (v ? '#334155' : '#1e293b');
        dngCtx.fillRect(x * 32, y * 32, 31, 31);
    }
    if (dngState.exp[dngState.stairs.y][dngState.stairs.x]) {
        dngCtx.fillStyle = '#facc15'; dngCtx.fillRect(dngState.stairs.x * 32 + 6, dngState.stairs.y * 32 + 6, 20, 20);
    }
    dngState.chests.forEach(c => {
        if (!dngState.exp[c.y][c.x]) return;
        dngCtx.fillStyle = c.open ? '#78716c' : '#d97706';
        dngCtx.fillRect(c.x * 32 + 6, c.y * 32 + 8, 20, 16);
    });
    dngState.traps.forEach(t => {
        if (t.rev && dngState.exp[t.y][t.x]) { dngCtx.strokeStyle = '#f43f5e'; dngCtx.strokeRect(t.x * 32 + 6, t.y * 32 + 6, 20, 20); }
    });
    dngState.enemies.forEach(e => { if (e.hp > 0) drawGuardianMarks(dngCtx, e, dngState.frame); });
    dngState.enemies.forEach(e => {
        if (e.hp <= 0 || !dngState.vis[e.y][e.x]) return;
        if (e.isBoss) { drawGuardian(dngCtx, e, dngState.frame); return; }
        dngCtx.fillStyle = e.color; dngCtx.beginPath(); dngCtx.arc(e.x * 32 + 16, e.y * 32 + 16, 9, 0, Math.PI * 2); dngCtx.fill();
    });
    dngState.heroes.forEach((h, i) => {
        if (h.hp <= 0) return;
        // two heroes on the same tile are drawn side by side
        const shared = dngState.heroes.some(o => o !== h && o.hp > 0 && o.x === h.x && o.y === h.y);
        drawChocobo(dngCtx, h.x * 32 + 16 + (shared ? (i === 0 ? -7 : 7) : 0), h.y * 32 + 22, { plumageId: h.plumage, dir: h.dir, frame: dngState.frame, scale: 0.85, withCart: false });
    });
}

