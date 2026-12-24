"use strict";

/**
 * Les trois Gardiens du Donjon Mystère, un par ruine. Chacun annonce son coup spécial : les cases visées
 * rougissent, et le coup ne tombe qu'au tour suivant des monstres. Il suffit donc d'en sortir.
 */
const GUARDIANS = {
    tarasque: {
        id: 'tarasque', floors: 5, name: 'Tarasque des Racines', short: 'Tarasque', color: '#4d7c0f',
        hp: 110, atk: 19, def: 6, gils: 380, relic: 'royal_crown', range: 2.3,
        lair: 'Caveau des Racines',
        warn: 'La Tarasque rentre sous sa carapace et arme ses racines : écartez-vous d’elle !',
        hit: 'Ruade de racines',
        hint: 'Sa carapace fermée divise vos coups par deux. Reculez à deux cases, puis revenez.'
    },
    graoully: {
        id: 'graoully', floors: 7, name: 'Graoully de la Crypte', short: 'Graoully', color: '#7e22ce',
        hp: 125, atk: 19, def: 6, gils: 520, relic: 'royal_crown', range: 6,
        lair: 'Crypte Ancienne',
        warn: 'Le Graoully gonfle la gorge : quittez la ligne de son souffle !',
        hit: 'Souffle empesté',
        hint: 'Son souffle file en ligne droite et ronge 3 PM. Faites un pas de côté.'
    },
    behemoth: {
        id: 'behemoth', floors: 10, name: 'Behemoth de Cristal', short: 'Behemoth', color: '#e11d48',
        hp: 135, atk: 20, def: 7, gils: 760, relic: 'royal_crown', range: 7,
        lair: 'Abîme de Cristal',
        warn: 'Le Behemoth ébranle la voûte : les cristaux vont tomber, bougez d’un pas droit !',
        hit: 'Chute de cristaux',
        hint: 'Les cristaux tombent sur vous et en diagonale. Un pas droit vous sauve. À mi-force, il appelle des Bombos.'
    }
};

function guardianFor(floors) {
    return Object.values(GUARDIANS).find(g => g.floors === floors) || GUARDIANS.tarasque;
}

function spawnGuardian(floors, x, y, mult, diff) {
    const g = guardianFor(floors);
    const hp = Math.round(g.hp * mult * diff.dngHp);
    return {
        guardian: g.id, name: g.name, isBoss: true, x, y, hp, maxHp: hp,
        atk: Math.round(g.atk * mult * diff.dngAtk), def: g.def, color: g.color, gils: g.gils,
        cd: 1, mark: null, called: false
    };
}

/* Damage dealt to any enemy. A charging Tarasque takes half. */
function hurtEnemy(en, dmg) {
    const dealt = en.guardian === 'tarasque' && en.mark ? Math.max(1, Math.round(dmg / 2)) : dmg;
    en.hp -= dealt;
    return dealt;
}

function guardianTiles(en, target) {
    const tiles = [];
    const add = (x, y) => {
        if (dngState.grid[y] && dngState.grid[y][x] === 1 && !tiles.some(t => t.x === x && t.y === y)) tiles.push({ x, y });
    };
    if (en.guardian === 'tarasque') {
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) add(en.x + dx, en.y + dy);
    } else if (en.guardian === 'graoully') {
        const dx = target.x - en.x, dy = target.y - en.y;
        const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
        const sx = Math.round(Math.cos(a)), sy = Math.round(Math.sin(a));
        for (let i = 1; i <= 6; i++) {
            const x = en.x + sx * i, y = en.y + sy * i;
            if (!dngState.grid[y] || dngState.grid[y][x] !== 1) break;
            add(x, y);
        }
        add(target.x, target.y);
    } else {
        dngState.heroes.filter(h => h.hp > 0).forEach(h => {
            [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([dx, dy]) => add(h.x + dx, h.y + dy));
        });
    }
    return tiles;
}

/* The Behemoth calls two Bombos, once, under half strength. */
function guardianSummon(en) {
    if (en.guardian !== 'behemoth' || en.called || en.hp > en.maxHp / 2) return;
    en.called = true;
    const diff = dngState.diff;
    let left = 2;
    for (let r = 1; r <= 3 && left; r++) for (let dy = -r; dy <= r && left; dy++) for (let dx = -r; dx <= r && left; dx++) {
        const x = en.x + dx, y = en.y + dy;
        if (!dngState.grid[y] || dngState.grid[y][x] !== 1) continue;
        if (dngState.enemies.some(o => o.hp > 0 && o.x === x && o.y === y) || dngState.heroes.some(h => h.hp > 0 && h.x === x && h.y === y)) continue;
        const hp = Math.round(30 * diff.dngHp);
        dngState.enemies.push({ name: 'Bombo', isBoss: false, x, y, hp, maxHp: hp, atk: Math.round(14 * diff.dngAtk), def: 3, color: '#f97316', gils: 40 });
        left--;
    }
    if (left < 2) dngLog('🔥 Le Behemoth appelle des Bombos à la rescousse !', '#fdba74');
}

/* The guardian's turn. True when it spent it on its special blow. */
function guardianTurn(en, target) {
    guardianSummon(en);
    const g = GUARDIANS[en.guardian];
    if (en.mark) {
        const struck = dngState.heroes.filter(h => h.hp > 0 && en.mark.some(t => t.x === h.x && t.y === h.y));
        struck.forEach(h => {
            const dmg = Math.max(1, Math.round(en.atk * 1.3) - Math.floor(h.def * 0.5));
            h.hp = Math.max(0, h.hp - dmg);
            if (en.guardian === 'graoully') h.mp = Math.max(0, h.mp - 3);
            dngLog(`☄️ ${g.hit} ! ${h.name} perd ${dmg} PV !`, '#fca5a5');
        });
        if (struck.length) audio.sfxHit();
        else dngLog(`💨 ${g.hit} : dans le vide !`, '#67e8f9');
        en.mark = null;
        en.cd = 2;
        return true;
    }
    if (en.cd > 0) { en.cd--; return false; }
    if (Math.hypot(target.x - en.x, target.y - en.y) > g.range) return false;
    en.mark = guardianTiles(en, target);
    dngLog(`⚠️ ${g.warn}`, '#fdba74');
    audio.sfxKweh(1);
    return true;
}

function drawGuardianMarks(ctx, en, frame) {
    if (!en.mark) return;
    const a = 0.34 + 0.16 * Math.sin(frame * 0.15);
    en.mark.forEach(t => {
        ctx.fillStyle = `rgba(244, 63, 94, ${a})`;
        ctx.fillRect(t.x * 32, t.y * 32, 31, 31);
        ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 1;
        ctx.strokeRect(t.x * 32 + 1.5, t.y * 32 + 1.5, 28, 28);
    });
}

/* Each guardian has its own shape, drawn around the centre of its tile. */
function drawGuardian(ctx, en, frame) {
    const cx = en.x * 32 + 16, cy = en.y * 32 + 16;
    const bob = Math.sin(frame * 0.08) * 1.2;
    const poly = (color, pts) => {
        ctx.fillStyle = color; ctx.beginPath();
        pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath(); ctx.fill();
    };
    const dot = (color, x, y, r) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    ctx.save();
    ctx.translate(cx, cy + bob);
    if (en.guardian === 'tarasque') {
        [-10, -4, 4, 10].forEach(x => { ctx.fillStyle = '#854d0e'; ctx.fillRect(x - 2, 7, 4, 6); });
        ctx.fillStyle = '#4d7c0f'; ctx.beginPath(); ctx.ellipse(0, 4, 15, 12, 0, Math.PI, 0); ctx.fill();
        ctx.fillRect(-15, 4, 30, 5);
        [-9, -3, 3, 9].forEach((x, i) => poly('#fde68a', [[x - 3, i % 3 ? -6 : -3], [x, i % 3 ? -14 : -10], [x + 3, i % 3 ? -6 : -3]]));
        if (!en.mark) { dot('#a16207', -15, 4, 7); dot('#fef08a', -17, 2, 1.8); dot('#fef08a', -12, 2, 1.8); }
    } else if (en.guardian === 'graoully') {
        const wing = Math.sin(frame * 0.12) * 3;
        poly('#581c87', [[-3, -2], [-18, -13 + wing], [-13, -3], [-17, 3 + wing]]);
        poly('#581c87', [[3, -2], [18, -13 + wing], [13, -3], [17, 3 + wing]]);
        ctx.fillStyle = '#7e22ce'; ctx.beginPath(); ctx.ellipse(0, 4, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
        dot('#9333ea', 0, -8, en.mark ? 8 : 6.5);
        poly('#e9d5ff', [[-5, -12], [-8, -18], [-2, -14]]);
        poly('#e9d5ff', [[5, -12], [8, -18], [2, -14]]);
        dot('#bef264', -2.5, -9, 1.6); dot('#bef264', 2.5, -9, 1.6);
        if (en.mark) dot('#84cc16', 0, -4, 3);
    } else {
        [-9, 9].forEach(x => { ctx.fillStyle = '#881337'; ctx.fillRect(x - 3, 5, 6, 9); });
        ctx.fillStyle = '#be123c'; ctx.beginPath(); ctx.ellipse(0, 2, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
        dot('#e11d48', 0, -4, 8);
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * 5, -8); ctx.quadraticCurveTo(s * 17, -10, s * 14, -19); ctx.stroke(); });
        poly('#67e8f9', [[-3, 3], [0, -1], [3, 3], [0, 8]]);
        dot('#fef08a', -3, -5, 1.7); dot('#fef08a', 3, -5, 1.7);
    }
    ctx.restore();
    ctx.fillStyle = '#0f172a'; ctx.fillRect(cx - 16, cy - 24, 32, 4);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(cx - 15, cy - 23, 30 * Math.max(0, en.hp / en.maxHp), 2);
}
