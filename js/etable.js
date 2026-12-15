"use strict";

/**
 * ============================================================================
 * 7. MODULE ÉTABLE, ATELIER & FORGE
 * ============================================================================
 */
let stableFrame = 0;

function setStableTab(tab) {
    document.getElementById('stab-btn-carts').classList.toggle('btn-active', tab === 'carts');
    document.getElementById('stab-btn-forge').classList.toggle('btn-active', tab === 'forge');
    document.getElementById('stable-tab-carts').classList.toggle('hidden', tab !== 'carts');
    document.getElementById('stable-tab-forge').classList.toggle('hidden', tab !== 'forge');
}

function renameChocobo() {
    const input = document.getElementById('input-name');
    const v = cleanName(input.value, '');
    if (v) {
        input.value = v;
        gameState.name = v;
        saveGame();
        showToast(`Votre Chocobo se nomme désormais ${v} !`);
    }
}

function renderStableUI() {
    document.getElementById('input-name').value = gameState.name;
    const eff = getEffectiveStats();
    const curPl = PLUMAGES[gameState.plumage] || PLUMAGES.yellow;
    document.getElementById('stable-skill-info').innerHTML = `✨ <strong>Art Spécial (${curPl.skill} - ${curPl.cost} PM) :</strong> ${curPl.skillDesc}`;

    // Plumages
    const pEl = document.getElementById('stable-plumages');
    pEl.innerHTML = '';
    Object.values(PLUMAGES).forEach(pl => {
        const ok = gameState.unlockedPlumages.includes(pl.id);
        const btn = document.createElement('button');
        btn.className = `btn ${gameState.plumage === pl.id ? 'btn-active' : ''}`;
        btn.style.padding = '4px 8px';
        btn.style.fontSize = '0.82rem';
        btn.disabled = !ok;
        btn.innerHTML = `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${pl.main};border:1px solid #000;"></span> ${pl.name} ${ok ? '' : '🔒'}`;
        btn.onclick = () => { gameState.plumage = pl.id; saveGame(); renderStableUI(); audio.sfxKweh(1); };
        pEl.appendChild(btn);
    });

    // Barres stats
    const sEl = document.getElementById('stable-stats');
    const defs = [
        { k: 'speed',   l: '⚡ Vitesse',   c: '#f59e0b' },
        { k: 'stamina', l: '💚 Endurance', c: '#10b981' },
        { k: 'flair',   l: '🔍 Flair',     c: '#a855f7' },
        { k: 'agility', l: '🌪️ Agilité',   c: '#06b6d4' }
    ];
    sEl.innerHTML = defs.map(d => {
        const base = gameState.stats[d.k];
        const tot = eff[d.k];
        const diff = tot - base;
        return `
            <div>
                <div style="display:flex; justify-content:space-between; font-size:0.9rem; margin-bottom:3px;">
                    <span>${d.l}</span>
                    <span>Base <strong>${base}</strong> → Total <strong class="gold-text">${tot}</strong> ${diff !== 0 ? `(${diff > 0 ? '+' : ''}${diff})` : ''}</span>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${tot}%; background:${d.c};"></div></div>
            </div>
        `;
    }).join('');

    // Légumes
    const gEl = document.getElementById('stable-greens');
    gEl.innerHTML = '';
    Object.values(GREENS).forEach(gr => {
        const q = gameState.greens[gr.id] || 0;
        const b = document.createElement('button');
        b.className = 'btn';
        b.style.flexDirection = 'column';
        b.style.alignItems = 'flex-start';
        b.disabled = q <= 0;
        b.innerHTML = `<div style="display:flex;justify-content:space-between;width:100%;"><span>🌿 ${gr.name}</span><span>x${q}</span></div><small style="font-weight:normal;color:#e2d1b3;">${gr.desc}</small>`;
        b.onclick = () => {
            gameState.greens[gr.id]--;
            Object.keys(gr.stats).forEach(k => gameState.stats[k] = Math.min(99, gameState.stats[k] + gr.stats[k]));
            saveGame(); renderStableUI(); audio.sfxKweh(2);
            showToast(`Miam ! ${gameState.name} gagne ${gr.desc} !`, 1600);
        };
        gEl.appendChild(b);
    });

    // Chariots
    const cEl = document.getElementById('stable-tab-carts');
    cEl.innerHTML = '';
    Object.values(CARTS).forEach(ct => {
        const ok = gameState.unlockedCarts.includes(ct.id);
        const eq = gameState.cart === ct.id;
        cEl.innerHTML += `
            <div class="parchment-box" style="border-color:${eq ? '#2e8b57' : '#b88414'};">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <strong>🛞 ${ct.name}</strong>
                    ${eq ? '<span style="background:#2e8b57;color:#fff;padding:2px 8px;border-radius:4px;font-size:0.8rem;">ATTELÉ</span>'
                         : (ok ? `<button onclick="equipCart('${ct.id}')" class="btn" style="padding:3px 8px;font-size:0.82rem;">Atteler</button>`
                               : '<span style="font-size:0.8rem;color:#78350f;">🔒 Négoce</span>')}
                </div>
                <div style="font-size:0.84rem; margin-top:4px;">${ct.desc}</div>
            </div>
        `;
    });

    // Forge
    document.getElementById('stable-shards').textContent = gameState.mythrilShards || 0;
    const fEl = document.getElementById('stable-forge-list');
    const curT = TALONS[gameState.talon] || TALONS.wood_talons;
    const curC = COLLARS[gameState.collar] || COLLARS.leather_collar;
    const costT = 1 + (gameState.talonUp || 0);
    const costC = 1 + (gameState.collarUp || 0);

    fEl.innerHTML = `
        <div class="parchment-box">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong>⚔️ ${curT.name} +${gameState.talonUp || 0}</strong>
                <button onclick="forgeGear('talon')" ${(gameState.mythrilShards || 0) < costT ? 'disabled' : ''} class="btn btn-blue" style="padding:3px 8px;font-size:0.82rem;">Forger +1 (${costT} 🔩)</button>
            </div>
            <div style="font-size:0.84rem;">ATQ +${curT.atk + (gameState.talonUp || 0) * 3} | Crit +${curT.crit + (gameState.talonUp || 0)}%</div>
            <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:6px;">
                ${Object.values(TALONS).map(t => {
                    const has = (gameState.unlockedTalons || ['wood_talons']).includes(t.id);
                    const eq = gameState.talon === t.id;
                    return `<button onclick="equipGear('talon','${t.id}')" ${!has || eq ? 'disabled' : ''} class="btn ${eq ? 'btn-active' : ''}" style="padding:2px 6px;font-size:0.78rem;">${t.name.replace('Serres ','')} ${has?'':'🔒'}</button>`;
                }).join('')}
            </div>
        </div>
        <div class="parchment-box">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong>🛡️ ${curC.name} +${gameState.collarUp || 0}</strong>
                <button onclick="forgeGear('collar')" ${(gameState.mythrilShards || 0) < costC ? 'disabled' : ''} class="btn btn-blue" style="padding:3px 8px;font-size:0.82rem;">Forger +1 (${costC} 🔩)</button>
            </div>
            <div style="font-size:0.84rem;">DÉF +${curC.def + (gameState.collarUp || 0) * 2} | PV Max +${curC.hp + (gameState.collarUp || 0) * 10}</div>
            <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:6px;">
                ${Object.values(COLLARS).map(c => {
                    const has = (gameState.unlockedCollars || ['leather_collar']).includes(c.id);
                    const eq = gameState.collar === c.id;
                    return `<button onclick="equipGear('collar','${c.id}')" ${!has || eq ? 'disabled' : ''} class="btn ${eq ? 'btn-active' : ''}" style="padding:2px 6px;font-size:0.78rem;">${c.name.split(' ')[0]} ${has?'':'🔒'}</button>`;
                }).join('')}
            </div>
        </div>
    `;
}

function equipCart(id) { gameState.cart = id; saveGame(); renderStableUI(); audio.sfxCoin(); }
function equipGear(slot, id) {
    if (slot === 'talon') gameState.talon = id; else gameState.collar = id;
    saveGame(); renderStableUI(); audio.sfxCoin();
}
function forgeGear(slot) {
    const cost = 1 + (slot === 'talon' ? (gameState.talonUp || 0) : (gameState.collarUp || 0));
    if ((gameState.mythrilShards || 0) < cost) return;
    gameState.mythrilShards -= cost;
    if (slot === 'talon') gameState.talonUp = (gameState.talonUp || 0) + 1;
    else gameState.collarUp = (gameState.collarUp || 0) + 1;
    saveGame(); renderStableUI(); audio.sfxFanfare();
    showToast('Équipement amélioré à la forge !');
}

function tickStableCanvas() {
    if (currentScreen !== 'stable') return;
    stableFrame++;
    const cv = document.getElementById('canvas-stable');
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 180, 160);
    ctx.fillStyle = '#1e3a8a'; ctx.fillRect(0, 0, 180, 115);
    ctx.fillStyle = '#15803d'; ctx.fillRect(0, 115, 180, 45);
    drawChocobo(ctx, 108, 105, { dir: 1, frame: stableFrame, scale: 2.15, withCart: true });
}

