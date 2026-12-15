"use strict";

/**
 * ============================================================================
 * 6. MODULE CARTE DU MONDE (FF9)
 * ============================================================================
 */
const wmCanvas = document.getElementById('canvas-worldmap');
const wmCtx = wmCanvas.getContext('2d');
let wmTarget = null;
let wmNearNode = null;
let wmDir = 1;
let wmFrame = 0;
let wmPeckFx = null;
let wmWasMoving = false;

wmCanvas.addEventListener('click', (e) => {
    const r = wmCanvas.getBoundingClientRect();
    wmTarget = {
        x: (e.clientX - r.left) * (wmCanvas.width / r.width),
        y: (e.clientY - r.top) * (wmCanvas.height / r.height)
    };
});

function enterWorldNode() {
    if (!wmNearNode) {
        showToast('Approchez-vous d’un lieu nommé ou appuyez sur F pour picorer le sol !');
        return;
    }
    audio.sfxCoin();
    if (wmNearNode.screen === 'race_gp') switchScreen('race', 'gp');
    else if (wmNearNode.screen === 'race_bal') switchScreen('race', 'balloons');
    else switchScreen(wmNearNode.screen);
}

function digWorldMap() {
    audio.sfxDig();
    wmPeckFx = { x: gameState.mapPos.x, y: gameState.mapPos.y, t: 24 };
    const flair = getEffectiveStats().flair;

    for (const cid of gameState.ownedChocographs) {
        if (gameState.solvedChocographs.includes(cid)) continue;
        const cg = CHOCOGRAPHS.find(c => c.id === cid);
        if (!cg) continue;
        const d = Math.hypot(gameState.mapPos.x - cg.x, gameState.mapPos.y - cg.y);
        if (d <= cg.r + flair * 0.25) {
            gameState.solvedChocographs.push(cg.id);
            cg.apply(gameState);
            saveGame();
            renderWorldChocographs();
            audio.sfxFanfare();
            showToast(`🎉 TRÉSOR DÉTERRÉ (${cg.name}) ! ${cg.rewardText}`, 4500);
            checkQuest();
            return;
        } else if (d <= 120 + flair * 0.4) {
            audio.sfxKweh(2);
            showToast('🐥 « Kou-Koué ! » Un trésor de Chocographe est tout proche !', 2200);
            return;
        }
    }

    if (Math.random() < 0.25 + flair * 0.003) {
        const g = 15 + Math.floor(Math.random() * 25);
        gameState.gils += g;
        saveGame();
        audio.sfxCoin();
        showToast(`🐥 « Koué ! » Vous déterrez ${g} Gils dans l'herbe !`, 1800);
    } else {
        audio.sfxKweh(1);
        showToast('🐥 « Koué... » Rien ici. Consultez vos Chocographes !', 1600);
    }
}

function renderWorldChocographs() {
    const el = document.getElementById('wm-chocographs');
    el.innerHTML = '';
    if (!gameState.ownedChocographs.length) {
        el.innerHTML = '<div class="parchment-box" style="font-size:0.84rem;">Aucun Chocographe en poche.</div>';
        return;
    }
    gameState.ownedChocographs.forEach(cid => {
        const cg = CHOCOGRAPHS.find(c => c.id === cid);
        if (!cg) return;
        const ok = gameState.solvedChocographs.includes(cid);
        el.innerHTML += `
            <div class="parchment-box" style="font-size:0.84rem; border-color:${ok ? '#2e8b57' : '#b88414'};">
                <div style="display:flex; justify-content:space-between; font-weight:bold;">
                    <span>${cg.name}</span>
                    <span>${ok ? '✅ Trouvé' : '🔍 Actif'}</span>
                </div>
                <div style="margin-top:4px;">${ok ? cg.rewardText : cg.hint}</div>
            </div>
        `;
    });
}

function tickWorldMap() {
    if (currentScreen !== 'worldmap') return;
    wmFrame++;

    let { dx, dy } = playerInput(0, 1);

    const spd = 2.7 + getEffectiveStats().speed * 0.02;
    let moving = false;

    if (dx || dy) {
        wmTarget = null;
        const l = Math.hypot(dx, dy);
        gameState.mapPos.x += (dx / l) * spd;
        gameState.mapPos.y += (dy / l) * spd;
        if (dx < 0) wmDir = -1;
        if (dx > 0) wmDir = 1;
        moving = true;
    } else if (wmTarget) {
        const tdx = wmTarget.x - gameState.mapPos.x;
        const tdy = wmTarget.y - gameState.mapPos.y;
        const d = Math.hypot(tdx, tdy);
        if (d > 4) {
            gameState.mapPos.x += (tdx / d) * spd;
            gameState.mapPos.y += (tdy / d) * spd;
            if (tdx < 0) wmDir = -1;
            if (tdx > 0) wmDir = 1;
            moving = true;
        } else {
            wmTarget = null;
        }
    }

    gameState.mapPos.x = Math.max(45, Math.min(595, gameState.mapPos.x));
    gameState.mapPos.y = Math.max(45, Math.min(355, gameState.mapPos.y));

    if (wmWasMoving && !moving) persist();
    wmWasMoving = moving;

    // Mer & Continent
    wmCtx.fillStyle = '#0c4a6e';
    wmCtx.fillRect(0, 0, 640, 400);
    wmCtx.fillStyle = '#0284c7';
    for (let i = 0; i < 18; i++) wmCtx.fillRect((i * 73 + wmFrame * 0.4) % 620, (i * 47) % 380, 18, 2);

    wmCtx.fillStyle = '#fde68a';
    wmCtx.beginPath(); wmCtx.roundRect(35, 35, 570, 330, 45); wmCtx.fill();
    wmCtx.fillStyle = '#2e7d32';
    wmCtx.beginPath(); wmCtx.roundRect(50, 48, 540, 300, 38); wmCtx.fill();

    // Biomes
    wmCtx.fillStyle = '#1b5e20';
    wmCtx.beginPath(); wmCtx.arc(320, 120, 65, 0, Math.PI * 2); wmCtx.fill();
    wmCtx.fillStyle = '#d97706';
    wmCtx.beginPath(); wmCtx.arc(135, 325, 52, 0, Math.PI * 2); wmCtx.fill();

    // Montagnes NW
    [[95, 95], [135, 80], [115, 115]].forEach(([px, py]) => {
        wmCtx.fillStyle = '#475569';
        wmCtx.beginPath(); wmCtx.moveTo(px - 22, py + 18); wmCtx.lineTo(px, py - 18); wmCtx.lineTo(px + 22, py + 18); wmCtx.fill();
        wmCtx.fillStyle = '#f8fafc';
        wmCtx.beginPath(); wmCtx.moveTo(px - 8, py - 4); wmCtx.lineTo(px, py - 18); wmCtx.lineTo(px + 8, py - 4); wmCtx.fill();
    });

    // Routes
    wmCtx.strokeStyle = '#e7e5e4';
    wmCtx.lineWidth = 5;
    wmCtx.setLineDash([7, 5]);
    wmCtx.beginPath();
    wmCtx.moveTo(185, 225); wmCtx.lineTo(320, 215); wmCtx.lineTo(320, 120);
    wmCtx.moveTo(320, 215); wmCtx.lineTo(475, 180); wmCtx.lineTo(480, 315);
    wmCtx.moveTo(320, 215); wmCtx.lineTo(325, 300); wmCtx.lineTo(130, 330);
    wmCtx.stroke();
    wmCtx.setLineDash([]);

    wmNearNode = null;
    WORLD_NODES.forEach(n => {
        const near = Math.hypot(gameState.mapPos.x - n.x, gameState.mapPos.y - n.y) <= 34;
        if (near) wmNearNode = n;

        wmCtx.fillStyle = near ? '#facc15' : '#1e293b';
        wmCtx.beginPath(); wmCtx.arc(n.x, n.y, 15, 0, Math.PI * 2); wmCtx.fill();
        wmCtx.fillStyle = n.color;
        wmCtx.beginPath(); wmCtx.arc(n.x, n.y, 11, 0, Math.PI * 2); wmCtx.fill();

        wmCtx.fillStyle = 'rgba(20, 16, 12, 0.88)';
        wmCtx.fillRect(n.x - 62, n.y + 17, 124, 15);
        wmCtx.fillStyle = near ? '#fde047' : '#fff8e7';
        wmCtx.font = 'bold 10px sans-serif';
        wmCtx.textAlign = 'center';
        wmCtx.fillText(n.name, n.x, n.y + 28);
    });

    document.getElementById('wm-loc-label').textContent = wmNearNode ? `${wmNearNode.name} [Entrée]` : 'Terres Sauvages [F : Picorer]';
    document.getElementById('btn-wm-enter').disabled = !wmNearNode;

    if (wmPeckFx && wmPeckFx.t > 0) {
        wmCtx.strokeStyle = '#fde047';
        wmCtx.lineWidth = 2;
        wmCtx.beginPath();
        wmCtx.arc(wmPeckFx.x, wmPeckFx.y, (25 - wmPeckFx.t) * 1.4, 0, Math.PI * 2);
        wmCtx.stroke();
        wmPeckFx.t--;
    }

    drawChocobo(wmCtx, gameState.mapPos.x, gameState.mapPos.y, { dir: wmDir, frame: moving ? wmFrame : 0, scale: 1.05, withCart: true });
}

