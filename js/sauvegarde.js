"use strict";

/* Persistent RPG profile (localStorage), JSON import / export, reset. */

const SAVE_KEY = 'arcade_chocobo_odyssey_save';
const OLD_SAVE_KEY = 'chocobo_odyssey_complete_v3'; // key of the single-file prototype

function defaultSave() {
    return {
        name: 'Boko',
        gils: 500,
        trophies: 0,
        partyStarsTotal: 0,
        plumage: 'yellow',
        unlockedPlumages: ['yellow'],
        cart: 'sulky',
        unlockedCarts: ['sulky'],
        talon: 'wood_talons',
        unlockedTalons: ['wood_talons'],
        talonUp: 0,
        collar: 'leather_collar',
        unlockedCollars: ['leather_collar'],
        collarUp: 0,
        mythrilShards: 2,
        escapeFeathers: 2,
        stats: { speed: 15, stamina: 15, flair: 15, agility: 15 },
        greens: { gysahl: 3, reagan: 2, mimett: 2, sylkis: 1 },
        relics: { gold_shard: 1, old_feather: 0, raw_crystal: 0, mog_statue: 0, ancient_tablet: 0, royal_crown: 0 },
        ownedChocographs: ['cg_beach'],
        solvedChocographs: [],
        mapPos: { x: 250, y: 225 },
        bossKills: 0,
        gpWins: 0,
        guardians: [],
        slalomWins: 0,
        partyWins: 0,
        storySeen: false,
        endSeen: false,
        trueEndSeen: false
    };
}

/* Names end up in innerHTML and attributes: keep them short and free of markup characters. */
function cleanName(value, fallback) {
    const text = String(value === undefined || value === null ? '' : value)
        .replace(/[<>&"`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
    return text || fallback;
}

/* Makes any stored or imported object safe to play with, without losing what it holds. */
function normalizeSave(p) {
    const d = defaultSave();
    const num = (v, fallback, min = 0, max = 1e9) => {
        const n = Number(v);
        return v !== null && v !== '' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
    };
    const has = (catalog, id) => Object.prototype.hasOwnProperty.call(catalog, id);
    const owned = (value, catalog, base, current) => {
        const out = Array.isArray(value) ? value.filter(id => has(catalog, id)) : [];
        if (typeof current === 'string' && has(catalog, current)) out.push(current);
        out.push(base);
        return [...new Set(out)];
    };
    const counts = (value, fallback) => {
        const out = {};
        Object.keys(fallback).forEach(k => { out[k] = num(value && value[k], fallback[k], 0, 99999); });
        return out;
    };
    const graphs = (value, fallback) => Array.isArray(value)
        ? [...new Set(value.filter(id => CHOCOGRAPHS.some(c => c.id === id)))]
        : fallback;

    const stats = {};
    Object.keys(d.stats).forEach(k => { stats[k] = num(p.stats && p.stats[k], d.stats[k], 1, 99); });
    const pos = p.mapPos || d.mapPos;
    const solved = graphs(p.solvedChocographs, []);

    return {
        ...d, ...p,
        name: cleanName(p.name, d.name),
        gils: num(p.gils, d.gils),
        trophies: num(p.trophies, 0),
        partyStarsTotal: num(p.partyStarsTotal, 0),
        plumage: has(PLUMAGES, p.plumage) ? p.plumage : d.plumage,
        unlockedPlumages: owned(p.unlockedPlumages, PLUMAGES, 'yellow', p.plumage),
        cart: has(CARTS, p.cart) ? p.cart : d.cart,
        unlockedCarts: owned(p.unlockedCarts, CARTS, 'sulky', p.cart),
        talon: has(TALONS, p.talon) ? p.talon : d.talon,
        unlockedTalons: owned(p.unlockedTalons, TALONS, 'wood_talons', p.talon),
        talonUp: num(p.talonUp, 0, 0, 999),
        collar: has(COLLARS, p.collar) ? p.collar : d.collar,
        unlockedCollars: owned(p.unlockedCollars, COLLARS, 'leather_collar', p.collar),
        collarUp: num(p.collarUp, 0, 0, 999),
        mythrilShards: num(p.mythrilShards, d.mythrilShards),
        escapeFeathers: num(p.escapeFeathers, d.escapeFeathers),
        stats,
        greens: counts(p.greens, d.greens),
        relics: counts(p.relics, d.relics),
        ownedChocographs: [...new Set([...graphs(p.ownedChocographs, d.ownedChocographs), ...solved])],
        solvedChocographs: solved,
        mapPos: { x: num(pos.x, d.mapPos.x, 45, 595), y: num(pos.y, d.mapPos.y, 45, 355) },
        bossKills: num(p.bossKills, 0),
        gpWins: num(p.gpWins, 0),
        storySeen: p.storySeen === true,
        endSeen: p.endSeen === true,
        guardians: Array.isArray(p.guardians) ? [...new Set(p.guardians.filter(id => has(GUARDIANS, id)))] : [],
        slalomWins: num(p.slalomWins, 0),
        partyWins: num(p.partyWins, 0),
        trueEndSeen: p.trueEndSeen === true
    };
}

function readProfile(key) {
    try {
        const p = JSON.parse(localStorage.getItem(key));
        return p && typeof p === 'object' && !Array.isArray(p) ? p : null;
    } catch (e) {
        return null;
    }
}

function loadSave() {
    let hasNew = false;
    try { hasNew = localStorage.getItem(SAVE_KEY) !== null; } catch (e) { /* private mode */ }
    const p = readProfile(hasNew ? SAVE_KEY : OLD_SAVE_KEY);
    if (!p) return defaultSave();
    const save = normalizeSave(p);
    // The old key is read once and left untouched.
    if (!hasNew) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
    return save;
}

let gameState = loadSave();

function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(gameState)); } catch (e) { /* private mode */ }
}

function saveGame() {
    persist();
    updateTopHUD();
}

function getEffectiveStats() {
    const c = CARTS[gameState.cart] || CARTS.sulky;
    return {
        speed:   Math.min(99, Math.round(gameState.stats.speed * c.mods.speed)),
        stamina: Math.min(99, Math.round(gameState.stats.stamina * c.mods.stamina)),
        flair:   Math.min(99, Math.round(gameState.stats.flair * c.mods.flair)),
        agility: Math.min(99, Math.round(gameState.stats.agility * c.mods.agility))
    };
}

/* ---------- JSON export / import, reset ---------- */

function exportSave() {
    const box = document.getElementById('save-json-box');
    box.value = JSON.stringify(gameState, null, 2);
    box.select();
    const done = () => showToast('Sauvegarde copiée. Elle est aussi dans la zone ci-dessous.', 3200);
    const manual = () => showToast('Code JSON prêt dans la zone ci-dessous.');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(done, manual);
    else manual();
}

/* Everything in progress is built on the old profile: stop it before replacing the profile. */
function stopEverything() {
    digState.running = false;
    raceState.running = false;
    dngState.active = false;
    dngState.gameOver = true;
    abortParty();
}

function importSave() {
    let parsed = null;
    try { parsed = JSON.parse(document.getElementById('save-json-box').value); } catch (e) { parsed = null; }
    const known = ['name', 'gils', 'stats', 'unlockedPlumages', 'greens', 'relics'];
    if (!parsed || typeof parsed !== 'object' || !known.some(k => k in parsed)) {
        showToast('Erreur : JSON invalide.');
        return;
    }
    Salle.confirm('Remplacer le profil actuel par cette sauvegarde ?', { ok: 'Remplacer' }).then(yes => {
        if (!yes) return;
        stopEverything();
        gameState = normalizeSave(parsed);
        saveGame();
        showToast('Sauvegarde importée avec succès !');
        switchScreen('worldmap', null, true);
    });
}

function resetSave() {
    Salle.confirm('Effacer le profil ?\nNom, Gils, plumages, chariots, équipement et reliques seront perdus.', { ok: 'Tout effacer' }).then(yes => {
        if (!yes) return;
        stopEverything();
        gameState = defaultSave();
        gameState.storySeen = true;
        saveGame();
        document.getElementById('save-json-box').value = JSON.stringify(gameState, null, 2);
        showToast('Profil réinitialisé !');
        switchScreen('worldmap', null, true);
    });
}
