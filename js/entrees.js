"use strict";

/*
 * Inputs: keyboard (physical codes, so AZERTY ZQSD = KeyW KeyA KeyS KeyD), up to four gamepads, touch
 * (js/tactile.js sends keydown / keyup with its own codes) and gamepad navigation of the page.
 */

const keys = {};

/* One keyboard zone per local player. */
const PLAYER_KEYS = [
    { up: ['KeyW', 'KeyZ'], down: ['KeyS'], left: ['KeyA', 'KeyQ'], right: ['KeyD'], act: ['Space', 'ShiftLeft', 'TactA'] },
    { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], act: ['Enter', 'NumpadEnter'] },
    { up: ['KeyI'], down: ['KeyK'], left: ['KeyJ'], right: ['KeyL'], act: ['KeyU'] },
    { up: ['Numpad8'], down: ['Numpad5', 'Numpad2'], left: ['Numpad4'], right: ['Numpad6'], act: ['Numpad0'] }
];
const PLAYER_HINTS = ['ZQSD + Espace', 'Flèches + Entrée', 'IJKL + U', 'Pavé 8456 + 0'];

/* A player alone also uses the arrows and Enter. */
function keyZones(slot, humans) {
    if (humans <= 1 && slot === 0) return [PLAYER_KEYS[0], PLAYER_KEYS[1]];
    return PLAYER_KEYS[slot] ? [PLAYER_KEYS[slot]] : [];
}
const anyDown = (codes) => codes.some(c => keys[c]);

/* ---------- Gamepads ---------- */
const PAD_BUTTONS = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, up: 12, down: 13, left: 14, right: 15 };
let padList = [];
const padMemory = {};
let padSwallow = false;
let padNavOnMap = false;

function readPads() {
    const raw = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    const now = performance.now();
    padList = raw.filter(p => p && p.connected).map(p => {
        const held = {};
        Object.keys(PAD_BUTTONS).forEach(k => { const b = p.buttons[PAD_BUTTONS[k]]; held[k] = Boolean(b && b.pressed); });
        const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        if (ax < -0.45) held.left = true;
        if (ax > 0.45) held.right = true;
        if (ay < -0.45) held.up = true;
        if (ay > 0.45) held.down = true;
        const memory = padMemory[p.index] || (padMemory[p.index] = { held: {}, next: {} });
        const pressed = {}, step = {};
        Object.keys(held).forEach(k => { pressed[k] = held[k] && !memory.held[k]; });
        ['up', 'down', 'left', 'right'].forEach(k => {
            step[k] = pressed[k];
            if (pressed[k]) memory.next[k] = now + 320;
            else if (held[k] && now >= memory.next[k]) { step[k] = true; memory.next[k] = now + 190; }
        });
        memory.held = held;
        return {
            index: p.index, held, pressed, step,
            dx: (held.right ? 1 : 0) - (held.left ? 1 : 0),
            dy: (held.down ? 1 : 0) - (held.up ? 1 : 0),
            busy: Object.values(held).some(Boolean) || p.buttons.some(b => b.pressed)
        };
    });
}

/* Alone: any pad. Several players: the pad of the same rank. */
function padsOf(slot, humans) {
    if (humans <= 1) return padList;
    return padList[slot] ? [padList[slot]] : [];
}

function playerInput(slot, humans) {
    let dx = 0, dy = 0, act = false;
    keyZones(slot, humans).forEach(z => {
        if (anyDown(z.up)) dy -= 1;
        if (anyDown(z.down)) dy += 1;
        if (anyDown(z.left)) dx -= 1;
        if (anyDown(z.right)) dx += 1;
        if (anyDown(z.act)) act = true;
    });
    if (!(currentScreen === 'worldmap' && padNavOnMap)) {
        padsOf(slot, humans).forEach(p => {
            dx += p.dx;
            dy += p.dy;
            if (p.held.a || p.held.x || p.held.rt) act = true;
        });
    }
    return { dx: Math.sign(dx), dy: Math.sign(dy), act };
}

function clearKeys() { Object.keys(keys).forEach(k => { keys[k] = false; }); }

/* ---------- What is on screen ---------- */
function visible(el) { return Boolean(el) && el.getClientRects().length > 0; }

function openOverlay() {
    const story = document.getElementById('story');
    if (visible(story)) return story;
    return ['party-modal', 'dig-overlay', 'race-overlay', 'dng-overlay']
        .map(id => document.getElementById(id)).find(visible) || null;
}

/* Which kind of control the page expects right now. */
function inputContext() {
    const overlay = openOverlay();
    if (overlay) return { kind: 'modal', scope: overlay };
    if (currentScreen === 'dig' && digState.running) return { kind: 'dig' };
    if (currentScreen === 'race' && raceState.running) return { kind: 'race' };
    if (currentScreen === 'dungeon' && dngState.active && !dngState.gameOver) return { kind: 'dungeon' };
    if (currentScreen === 'worldmap') return { kind: 'map' };
    return { kind: 'menu' };
}

/* ---------- Keyboard ---------- */
const BLOCKED = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const ARROW_CODES = ['KeyW', 'KeyZ', 'KeyS', 'KeyA', 'KeyQ', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const DUNGEON_DIRS = { KeyW: [0, -1], KeyZ: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyQ: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

function onKeyDown(e) {
    const tag = (e.target && e.target.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) {
        if (e.code === 'Enter' && e.target.id === 'input-name') renameChocobo();
        return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // A held key must not click the button of the next window.
    if (e.repeat && tag === 'BUTTON' && (e.code === 'Enter' || e.code === 'Space')) e.preventDefault();
    const otherDirectionHeld = ARROW_CODES.some(c => c !== e.code && keys[c]);
    keys[e.code] = true;
    const context = inputContext();
    if (context.kind === 'modal') return; // Enter and Space press the focused button

    if (context.kind === 'map') {
        if (BLOCKED.includes(e.code)) e.preventDefault();
        if (e.code === 'Enter' || e.code === 'NumpadEnter') {
            if (tag === 'BUTTON') return; // a button reached with Tab keeps its own Enter
            e.preventDefault();
            if (!e.repeat) enterWorldNode();
        } else if (e.code === 'TactA') enterWorldNode();
        else if ((e.code === 'KeyF' || e.code === 'TactB') && !e.repeat) digWorldMap();
    } else if (context.kind === 'dig') {
        const humans = digState.players.filter(p => p.isHuman);
        humans.forEach(p => {
            if (keyZones(p.slot, humans.length).some(z => z.act.includes(e.code))) {
                e.preventDefault();
                digAction(digState.players.indexOf(p));
            }
        });
        if (BLOCKED.includes(e.code)) e.preventDefault();
    } else if (context.kind === 'race') {
        if (BLOCKED.includes(e.code) || e.code === 'Enter') e.preventDefault();
    } else if (context.kind === 'dungeon') {
        const dir = DUNGEON_DIRS[e.code];
        if (BLOCKED.includes(e.code)) e.preventDefault();
        if (dir) {
            // The touch cross reports diagonals as two keys: one press is one turn.
            if (!e.isTrusted && otherDirectionHeld) return;
            dngMove(dir[0], dir[1]);
        } else if (e.code === 'Space' || e.code === 'TactA') { e.preventDefault(); dngWait(); }
        else if (e.code === 'Digit1' || e.code === 'Numpad1' || e.code === 'TactB') dngUseSkill();
        else if (e.code === 'Digit2' || e.code === 'Numpad2' || e.code === 'TactC') dngObserve();
        else if (e.code === 'Digit3' || e.code === 'Numpad3' || e.code === 'TactD') dngHealGreen();
        else if ((e.code === 'Digit4' || e.code === 'Numpad4') && !e.repeat) dngEscapeFeather();
    }
}

window.addEventListener('keydown', (e) => { if (e.isTrusted) document.body.classList.remove('pad'); onKeyDown(e); });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('blur', clearKeys);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearKeys(); });
window.addEventListener('pointerdown', () => { document.body.classList.remove('pad'); padNavOnMap = false; }, true);
/* After a mouse click the button must not keep the focus: Space and Enter belong to the game. */
document.addEventListener('click', (e) => {
    const button = e.target.closest && e.target.closest('button');
    if (button && e.detail > 0 && !document.body.classList.contains('pad')) button.blur();
});

/* ---------- Gamepad navigation of the page ---------- */
const SCREEN_ORDER = ['worldmap', 'stable', 'market', 'dig', 'race', 'dungeon', 'party', 'options'];
const NAME_CHOICES = ['Boko', 'Choco', 'Aurelio', 'Stella', 'Pio', 'Regina', 'Kweh', 'Luigus'];
let lastFocusSpot = null;

function focusables(roots) {
    const list = [];
    roots.forEach(root => {
        if (!root) return;
        root.querySelectorAll('button, select, input').forEach(el => {
            if (!el.disabled && !el.readOnly && el.type !== 'file' && visible(el)) list.push(el);
        });
    });
    return list;
}

function centre(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 + window.scrollY };
}

function setFocus(el) {
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    lastFocusSpot = centre(el);
}

function primaryOf(list) {
    const body = list.filter(el => !el.closest('header'));
    return body.find(el => el.dataset.primary !== undefined)
        || body.find(el => el.classList.contains('btn-active'))
        || body[0] || list[0];
}

function nearestTo(list, spot) {
    return list.slice().sort((a, b) => {
        const p = centre(a), q = centre(b);
        return Math.hypot(p.x - spot.x, p.y - spot.y) - Math.hypot(q.x - spot.x, q.y - spot.y);
    })[0];
}

function moveFocus(list, from, direction) {
    const o = centre(from);
    let best = null, score = Infinity;
    list.forEach(el => {
        if (el === from) return;
        const c = centre(el);
        const dx = c.x - o.x, dy = c.y - o.y;
        const along = direction === 'left' ? -dx : direction === 'right' ? dx : direction === 'up' ? -dy : dy;
        const across = direction === 'left' || direction === 'right' ? Math.abs(dy) : Math.abs(dx);
        if (along <= 6) return;
        const value = along + across * 2.4;
        if (value < score) { score = value; best = el; }
    });
    if (best) setFocus(best);
}

/* A list moves to its next value with A (left and right are for going from one control to the next). */
function nextOption(el) {
    el.selectedIndex = (el.selectedIndex + 1) % el.options.length;
    el.dispatchEvent(new Event('change', { bubbles: true }));
}

/* Left and right on a slider change its value. */
function shiftValue(el, step) {
    if (el.type !== 'range') return false;
    el.value = Number(el.value) + step * 10;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
}

function activate(el) {
    lastFocusSpot = centre(el);
    if (el.tagName === 'SELECT') nextOption(el);
    else if (el.tagName === 'INPUT' && el.type === 'text') {
        el.value = NAME_CHOICES[(NAME_CHOICES.indexOf(el.value) + 1) % NAME_CHOICES.length];
        el.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (el.tagName === 'BUTTON') el.click();
}

function mergePads(list) {
    const out = { pressed: {}, step: {} };
    list.forEach(p => {
        Object.keys(p.pressed).forEach(k => { out.pressed[k] = out.pressed[k] || p.pressed[k]; });
        Object.keys(p.step).forEach(k => { out.step[k] = out.step[k] || p.step[k]; });
    });
    return out;
}

function switchTab(step) {
    const at = SCREEN_ORDER.indexOf(currentScreen);
    padNavOnMap = false;
    lastFocusSpot = null;
    if (document.activeElement) document.activeElement.blur();
    switchScreen(SCREEN_ORDER[(at + step + SCREEN_ORDER.length) % SCREEN_ORDER.length]);
}

function navigate(pad, roots) {
    const list = focusables(roots);
    if (!list.length) return;
    let current = list.includes(document.activeElement) ? document.activeElement : null;
    if (!current) {
        // The page was redrawn or a window opened: put the ring back where it was, or on the main button.
        const inside = lastFocusSpot && roots.some(r => r && !r.classList.contains('canvas-overlay') && r.id !== 'story');
        setFocus(inside ? nearestTo(list, lastFocusSpot) : primaryOf(list));
        current = document.activeElement;
        if (pad.pressed.a || pad.step.up || pad.step.down || pad.step.left || pad.step.right) return;
    }
    if (pad.step.left) { if (!shiftValue(current, -1)) moveFocus(list, current, 'left'); }
    else if (pad.step.right) { if (!shiftValue(current, 1)) moveFocus(list, current, 'right'); }
    else if (pad.step.up) moveFocus(list, current, 'up');
    else if (pad.step.down) moveFocus(list, current, 'down');
    else if (pad.pressed.a) activate(current);
}

/* On the party board only the pad of the player who has the turn acts, when he has one. */
function turnPads() {
    if (currentScreen !== 'party' || !partyState.active) return padList;
    const p = partyState.players[partyState.curPlayerIdx];
    if (p && p.isHuman && padList[p.humanSlot - 1]) return [padList[p.humanSlot - 1]];
    return padList;
}

/* Called once per drawn frame. */
function padFrame() {
    readPads();
    if (padList.some(p => p.busy)) document.body.classList.add('pad');
    if ((window.Salle && Salle.isOpen()) || (window.SalleIntro && SalleIntro.active())) { padSwallow = true; return; }
    if (padSwallow) {
        if (padList.some(p => p.busy)) return;
        padSwallow = false;
    }
    if (!padList.length || !document.body.classList.contains('pad')) return;
    const context = inputContext();
    const all = mergePads(padList);
    const header = document.querySelector('header');
    const screen = document.getElementById('screen-' + currentScreen);

    if (context.kind === 'race') return; // held inputs are read by the race itself
    if (context.kind === 'dig') {
        const humans = digState.players.filter(p => p.isHuman);
        humans.forEach(p => {
            if (padsOf(p.slot, humans.length).some(q => q.pressed.a || q.pressed.x || q.pressed.rt)) digAction(digState.players.indexOf(p));
        });
        return;
    }
    if (document.activeElement && (context.kind === 'dungeon' || (context.kind === 'map' && !padNavOnMap))) document.activeElement.blur();

    if (context.kind === 'modal') {
        const modal = context.scope;
        navigate(mergePads(turnPads()), [modal]);
        if (modal.id !== 'story' && modal.id !== 'party-modal' && (all.pressed.lb || all.pressed.rb)) switchTab(all.pressed.rb ? 1 : -1);
        return;
    }
    if (all.pressed.lb) { switchTab(-1); return; }
    if (all.pressed.rb) { switchTab(1); return; }

    if (context.kind === 'map') {
        if (padNavOnMap) {
            if (all.pressed.b || all.pressed.y) { padNavOnMap = false; lastFocusSpot = null; }
            else navigate(all, [header, screen]);
        } else if (all.pressed.a) enterWorldNode();
        else if (all.pressed.x) digWorldMap();
        else if (all.pressed.y) padNavOnMap = true;
    } else if (context.kind === 'dungeon') {
        const two = dngState.heroes.length > 1;
        const mine = two && padList[dngState.turnIdx] ? [padList[dngState.turnIdx]] : padList;
        const p = mergePads(mine);
        if (p.step.up) dngMove(0, -1);
        else if (p.step.down) dngMove(0, 1);
        else if (p.step.left) dngMove(-1, 0);
        else if (p.step.right) dngMove(1, 0);
        else if (p.pressed.a) dngWait();
        else if (p.pressed.x) dngUseSkill();
        else if (p.pressed.y) dngObserve();
        else if (p.pressed.b) dngHealGreen();
        else if (p.pressed.back) dngEscapeFeather();
    } else {
        if (all.pressed.b && !(currentScreen === 'party' && partyState.active)) { lastFocusSpot = null; switchScreen('worldmap'); return; }
        navigate(mergePads(turnPads()), [header, screen]);
    }
}
