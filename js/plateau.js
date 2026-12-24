"use strict";

/**
 * ============================================================================
 * 12. NOUVEAUTÉ ÉTAPE 3 : LE PLATEAU PARTY-GAME (MARIO PARTY / DICE DE CHOCOBO)
 * ============================================================================
 */
const partyCanvas = document.getElementById('canvas-party');
const partyCtx = partyCanvas.getContext('2d');

// Définition des 2 plateaux (34 et 36 cases avec coordonnées et embranchements)
const PARTY_BOARDS = {
    valley: {
        name: 'Vallée des Chocobos',
        bg: '#1b4332',
        pathColor: '#d97706',
        tiles: [
            { x: 110, y: 400, type: 'start', next: [1] },
            { x: 185, y: 400, type: 'blue',  next: [2] },
            { x: 260, y: 400, type: 'item',  next: [3] },
            { x: 335, y: 400, type: 'blue',  next: [4] },
            { x: 410, y: 400, type: 'red',   next: [5] },
            { x: 485, y: 400, type: 'blue',  next: [6] },
            { x: 560, y: 400, type: 'shop',  next: [7] },
            { x: 630, y: 365, type: 'blue',  next: [8] },
            { x: 645, y: 295, type: 'mog',   next: [9] },
            { x: 645, y: 225, type: 'blue',  next: [10, 26] }, // Embranchement !
            { x: 645, y: 155, type: 'duel',  next: [11] },
            { x: 615, y: 90,  type: 'blue',  next: [12] },
            { x: 540, y: 75,  type: 'item',  next: [13] },
            { x: 465, y: 75,  type: 'blue',  next: [14] },
            { x: 390, y: 75,  type: 'red',   next: [15] },
            { x: 315, y: 75,  type: 'blue',  next: [16] },
            { x: 240, y: 75,  type: 'mog',   next: [17] },
            { x: 165, y: 75,  type: 'blue',  next: [18] },
            { x: 95,  y: 105, type: 'item',  next: [19] },
            { x: 75,  y: 175, type: 'blue',  next: [20] },
            { x: 75,  y: 245, type: 'duel',  next: [21] },
            { x: 75,  y: 315, type: 'blue',  next: [22] },
            { x: 110, y: 360, type: 'red',   next: [0] },
            // Raccourci central (indices 23..33 -> réindexés proprement ci-dessous)
            { x: 565, y: 225, type: 'blue',  next: [24] },
            { x: 490, y: 225, type: 'item',  next: [25] },
            { x: 415, y: 225, type: 'mog',   next: [26] },
            { x: 340, y: 225, type: 'blue',  next: [27] },
            { x: 265, y: 225, type: 'duel',  next: [28] },
            { x: 190, y: 225, type: 'blue',  next: [29] },
            { x: 145, y: 265, type: 'blue',  next: [21] },
            { x: 340, y: 150, type: 'blue',  next: [15] },
            { x: 340, y: 300, type: 'blue',  next: [4] },
            { x: 490, y: 150, type: 'item',  next: [13] },
            { x: 490, y: 300, type: 'blue',  next: [5] }
        ]
    },
    gold_saucer: {
        name: 'Citadelle du Gold Saucer',
        bg: '#241438',
        pathColor: '#c084fc',
        tiles: [
            { x: 360, y: 420, type: 'start', next: [1] },
            { x: 445, y: 415, type: 'blue',  next: [2] },
            { x: 530, y: 390, type: 'duel',  next: [3] },
            { x: 605, y: 340, type: 'blue',  next: [4] },
            { x: 645, y: 265, type: 'shop',  next: [5, 24] }, // Embranchement 1
            { x: 645, y: 185, type: 'red',   next: [6] },
            { x: 605, y: 115, type: 'blue',  next: [7] },
            { x: 530, y: 75,  type: 'mog',   next: [8] },
            { x: 445, y: 60,  type: 'blue',  next: [9] },
            { x: 360, y: 60,  type: 'item',  next: [10] },
            { x: 275, y: 60,  type: 'blue',  next: [11] },
            { x: 190, y: 75,  type: 'duel',  next: [12] },
            { x: 115, y: 115, type: 'blue',  next: [13] },
            { x: 75,  y: 185, type: 'item',  next: [14, 30] }, // Embranchement 2
            { x: 75,  y: 265, type: 'blue',  next: [15] },
            { x: 115, y: 340, type: 'red',   next: [16] },
            { x: 190, y: 390, type: 'blue',  next: [17] },
            { x: 275, y: 415, type: 'mog',   next: [0] },
            // Boucle intérieure étoilée (18..35)
            { x: 545, y: 265, type: 'blue',  next: [19] },
            { x: 465, y: 295, type: 'duel',  next: [20] },
            { x: 360, y: 310, type: 'item',  next: [21] },
            { x: 255, y: 295, type: 'blue',  next: [22] },
            { x: 175, y: 265, type: 'mog',   next: [14] },
            { x: 360, y: 235, type: 'duel',  next: [20] },
            { x: 545, y: 225, type: 'blue',  next: [19] },
            { x: 465, y: 180, type: 'item',  next: [26] },
            { x: 360, y: 165, type: 'blue',  next: [27] },
            { x: 255, y: 180, type: 'duel',  next: [28] },
            { x: 175, y: 215, type: 'blue',  next: [13] },
            { x: 360, y: 115, type: 'blue',  next: [9] },
            { x: 165, y: 225, type: 'blue',  next: [27] },
            { x: 260, y: 240, type: 'item',  next: [23] },
            { x: 460, y: 240, type: 'blue',  next: [23] },
            { x: 360, y: 365, type: 'blue',  next: [0] },
            { x: 215, y: 140, type: 'red',   next: [12] },
            { x: 505, y: 140, type: 'blue',  next: [6] }
        ]
    }
};
// Sécurisation des indices next[] du plateau valley
PARTY_BOARDS.valley.tiles[9].next = [10, 23];
// Some tiles had no path leading to them (the Crystal Star could land out of reach): they become shortcuts.
const EXTRA_PATHS = {
    valley: { 24: [32, 33], 26: [30, 31] },
    gold_saucer: { 4: [18], 19: [32], 20: [33], 21: [31], 24: [25], 25: [35], 26: [29], 27: [34] }
};
Object.entries(EXTRA_PATHS).forEach(([key, paths]) => {
    Object.entries(paths).forEach(([from, to]) => { PARTY_BOARDS[key].tiles[from].next.push(...to); });
});

/* Number of steps from a tile to another, following the direction of the paths. */
function tileDistance(board, from, to) {
    const seen = new Set([from]);
    let front = [from];
    for (let d = 0; front.length; d++) {
        if (front.includes(to)) return d;
        const next = [];
        front.forEach(i => board.tiles[i].next.forEach(n => { if (!seen.has(n)) { seen.add(n); next.push(n); } }));
        front = next;
    }
    return Infinity;
}

/* Waits of the board: frozen by the Pause menu and while another screen is shown. */
let partyTimers = [];
function partyLater(fn, ms) { partyTimers.push({ fn, left: ms / 1000, gen: partyState.gen }); }
function tickPartyTimers(dt) {
    if (currentScreen !== 'party' || !partyTimers.length) return;
    partyTimers.forEach(t => { t.left -= dt; });
    const due = partyTimers.filter(t => t.left <= 0);
    partyTimers = partyTimers.filter(t => t.left > 0);
    due.forEach(t => { if (t.gen === partyState.gen && partyState.active) t.fn(); });
}

const AI_TRAITS = {
    ai_easy: { item: 0.25, star: 0.6, random: 0.6, duel: 0, arena: 2 },
    ai_med:  { item: 0.55, star: 1,   random: 0.15, duel: 0, arena: 4 },
    ai_hard: { item: 0.85, star: 1,   random: 0,    duel: 1, arena: 6 }
};
const aiTraits = p => AI_TRAITS[p.aiLevel] || AI_TRAITS.ai_med;

const partyState = {
    active: false,
    inMiniGame: false,
    boardKey: 'valley',
    maxTurns: 10,
    turn: 1,
    curPlayerIdx: 0,
    players: [],
    starTileIdx: 12,
    mudTiles: [], // indices de cases piégées
    diceBonus: 0,
    diceCount: 1,
    forcedRoll: null,
    moving: false,
    stepsLeft: 0,
    frame: 0,
    lastMiniGameIdx: -1,
    gen: 0,            // changes when a party starts or stops: old waits are dropped
    miniScreen: null,  // screen of the mini-game being played
    choices: null      // tiles offered at a fork
};

function abortParty() {
    partyState.active = false;
    partyState.inMiniGame = false;
    partyState.moving = false;
    partyState.choices = null;
    partyState.gen++;
    partyTimers = [];
    closePartyModal();
    document.getElementById('party-dice-box').classList.remove('dice-rolling');
}

function showPartyBoard() {
    document.getElementById('party-setup-view').classList.add('hidden');
    document.getElementById('party-active-view').classList.remove('hidden');
}

function renderPartySetup() {
    document.getElementById('party-setup-view').classList.remove('hidden');
    document.getElementById('party-active-view').classList.add('hidden');
    document.getElementById('party-p1-summary').textContent = `${gameState.name} (${(CARTS[gameState.cart] || CARTS.sulky).name})`;

    const slotsEl = document.getElementById('party-slots-config');
    const level = Salle.difficulty();
    const usual = level === 'facile' ? 'ai_easy' : (level === 'difficile' ? 'ai_hard' : 'ai_med');
    const strong = level === 'facile' ? 'ai_med' : 'ai_hard';
    const defaults = [
        { name: gameState.name, type: 'human1', plumage: gameState.plumage },
        { name: 'Choco-Bleu',   type: usual,  plumage: 'blue' },
        { name: 'Choco-Vert',   type: usual,  plumage: 'green' },
        { name: 'Teioh Noir',   type: strong, plumage: 'black' }
    ];

    slotsEl.innerHTML = defaults.map((d, idx) => `
        <div class="party-slot">
            <input type="text" id="pslot-name-${idx}" value="${d.name}" ${idx === 0 ? 'readonly' : ''} style="width:100%;">
            <select id="pslot-type-${idx}">
                ${idx === 0
                    ? '<option value="human1" selected>👤 Humain (J1)</option>'
                    : `<option value="human2">👤 Humain local</option>
                       <option value="ai_easy" ${d.type === 'ai_easy' ? 'selected' : ''}>🤖 IA Facile</option>
                       <option value="ai_med" ${d.type === 'ai_med' ? 'selected' : ''}>🤖 IA Normale</option>
                       <option value="ai_hard" ${d.type === 'ai_hard' ? 'selected' : ''}>🤖 IA Experte</option>
                       <option value="none">❌ Désactivé</option>`
                }
            </select>
            <select id="pslot-plumage-${idx}" ${idx === 0 ? 'disabled' : ''}>
                ${Object.values(PLUMAGES).map(pl => `<option value="${pl.id}" ${pl.id === d.plumage ? 'selected' : ''}>${pl.name}</option>`).join('')}
            </select>
        </div>
    `).join('');
    slotsEl.querySelectorAll('select').forEach(s => s.addEventListener('change', renderPartyKeys));
    renderPartyKeys();
}

/* Tells each local player which keys and which pad are theirs. */
function renderPartyKeys() {
    let n = 0;
    const lines = [];
    for (let i = 0; i < 4; i++) {
        const select = document.getElementById(`pslot-type-${i}`);
        if (!select || !select.value.startsWith('human')) continue;
        lines.push(`<strong>J${n + 1}</strong> : ${PLAYER_HINTS[n]} ou manette ${n + 1}`);
        n++;
    }
    document.getElementById('party-keys').innerHTML = lines.join(' · ');
}

function abortPartyToSetup() {
    Salle.confirm('Abandonner la partie de plateau ?\nLes Gils et les Étoiles de ce tournoi seront perdus.', { ok: 'Abandonner' }).then(yes => {
        if (!yes) return;
        abortParty();
        renderPartySetup();
    });
}

function startPartyBoardGame() {
    audio.init();
    audio.playSong('party');
    abortParty();

    partyState.boardKey = document.getElementById('party-board-select').value;
    partyState.maxTurns = parseInt(document.getElementById('party-turns-select').value, 10) || 10;
    partyState.turn = 1;
    partyState.curPlayerIdx = 0;
    partyState.active = true;
    partyState.inMiniGame = false;
    partyState.mudTiles = [];
    partyState.diceBonus = 0;
    partyState.diceCount = 1;
    partyState.forcedRoll = null;

    const board = PARTY_BOARDS[partyState.boardKey];
    document.getElementById('party-board-title').textContent = `🎲 ${board.name.toUpperCase()}`;

    // Construire la liste des participants actifs
    partyState.players = [];
    let humanSlotCounter = 1;
    for (let i = 0; i < 4; i++) {
        const type = document.getElementById(`pslot-type-${i}`).value;
        if (type === 'none') continue;
        const isHuman = type.startsWith('human');
        partyState.players.push({
            id: partyState.players.length,
            isMainProfile: i === 0,
            name: i === 0 ? gameState.name : cleanName(document.getElementById(`pslot-name-${i}`).value, `Chocobo ${i + 1}`),
            isHuman,
            humanSlot: isHuman ? humanSlotCounter++ : 0,
            aiLevel: type,
            plumage: i === 0 ? gameState.plumage : document.getElementById(`pslot-plumage-${i}`).value,
            cart: i === 0 ? gameState.cart : ['sulky', 'royal', 'magitek', 'aero'][i % 4],
            tileIdx: 0,
            gils: 15,
            stars: 0,
            items: i === 0 ? ['turbo_green'] : [],
            tilesTraveled: 0,
            minigamesWon: 0
        });
    }

    placeNewCrystalStar();
    document.getElementById('party-setup-view').classList.add('hidden');
    document.getElementById('party-active-view').classList.remove('hidden');
    document.getElementById('party-modal').classList.add('hidden');

    beginPartyPlayerTurn();
    Salle.firstGuide('party');
}

function placeNewCrystalStar() {
    const board = PARTY_BOARDS[partyState.boardKey];
    let candidate;
    do {
        candidate = 3 + Math.floor(Math.random() * (board.tiles.length - 4));
    } while (candidate === partyState.starTileIdx);
    partyState.starTileIdx = candidate;
}

function renderPartyUI() {
    document.getElementById('party-turn-display').textContent = `${partyState.turn} / ${partyState.maxTurns}`;
    const curP = partyState.players[partyState.curPlayerIdx];
    document.getElementById('party-cur-player').textContent = curP ? curP.name : '-';

    // Scoreboard
    const sb = document.getElementById('party-scoreboard');
    sb.innerHTML = partyState.players.map((p, idx) => {
        const pl = PLUMAGES[p.plumage] || PLUMAGES.yellow;
        const active = idx === partyState.curPlayerIdx;
        return `
            <div class="parchment-box" style="padding:7px 10px; border-width:${active ? '3px' : '2px'}; border-color:${active ? '#2e8b57' : '#b88414'};">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-weight:bold; display:flex; align-items:center; gap:6px;">
                        <span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${pl.main};border:1px solid #000;"></span>
                        ${active ? '▶ ' : ''}${p.name} <small style="font-weight:normal;">(${p.isHuman ? 'Humain' : 'IA'})</small>
                    </span>
                    <span style="font-weight:bold;">⭐ ${p.stars} | 💰 ${p.gils} G</span>
                </div>
            </div>
        `;
    }).join('');

    // Barre d'objets du joueur actif
    const itemsEl = document.getElementById('party-items-bar');
    if (!curP || !curP.items.length) {
        itemsEl.innerHTML = '<small style="color:#cbd5e1;">Aucun objet en poche.</small>';
    } else {
        itemsEl.innerHTML = curP.items.map((itemId, idx) => {
            const it = PARTY_ITEMS[itemId];
            return `<button onclick="usePartyItem(${idx})" ${!curP.isHuman || partyState.moving ? 'disabled' : ''} class="btn" style="padding:3px 7px; font-size:0.78rem;" title="${it.desc}">${it.icon} ${it.name}</button>`;
        }).join('');
    }
}

function beginPartyPlayerTurn() {
    partyState.diceBonus = 0;
    partyState.diceCount = 1;
    partyState.forcedRoll = null;
    partyState.moving = false;

    const p = partyState.players[partyState.curPlayerIdx];
    renderPartyUI();
    document.getElementById('party-dice-box').textContent = '🎲 ?';

    if (p.isHuman) {
        document.getElementById('party-status-text').textContent = `C'est au tour de ${p.name} ! Utilisez un objet ou lancez le dé.`;
        document.getElementById('btn-party-roll').disabled = false;
        document.getElementById('btn-party-roll').focus({ preventScroll: true });
    } else {
        document.getElementById('party-status-text').textContent = `🤖 ${p.name} réfléchit...`;
        document.getElementById('btn-party-roll').disabled = true;
        partyLater(() => {
            // L'IA utilise un objet si pertinent
            if (p.items.length > 0 && Math.random() < aiTraits(p).item) {
                usePartyItem(0, true);
            }
            partyLater(partyRollDice, 500);
        }, 700);
    }
}

function usePartyItem(itemIdx, silentAI = false) {
    const p = partyState.players[partyState.curPlayerIdx];
    if (!p || !partyState.active || partyState.moving || (!p.isHuman && !silentAI)) return;
    const itemId = p.items.splice(itemIdx, 1)[0];
    const it = PARTY_ITEMS[itemId];
    audio.sfxCoin();

    if (itemId === 'double_dice') {
        partyState.diceCount = 2;
        document.getElementById('party-status-text').textContent = `${p.name} active le Dé Double !`;
    } else if (itemId === 'loaded_dice') {
        partyState.forcedRoll = 6;
        document.getElementById('party-status-text').textContent = `${p.name} active le Dé Pipé (6) !`;
    } else if (itemId === 'turbo_green') {
        partyState.diceBonus += 3;
        document.getElementById('party-status-text').textContent = `${p.name} croque un Légume Turbo (+3 cases) !`;
    } else if (itemId === 'mud_trap') {
        if (!partyState.mudTiles.includes(p.tileIdx)) partyState.mudTiles.push(p.tileIdx);
        document.getElementById('party-status-text').textContent = `${p.name} pose un Piège à Boue sur sa case !`;
    }
    renderPartyUI();
}

function partyRollDice() {
    const p = partyState.players[partyState.curPlayerIdx];
    if (!p || !partyState.active || partyState.moving) return;
    document.getElementById('btn-party-roll').disabled = true;
    partyState.moving = true;

    const diceBox = document.getElementById('party-dice-box');
    diceBox.classList.add('dice-rolling');

    let ticks = 0;
    const rollStep = () => {
        audio.sfxDice();
        diceBox.textContent = `🎲 ${1 + Math.floor(Math.random() * 6)}`;
        ticks++;
        if (ticks < 10) { partyLater(rollStep, 65); return; }
            diceBox.classList.remove('dice-rolling');

            let roll = partyState.forcedRoll !== null
                ? partyState.forcedRoll
                : (partyState.diceCount === 2
                    ? (1 + Math.floor(Math.random() * 6)) + (1 + Math.floor(Math.random() * 6))
                    : (1 + Math.floor(Math.random() * 6)));

            // Petit bonus d'Agilité/Vitesse du Chocobo principal (1 chance sur 4 de +1 case)
            if (p.isMainProfile && partyState.forcedRoll === null && Math.random() < getEffectiveStats().speed * 0.004) roll += 1;

            const totalSteps = roll + partyState.diceBonus;
            diceBox.textContent = `🎲 ${totalSteps}`;
            document.getElementById('party-status-text').textContent = `${p.name} avance de ${totalSteps} case(s) !`;
            stepPartyPlayer(totalSteps);
    };
    partyLater(rollStep, 65);
}

function stepPartyPlayer(steps) {
    const p = partyState.players[partyState.curPlayerIdx];
    const board = PARTY_BOARDS[partyState.boardKey];

    if (steps <= 0) {
        resolvePartyTileEffect(p, board.tiles[p.tileIdx]);
        return;
    }

    const curTile = board.tiles[p.tileIdx];
    // Si embranchement (2 chemins possibles)
    if (curTile.next.length > 1) {
        if (p.isHuman) {
            partyState.choices = curTile.next;
            openPartyModal(
                '🔀 EMBRANCHEMENT !',
                '<p>Choisissez votre direction : les numéros sont posés sur le plateau.</p>',
                curTile.next.map((nextIdx, i) => {
                    const to = board.tiles[nextIdx];
                    const dx = to.x - curTile.x, dy = to.y - curTile.y;
                    const arrow = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '➡️' : '⬅️') : (dy > 0 ? '⬇️' : '⬆️');
                    return {
                        label: `${i + 1} ${arrow} ${i === 0 ? 'Chemin principal' : 'Raccourci'}`,
                        cls: i === 0 ? 'btn-blue' : 'btn-active',
                        fn: () => {
                            closePartyModal();
                            advanceOneStep(p, nextIdx, steps);
                        }
                    };
                }),
                true
            );
            return;
        } else {
            // The computer takes the shortest road to the Crystal Star (a weak one often wanders).
            const lucky = Math.random() < aiTraits(p).random;
            const bestNext = lucky
                ? curTile.next[Math.floor(Math.random() * curTile.next.length)]
                : [...curTile.next].sort((a, b) => tileDistance(board, a, partyState.starTileIdx) - tileDistance(board, b, partyState.starTileIdx))[0];
            advanceOneStep(p, bestNext, steps);
            return;
        }
    }

    advanceOneStep(p, curTile.next[0], steps);
}

function advanceOneStep(p, nextIdx, steps) {
    p.tileIdx = nextIdx;
    p.tilesTraveled++;
    audio.sfxStep();

    // 1. Vérifier Piège à Boue sur la case traversée
    const mudPos = partyState.mudTiles.indexOf(p.tileIdx);
    if (mudPos !== -1) {
        partyState.mudTiles.splice(mudPos, 1);
        const loss = Math.min(p.gils, 5);
        p.gils -= loss;
        audio.sfxHit();
        showToast(`💩 ${p.name} marche dans un Piège à Boue (-${loss} Gils) !`, 1800);
        renderPartyUI();
    }

    // 2. Vérifier passage sur l'Étoile de Cristal (20 Gils)
    if (p.tileIdx === partyState.starTileIdx) {
        if (p.gils >= 20) {
            if (p.isHuman) {
                openPartyModal(
                    '⭐ ÉTOILE DE CRISTAL !',
                    `<p><strong>${p.name}</strong> passe devant l'Étoile de Cristal !</p><p>Souhaitez-vous l'acheter pour <strong>20 Gils</strong> ?</p>`,
                    [
                        {
                            label: '⭐ Acheter l’Étoile (20 Gils)',
                            cls: 'btn-active',
                            fn: () => {
                                p.gils -= 20; p.stars++;
                                placeNewCrystalStar();
                                audio.sfxFanfare();
                                closePartyModal();
                                renderPartyUI();
                                partyLater(() => stepPartyPlayer(steps - 1), 240);
                            }
                        },
                        {
                            label: 'Continuer sans acheter',
                            cls: '',
                            fn: () => {
                                closePartyModal();
                                partyLater(() => stepPartyPlayer(steps - 1), 240);
                            }
                        }
                    ]
                );
                return;
            } else if (Math.random() < aiTraits(p).star) {
                p.gils -= 20; p.stars++;
                placeNewCrystalStar();
                audio.sfxFanfare();
                showToast(`⭐ ${p.name} acquiert une Étoile de Cristal !`, 2200);
                renderPartyUI();
            }
        } else {
            showToast(`⭐ ${p.name} passe devant l'Étoile mais n'a pas 20 Gils !`, 1800);
        }
    }

    partyLater(() => stepPartyPlayer(steps - 1), 240);
}

function resolvePartyTileEffect(p, tile) {
    const board = PARTY_BOARDS[partyState.boardKey];
    renderPartyUI();

    if (tile.type === 'blue' || tile.type === 'start') {
        p.gils += 3;
        audio.sfxCoin();
        document.getElementById('party-status-text').textContent = `🔵 Case Bleue : ${p.name} gagne +3 Gils !`;
        renderPartyUI();
        partyLater(endPartyPlayerTurn, 950);
    } else if (tile.type === 'red') {
        const loss = Math.min(p.gils, 3);
        p.gils -= loss;
        audio.sfxHit();
        document.getElementById('party-status-text').textContent = `🔴 Case Rouge : ${p.name} perd ${loss} Gils !`;
        renderPartyUI();
        partyLater(endPartyPlayerTurn, 950);
    } else if (tile.type === 'item') {
        const keysPool = Object.keys(PARTY_ITEMS);
        const winItem = PARTY_ITEMS[keysPool[Math.floor(Math.random() * keysPool.length)]];
        if (p.items.length < 3) p.items.push(winItem.id);
        audio.sfxCoin();
        document.getElementById('party-status-text').textContent = `🟢 Case Objet : ${p.name} obtient ${winItem.icon} ${winItem.name} !`;
        renderPartyUI();
        partyLater(endPartyPlayerTurn, 1050);
    } else if (tile.type === 'shop') {
        if (p.isHuman) {
            const btns = Object.values(PARTY_ITEMS).map(it => ({
                label: `${it.icon} ${it.name} (${it.price}G)`,
                cls: p.gils >= it.price && p.items.length < 3 ? 'btn-green' : '',
                disabled: p.gils < it.price || p.items.length >= 3,
                fn: () => {
                    p.gils -= it.price; p.items.push(it.id); audio.sfxCoin();
                    closePartyModal(); renderPartyUI(); endPartyPlayerTurn();
                }
            }));
            btns.push({ label: 'Quitter la boutique', cls: '', fn: () => { closePartyModal(); endPartyPlayerTurn(); } });
            openPartyModal('🏪 BOUTIQUE MOG DU PLATEAU', `<p>Bienvenue Kupo ! Vous avez <strong>${p.gils} Gils</strong> (max 3 objets).</p>`, btns);
        } else {
            // A strong computer keeps enough for the Star.
            const spare = p.aiLevel === 'ai_hard' ? 28 : 10;
            if (p.gils >= spare && p.items.length < 3 && (p.aiLevel !== 'ai_easy' || Math.random() < 0.5)) { p.gils -= 8; p.items.push('double_dice'); }
            partyLater(endPartyPlayerTurn, 800);
        }
    } else if (tile.type === 'mog') {
        // Case Événement Mog
        const ev = Math.floor(Math.random() * 3);
        let msg = '';
        if (ev === 0) {
            p.gils += 10;
            msg = `🪄 Le Mog bénit ${p.name} : +10 Gils offerts !`;
            audio.sfxCoin();
        } else if (ev === 1) {
            const before = board.tiles.map((t, i) => (t.next.includes(partyState.starTileIdx) ? i : -1)).filter(i => i >= 0);
            p.tileIdx = before.length ? before[Math.floor(Math.random() * before.length)] : 0;
            msg = `🌀 Téléportation Mog ! ${p.name} est projeté juste devant l'Étoile de Cristal !`;
            audio.sfxKweh(2);
        } else {
            const rich = [...partyState.players].sort((a, b) => b.gils - a.gils)[0];
            if (rich && rich.id !== p.id && rich.gils >= 6) {
                rich.gils -= 6; p.gils += 6;
                msg = `⚖️ Taxe Mog ! ${p.name} prélève 6 Gils à ${rich.name} !`;
            } else {
                p.gils += 6;
                msg = `🎁 Cadeau Mog : +6 Gils pour ${p.name} !`;
            }
            audio.sfxCoin();
        }
        renderPartyUI();
        if (p.isHuman) {
            openPartyModal('🟣 ÉVÉNEMENT MOG !', `<p>${msg}</p>`, [{ label: 'Continuer', cls: 'btn-active', fn: () => { closePartyModal(); endPartyPlayerTurn(); } }]);
        } else {
            document.getElementById('party-status-text').textContent = msg;
            partyLater(endPartyPlayerTurn, 1200);
        }
    } else if (tile.type === 'duel') {
        // Case Duel entre le joueur actif et un rival aléatoire
        const rivals = partyState.players.filter(x => x.id !== p.id);
        // Alone on the board, the Mog takes up the challenge.
        const opp = rivals.length ? rivals[Math.floor(Math.random() * rivals.length)] : { id: -1, name: 'Mog', gils: 8, isHuman: false, aiLevel: 'ai_med' };
        const stake = Math.min(8, opp.gils, Math.max(4, p.gils));

        const runDuel = () => {
            const r1 = 1 + Math.floor(Math.random() * 6) + (p.isMainProfile ? 1 : (p.isHuman ? 0 : aiTraits(p).duel));
            const r2 = 1 + Math.floor(Math.random() * 6) + (opp.isHuman ? 0 : aiTraits(opp).duel);
            const win = r1 >= r2;
            const winner = win ? p : opp, loser = win ? opp : p;
            const paid = Math.min(stake, loser.gils);
            loser.gils -= paid;
            winner.gils += paid;
            audio.sfxFanfare();
            renderPartyUI();
            const resTxt = `<p>🎲 <strong>${p.name}</strong> tire <strong>${r1}</strong> contre <strong>${opp.name}</strong> qui tire <strong>${r2}</strong> !</p>
                            <p><strong>${winner.name}</strong> remporte le duel et vole <strong>${paid} Gils</strong> !</p>`;
            openPartyModal('⚔️ RÉSULTAT DU DUEL !', resTxt, [{ label: 'Continuer', cls: 'btn-active', fn: () => { closePartyModal(); endPartyPlayerTurn(); } }]);
        };

        if (p.isHuman) {
            openPartyModal('⚔️ CASE DUEL !', `<p><strong>${p.name}</strong> défie <strong>${opp.name}</strong> au lancer de dé pour <strong>${stake} Gils</strong> !</p>`, [
                { label: '🎲 Lancer le dé de Duel !', cls: 'btn-red', fn: runDuel }
            ]);
        } else {
            runDuel();
        }
    }
}

function endPartyPlayerTurn() {
    if (!partyState.active) return;
    partyState.moving = false;
    partyState.curPlayerIdx++;

    // Si tous les joueurs ont joué leur tour -> déclencher le Mini-Jeu de fin de tour !
    if (partyState.curPlayerIdx >= partyState.players.length) {
        partyState.curPlayerIdx = 0;
        triggerPartyInterTurnMiniGame();
    } else {
        beginPartyPlayerTurn();
    }
}

function triggerPartyInterTurnMiniGame() {
    // Rotation parmi 4 épreuves
    let mgIdx;
    do { mgIdx = Math.floor(Math.random() * 4); } while (mgIdx === partyState.lastMiniGameIdx);
    partyState.lastMiniGameIdx = mgIdx;

    const mgList = [
        { id: 'dig',      name: '⛏️ Creuse ! Chocobo ! (Fouille Rapide)', desc: 'Déterrez un maximum de coffres en 35 secondes !' },
        { id: 'gp',       name: '🏁 Grand Prix des Chariots (2 Tours)',    desc: 'Premier à franchir la ligne d’arrivée après 2 tours !' },
        { id: 'balloons', name: '🎈 Slalom aux Ballons Chrono',          desc: 'Attrapez des ballons (-3s) et esquivez les oiseaux (+3s) !' },
        { id: 'arena',    name: '⚡ Défi Réflexe & Dés de l’Arène',      desc: 'Épreuve express combinant vos statistiques et votre chance !' }
    ];
    const chosen = mgList[mgIdx];

    openPartyModal(
        `🎮 MINI-JEU DU TOUR ${partyState.turn} / ${partyState.maxTurns}`,
        `<h3 style="margin-bottom:6px;">${chosen.name}</h3><p>${chosen.desc}</p><p style="font-size:0.86rem;">Gains : <strong>1er +15 G</strong> | <strong>2e +10 G</strong> | <strong>3e +5 G</strong> | <strong>4e +2 G</strong></p>`,
        [{
            label: '▶ Lancer le Mini-Jeu !',
            cls: 'btn-active',
            fn: () => {
                closePartyModal();
                partyState.inMiniGame = true;
                partyState.miniScreen = chosen.id === 'dig' ? 'dig' : (chosen.id === 'arena' ? 'party' : 'race');
                if (chosen.id === 'dig') {
                    switchScreen('dig', null, true);
                    startDigGame(partyState.players);
                } else if (chosen.id === 'gp' || chosen.id === 'balloons') {
                    switchScreen('race', chosen.id, true);
                    startRaceGame(partyState.players, chosen.id);
                } else {
                    // Arène Express (résolution rapide sur le plateau)
                    const eff = getEffectiveStats();
                    const scores = partyState.players.map((p, idx) => ({
                        id: idx,
                        pts: (1 + Math.floor(Math.random() * 20)) + (p.isMainProfile ? Math.floor((eff.speed + eff.flair) * 0.15) : (p.isHuman ? 4 : aiTraits(p).arena))
                    })).sort((a, b) => b.pts - a.pts);
                    resolvePartyMiniGame(scores.map(s => s.id));
                }
            }
        }]
    );
}

function resolvePartyMiniGame(rankedPlayerIndices) {
    partyState.inMiniGame = false;
    switchScreen('party', null, true);

    const rewards = [15, 10, 5, 2];
    const lines = rankedPlayerIndices.map((pIdx, rank) => {
        const pl = partyState.players[pIdx];
        const gain = rewards[rank] || 2;
        pl.gils += gain;
        if (rank === 0) pl.minigamesWon++;
        return `<div><strong>#${rank + 1} ${pl.name}</strong> : +${gain} Gils</div>`;
    });

    renderPartyUI();
    audio.sfxFanfare();

    openPartyModal(
        '🏆 RÉSULTATS DU MINI-JEU !',
        lines.join(''),
        [{
            label: partyState.turn >= partyState.maxTurns ? '👑 Cérémonie Finale !' : 'Tour Suivant ➔',
            cls: 'btn-active',
            fn: () => {
                closePartyModal();
                if (partyState.turn >= partyState.maxTurns) {
                    finishPartyCeremony();
                } else {
                    partyState.turn++;
                    beginPartyPlayerTurn();
                }
            }
        }]
    );
}

function finishPartyCeremony() {
    partyState.active = false;
    audio.sfxFanfare();

    // Attribution des 2 Étoiles Bonus (façon Mario Party)
    const mostMiniGames = [...partyState.players].sort((a, b) => b.minigamesWon - a.minigamesWon)[0];
    const mostTravel = [...partyState.players].sort((a, b) => b.tilesTraveled - a.tilesTraveled)[0];
    if (mostMiniGames) mostMiniGames.stars++;
    if (mostTravel) mostTravel.stars++;

    // Classement final : Étoiles d'abord, puis Gils
    const finalRank = [...partyState.players].sort((a, b) => (b.stars - a.stars) || (b.gils - a.gils));

    // Transfert des récompenses du Joueur 1 vers son profil RPG principal !
    const mainP = partyState.players.find(p => p.isMainProfile);
    let transferHtml = '';
    if (mainP) {
        const p1Rank = finalRank.findIndex(p => p.id === mainP.id) + 1;
        const gilsEarned = mainP.gils * 5 + (p1Rank === 1 ? 300 : 100);
        gameState.gils += gilsEarned;
        gameState.partyStarsTotal = (gameState.partyStarsTotal || 0) + mainP.stars;
        if (p1Rank === 1) {
            gameState.trophies++; Salle.add('plateau_victoires');
            if (finalRank.length > 1) gameState.partyWins++;
        }
        saveGame();
        transferHtml = `<div style="margin-top:8px; padding-top:8px; border-top:1px solid #b88414; color:#15803d; font-weight:bold;">
            💾 Profil Principal (${gameState.name}) : +${gilsEarned} Gils & +${mainP.stars} Étoile(s) enregistrés !
        </div>`;
    }

    openPartyModal(
        '👑 CÉRÉMONIE FINALE DU TOURNOI !',
        `
            <div style="margin-bottom:8px; font-size:0.88rem;">
                <div>🌟 <strong>Étoile Bonus Mini-Jeux :</strong> ${mostMiniGames.name} (+1 ⭐)</div>
                <div>🧭 <strong>Étoile Bonus Explorateur :</strong> ${mostTravel.name} (+1 ⭐)</div>
            </div>
            <hr>
            ${finalRank.map((p, i) => `<div style="font-size:1rem;"><strong>#${i + 1} ${p.name}</strong> : ⭐ ${p.stars} Étoile(s) | 💰 ${p.gils} Gils</div>`).join('')}
            ${transferHtml}
        `,
        [{
            label: 'Terminer & Retour au Menu',
            cls: 'btn-active',
            fn: () => {
                closePartyModal();
                renderPartySetup();
                checkQuest();
            }
        }]
    );
}

function openPartyModal(title, htmlBody, buttons, low = false) {
    document.getElementById('party-modal').classList.toggle('modal-low', low);
    document.getElementById('party-modal-title').textContent = title;
    document.getElementById('party-modal-body').innerHTML = htmlBody;
    const actEl = document.getElementById('party-modal-actions');
    actEl.innerHTML = '';
    buttons.forEach(b => {
        const btn = document.createElement('button');
        btn.className = `btn ${b.cls || ''}`;
        btn.textContent = b.label;
        if (b.disabled) btn.disabled = true;
        btn.onclick = b.fn;
        actEl.appendChild(btn);
    });
    document.getElementById('party-modal').classList.remove('hidden');
    const first = actEl.querySelector('button.btn-active:not(:disabled)') || actEl.querySelector('button:not(:disabled)');
    if (first) first.focus({ preventScroll: true });
}

function closePartyModal() {
    partyState.choices = null;
    document.getElementById('party-modal').classList.add('hidden');
}

function tickPartyCanvas() {
    if (currentScreen !== 'party' || !partyState.active) return;
    partyState.frame++;

    const board = PARTY_BOARDS[partyState.boardKey];
    partyCtx.fillStyle = board.bg;
    partyCtx.fillRect(0, 0, 720, 480);

    // Décor subtil
    partyCtx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    partyCtx.lineWidth = 2;
    partyCtx.strokeRect(20, 20, 680, 440);

    // Liaisons entre cases
    partyCtx.strokeStyle = board.pathColor;
    partyCtx.lineWidth = 6;
    board.tiles.forEach((t, idx) => {
        t.next.forEach(nIdx => {
            const nt = board.tiles[nIdx];
            if (!nt) return;
            partyCtx.beginPath();
            partyCtx.moveTo(t.x, t.y);
            partyCtx.lineTo(nt.x, nt.y);
            partyCtx.stroke();
            const angle = Math.atan2(nt.y - t.y, nt.x - t.x);
            partyCtx.save();
            partyCtx.translate((t.x + nt.x) / 2, (t.y + nt.y) / 2);
            partyCtx.rotate(angle);
            partyCtx.fillStyle = '#fef08a';
            partyCtx.beginPath();
            partyCtx.moveTo(6, 0); partyCtx.lineTo(-4, -5); partyCtx.lineTo(-4, 5);
            partyCtx.fill();
            partyCtx.restore();
        });
    });

    // Cases du plateau
    const tileColors = {
        start: '#f8fafc',
        blue:  '#2563eb',
        red:   '#dc2626',
        item:  '#16a34a',
        mog:   '#9333ea',
        duel:  '#d97706',
        shop:  '#0891b2'
    };

    board.tiles.forEach((t, idx) => {
        partyCtx.fillStyle = tileColors[t.type] || '#2563eb';
        partyCtx.beginPath();
        partyCtx.arc(t.x, t.y, 14, 0, Math.PI * 2);
        partyCtx.fill();
        partyCtx.strokeStyle = '#fef08a';
        partyCtx.lineWidth = 2;
        partyCtx.stroke();

        // Piège à boue posé ?
        if (partyState.mudTiles.includes(idx)) {
            partyCtx.fillStyle = '#451a03';
            partyCtx.beginPath();
            partyCtx.arc(t.x, t.y, 8, 0, Math.PI * 2);
            partyCtx.fill();
        }
    });

    // Étoile de Cristal
    const st = board.tiles[partyState.starTileIdx];
    if (st) {
        const pulse = Math.sin(partyState.frame * 0.15) * 3;
        partyCtx.fillStyle = '#fde047';
        partyCtx.beginPath();
        partyCtx.arc(st.x, st.y - 20 + pulse, 11, 0, Math.PI * 2);
        partyCtx.fill();
        partyCtx.strokeStyle = '#ffffff';
        partyCtx.lineWidth = 2;
        partyCtx.stroke();
        partyCtx.fillStyle = '#0f172a';
        partyCtx.font = 'bold 12px sans-serif';
        partyCtx.textAlign = 'center';
        partyCtx.fillText('★', st.x, st.y - 16 + pulse);
    }

    // Pions Chocobos des joueurs
    const offsets = [[-8, -6], [8, -6], [-8, 6], [8, 6]];
    partyState.players.forEach((p, idx) => {
        const tile = board.tiles[p.tileIdx] || board.tiles[0];
        const off = offsets[idx % 4];
        drawChocobo(partyCtx, tile.x + off[0], tile.y + off[1] - 4, {
            plumageId: p.plumage,
            dir: 1,
            frame: idx === partyState.curPlayerIdx ? partyState.frame : 0,
            scale: 0.85,
            withCart: false
        });
    });

    (partyState.choices || []).forEach((tileIdx, i) => {
        const t = board.tiles[tileIdx];
        partyCtx.fillStyle = '#14100c';
        partyCtx.beginPath(); partyCtx.arc(t.x, t.y, 15, 0, Math.PI * 2); partyCtx.fill();
        partyCtx.strokeStyle = '#fde047'; partyCtx.lineWidth = 3; partyCtx.stroke();
        partyCtx.fillStyle = '#fde047';
        partyCtx.font = 'bold 18px sans-serif';
        partyCtx.textAlign = 'center';
        partyCtx.fillText(String(i + 1), t.x, t.y + 6);
    });
}

