"use strict";

/**
 * ============================================================================
 * 8. MODULE COMPTOIR DE NÉGOCE
 * ============================================================================
 */
let mktTab = 'greens';
function setMarketTab(t) {
    mktTab = t;
    ['greens', 'carts', 'gear', 'chocographs', 'plumages'].forEach(k => {
        document.getElementById(`mkt-tab-${k}`).classList.toggle('btn-active', k === t);
    });
    renderMarketUI();
}

function renderMarketUI() {
    const sellEl = document.getElementById('market-sell-list');
    sellEl.innerHTML = Object.values(RELICS).map(r => {
        const q = gameState.relics[r.id] || 0;
        return `
            <div class="parchment-box" style="display:flex; justify-content:space-between; align-items:center;">
                <div><strong>${r.icon} ${r.name}</strong> <span style="font-size:0.84rem;">(Stock : ${q})</span></div>
                <button onclick="sellRelic('${r.id}')" ${q <= 0 ? 'disabled' : ''} class="btn btn-green" style="padding:4px 10px;">+${r.sell} G</button>
            </div>
        `;
    }).join('');

    const buyEl = document.getElementById('market-buy-list');
    buyEl.innerHTML = '';

    if (mktTab === 'greens') {
        buyEl.innerHTML += `
            <div class="parchment-box" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div><strong>🪽 Plume de Téléportation</strong> (Stock: ${gameState.escapeFeathers || 0})<div style="font-size:0.82rem;">Quitte le Donjon Mystère avec tout le butin.</div></div>
                <button onclick="buyItem('feather','esc',140)" ${gameState.gils < 140 ? 'disabled' : ''} class="btn">140 G</button>
            </div>
        `;
        Object.values(GREENS).forEach(gr => {
            buyEl.innerHTML += `
                <div class="parchment-box" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <div><strong>🌿 ${gr.name}</strong> (Stock: ${gameState.greens[gr.id] || 0})<div style="font-size:0.82rem;">${gr.desc}</div></div>
                    <button onclick="buyItem('green','${gr.id}',${gr.price})" ${gameState.gils < gr.price ? 'disabled' : ''} class="btn">${gr.price} G</button>
                </div>
            `;
        });
    } else if (mktTab === 'carts') {
        Object.values(CARTS).filter(c => c.price > 0).forEach(ct => {
            const has = gameState.unlockedCarts.includes(ct.id);
            buyEl.innerHTML += `
                <div class="parchment-box" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <div><strong>🛞 ${ct.name}</strong><div style="font-size:0.82rem;">${ct.desc}</div></div>
                    ${has ? '<strong style="color:#2e8b57;">ACQUIS</strong>' : `<button onclick="buyItem('cart','${ct.id}',${ct.price})" ${gameState.gils < ct.price ? 'disabled' : ''} class="btn">${ct.price} G</button>`}
                </div>
            `;
        });
    } else if (mktTab === 'gear') {
        [...Object.values(TALONS).filter(x => x.price > 0).map(x => ({ ...x, slot: 'talon', ico: '⚔️' })),
         ...Object.values(COLLARS).filter(x => x.price > 0).map(x => ({ ...x, slot: 'collar', ico: '🛡️' }))].forEach(it => {
            const list = it.slot === 'talon' ? (gameState.unlockedTalons || []) : (gameState.unlockedCollars || []);
            const has = list.includes(it.id);
            buyEl.innerHTML += `
                <div class="parchment-box" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <div><strong>${it.ico} ${it.name}</strong><div style="font-size:0.82rem;">${it.desc}</div></div>
                    ${has ? '<strong style="color:#2e8b57;">ACQUIS</strong>' : `<button onclick="buyItem('${it.slot}','${it.id}',${it.price})" ${gameState.gils < it.price ? 'disabled' : ''} class="btn">${it.price} G</button>`}
                </div>
            `;
        });
    } else if (mktTab === 'chocographs') {
        CHOCOGRAPHS.forEach(cg => {
            const has = gameState.ownedChocographs.includes(cg.id);
            buyEl.innerHTML += `
                <div class="parchment-box" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <div><strong>📜 ${cg.name}</strong><div style="font-size:0.82rem;">${cg.hint}</div></div>
                    ${has ? '<strong style="color:#2e8b57;">POSSÉDÉ</strong>' : `<button onclick="buyItem('cg','${cg.id}',${cg.price})" ${gameState.gils < cg.price ? 'disabled' : ''} class="btn">${cg.price} G</button>`}
                </div>
            `;
        });
    } else if (mktTab === 'plumages') {
        Object.values(PLUMAGES).filter(p => p.price > 0).forEach(pl => {
            const has = gameState.unlockedPlumages.includes(pl.id);
            buyEl.innerHTML += `
                <div class="parchment-box" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <div><strong>🪶 Plumage ${pl.name}</strong><div style="font-size:0.82rem;">${pl.desc} (${pl.skill})</div></div>
                    ${has ? '<strong style="color:#2e8b57;">DÉBLOQUÉ</strong>' : `<button onclick="buyItem('plumage','${pl.id}',${pl.price})" ${gameState.gils < pl.price ? 'disabled' : ''} class="btn">${pl.price} G</button>`}
                </div>
            `;
        });
    }
}

function sellRelic(id) {
    if ((gameState.relics[id] || 0) <= 0) return;
    gameState.relics[id]--;
    gameState.gils += RELICS[id].sell;
    saveGame(); renderMarketUI(); audio.sfxCoin();
}

function sellAllRelics() {
    let sum = 0;
    Object.values(RELICS).forEach(r => {
        const q = gameState.relics[r.id] || 0;
        if (q > 0) { sum += q * r.sell; gameState.relics[r.id] = 0; }
    });
    if (sum > 0) {
        gameState.gils += sum; saveGame(); renderMarketUI(); audio.sfxFanfare();
        showToast(`Reliques vendues pour +${sum} Gils !`);
    }
}

function buyItem(type, id, price) {
    if (gameState.gils < price) return;
    gameState.gils -= price;
    if (type === 'green') gameState.greens[id] = (gameState.greens[id] || 0) + 1;
    else if (type === 'feather') gameState.escapeFeathers = (gameState.escapeFeathers || 0) + 1;
    else if (type === 'cart') { gameState.unlockedCarts.push(id); gameState.cart = id; }
    else if (type === 'talon') { gameState.unlockedTalons = gameState.unlockedTalons || ['wood_talons']; gameState.unlockedTalons.push(id); gameState.talon = id; }
    else if (type === 'collar') { gameState.unlockedCollars = gameState.unlockedCollars || ['leather_collar']; gameState.unlockedCollars.push(id); gameState.collar = id; }
    else if (type === 'cg') gameState.ownedChocographs.push(id);
    else if (type === 'plumage') { gameState.unlockedPlumages.push(id); gameState.plumage = id; }
    saveGame(); renderMarketUI(); audio.sfxCoin();
    showToast('Achat effectué !');
}

