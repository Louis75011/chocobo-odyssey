"use strict";

/* Screens, header, notifications and the main loop (simulation at a fixed 60 steps a second). */

const SCREENS = ['worldmap', 'stable', 'market', 'dig', 'race', 'dungeon', 'party', 'options'];
let currentScreen = 'worldmap';
let toastTimer = null;

function currentDiff() { return DIFF[window.Salle ? Salle.difficulty() : 'normal'] || DIFF.normal; }
/* The level chosen for a computer player on the party board wins over the general one. */
function aiProfile(level) { return ({ ai_easy: DIFF.facile, ai_med: DIFF.normal, ai_hard: DIFF.difficile })[level] || currentDiff(); }

function showToast(msg, duration = 2600) {
    const el = document.getElementById('toast-banner');
    el.textContent = msg;
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
}

function updateTopHUD() {
    document.getElementById('hud-name').textContent = gameState.name.toUpperCase();
    document.getElementById('hud-gils').textContent = gameState.gils;
    document.getElementById('hud-trophies').textContent = gameState.trophies;
    document.getElementById('hud-pstars').textContent = gameState.partyStarsTotal || 0;
    document.getElementById('hud-cart').textContent = (CARTS[gameState.cart] || CARTS.sulky).name;
    document.getElementById('hud-plumage').textContent = (PLUMAGES[gameState.plumage] || PLUMAGES.yellow).name;

    const av = document.getElementById('hud-avatar');
    const actx = av.getContext('2d');
    actx.clearRect(0, 0, 44, 44);
    drawChocobo(actx, 19, 31, { withCart: false, scale: 1.35 });
}

/* Brings the play field into the window when a game starts, and again if the layout changes. */
let fieldId = null;
let fieldLayout = '';

function scrollToField() {
    const field = fieldId && document.getElementById(fieldId);
    if (field && field.offsetParent) field.parentElement.scrollIntoView({ block: 'nearest' });
}

function showField(id) {
    fieldId = id;
    requestAnimationFrame(scrollToField);
}

function runningGame() { return digState.running ? 'dig' : raceState.running ? 'race' : null; }

function switchScreen(screen, sub = null, force = false) {
    if (!force) {
        // Leaving a game in progress asks first.
        if (partyState.inMiniGame) {
            if (screen === currentScreen) return;
            Salle.confirm('Un mini-jeu du Plateau est en cours.\nAbandonner la partie de plateau ?', { ok: 'Abandonner' }).then(yes => {
                if (yes) { abortParty(); switchScreen(screen, sub, true); }
            });
            return;
        }
        if (runningGame() === currentScreen) {
            if (screen === currentScreen && (!sub || sub === raceState.type)) return;
            Salle.confirm('Abandonner la partie en cours ?', { ok: 'Abandonner' }).then(yes => {
                if (yes) { digState.running = false; raceState.running = false; switchScreen(screen, sub, true); }
            });
            return;
        }
    }

    if (currentScreen === 'worldmap' && screen !== 'worldmap') persist(); // keeps the position on the map
    digState.running = false;
    raceState.running = false;
    wmTarget = null;
    clearKeys();

    SCREENS.forEach(s => {
        document.getElementById(`screen-${s}`).classList.add('hidden');
        const nb = document.getElementById(`nav-${s}`);
        if (nb) nb.classList.remove('btn-active');
    });

    document.getElementById(`screen-${screen}`).classList.remove('hidden');
    const activeNav = document.getElementById(`nav-${screen}`);
    if (activeNav) activeNav.classList.add('btn-active');
    currentScreen = screen;
    window.scrollTo(0, 0);
    document.body.scrollTop = 0;
    // On a narrow screen the row of places scrolls: keep the current one in view.
    if (activeNav) {
        const row = activeNav.parentElement;
        const box = row.getBoundingClientRect(), spot = activeNav.getBoundingClientRect();
        row.scrollLeft += spot.left - box.left - (box.width - spot.width) / 2;
    }

    if (screen === 'worldmap') {
        audio.playSong('worldmap');
        renderWorldChocographs();
        renderQuest();
    } else if (screen === 'stable') {
        audio.playSong('stable');
        renderStableUI();
    } else if (screen === 'market') {
        audio.playSong('stable');
        renderMarketUI();
    } else if (screen === 'dig') {
        audio.playSong('dig');
        if (!partyState.inMiniGame) initDigIdle();
    } else if (screen === 'race') {
        audio.playSong('race');
        if (sub) document.getElementById('race-type').value = sub;
        updateRaceLabels();
        if (!partyState.inMiniGame) initRaceIdle();
    } else if (screen === 'dungeon') {
        audio.playSong('dungeon');
        initDungeonIdle();
    } else if (screen === 'party') {
        audio.playSong('party');
        if (partyState.active) showPartyBoard();
        else renderPartySetup();
    } else if (screen === 'options') {
        document.getElementById('save-json-box').value = JSON.stringify(gameState, null, 2);
    }

    updateTopHUD();
    // The games show their bubbles when they start; these two have no start button.
    if (window.Salle && (screen === 'stable' || screen === 'market')) Salle.firstGuide(screen);
}

/* "Retour au titre" of the Pause menu: the world map is the home of the game. */
function goToMap() {
    digState.running = false;
    raceState.running = false;
    if (partyState.active || partyState.inMiniGame) abortParty();
    document.getElementById('story').classList.add('hidden');
    switchScreen('worldmap', null, true);
}

/* ---------- Touch buttons (labels follow the screen) ---------- */
const TOUCH_LABELS = {
    map: ['ENTRER', 'PICORER'],
    dig: ['PICORER'],
    race: ['TURBO'],
    dungeon: ['ATTENDRE', 'ART', 'VOIR', 'SOIN']
};
let touchShown = '';

function touchContext() {
    const kind = inputContext().kind;
    return TOUCH_LABELS[kind] ? kind : null;
}

function syncLayout() {
    const context = touchContext();
    document.body.classList.toggle('playing', context !== null && context !== 'map');
    document.body.classList.toggle('party-mini', partyState.inMiniGame);
    // The touch controls arrive a moment after the game starts and move the page.
    const layout = [document.body.classList.contains('tact-on'), document.body.classList.contains('playing'), window.innerWidth, window.innerHeight].join();
    if (layout !== fieldLayout) {
        fieldLayout = layout;
        if (document.body.classList.contains('playing')) scrollToField();
    }
    if (context && context !== touchShown) {
        const buttons = document.querySelectorAll('#tact .t-b');
        if (buttons.length) {
            buttons.forEach((el, i) => {
                const label = TOUCH_LABELS[context][i];
                el.style.visibility = label ? 'visible' : 'hidden';
                el.textContent = label || '';
            });
            touchShown = context;
        }
    }
}

/* ---------- Main loop ---------- */
const STEP = 1 / 60;
let lastFrame = 0;
let pendingTime = 0;
let gamePaused = false;
let storyWaiting = true;

function tickGames(dt) {
    tickWorldMap();
    tickStableCanvas();
    tickDigGame(dt);
    tickRaceGame(dt);
    tickDungeonCanvas();
    tickPartyTimers(dt);
    tickPartyCanvas();
}

function mainLoop(now) {
    requestAnimationFrame(mainLoop);
    const elapsed = Math.min(0.1, Math.max(0, (now - (lastFrame || now)) / 1000));
    lastFrame = now;
    padFrame();
    syncLayout();
    // The welcome story waits for the opening signatures to end.
    if (storyWaiting && !(window.SalleIntro && SalleIntro.active())) { storyWaiting = false; playIntroStory(); }
    if (gamePaused || Salle.isOpen() || visible(document.getElementById('story'))) { pendingTime = 0; return; }
    // Same speed on a 60 Hz or a 144 Hz screen.
    pendingTime += elapsed;
    let steps = 0;
    while (pendingTime >= STEP * 0.9 && steps < 5) { tickGames(STEP); pendingTime -= STEP; steps++; }
    if (steps === 5) pendingTime = 0;
}
