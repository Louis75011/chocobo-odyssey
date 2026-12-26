"use strict";

/* Common Pause menu of the hall, touch controls, service worker, version and start-up. */

const GAME_VERSION = '1.3.0';

function showRecords() {
    const time = Salle.stat('gp_temps', null);
    const rows = [
        ['Trophées', gameState.trophies],
        ['Grands Prix remportés', gameState.gpWins],
        ['Meilleur temps au Grand Prix', time === null ? 'aucun' : time.toFixed(2) + ' s'],
        ['Ballons attrapés en une course', Salle.stat('ballons_max', 0)],
        ['Coffres déterrés en une fouille solo', Salle.stat('fouille_coffres', 0)],
        ['Gardiens du donjon vaincus', gameState.bossKills],
        ['Gardiens différents', gameState.guardians.length + ' / ' + Object.keys(GUARDIANS).length],
        ['Étage le plus profond', Salle.stat('donjon_etage', 0)],
        ['Tournois de plateau remportés', Salle.stat('plateau_victoires', 0)],
        ['Étoiles Party', gameState.partyStarsTotal],
        ['Chocographes trouvés', gameState.solvedChocographs.length + ' / ' + CHOCOGRAPHS.length]
    ];
    return rows.map(r => [r[0], r[1]]);
}

Salle.init({
    id: 'chocobo-odyssey',
    music: true,
    sfx: true,
    onVolume: ({ music, sfx }) => { audio.musicVol = music; audio.sfxVol = sfx; },
    difficulty: true,
    onDifficulty: (level) => {
        document.getElementById('hud-diff').textContent = { facile: 'Facile', normal: 'Normal', difficile: 'Difficile' }[level];
        if (currentScreen === 'dig' && !digState.running && !partyState.inMiniGame && !openOverlay()) initDigIdle();
        if (currentScreen === 'party' && !partyState.active) renderPartySetup();
        if (dngState.active && dngState.diffName !== level) showToast('La nouvelle difficulté s’appliquera à la prochaine expédition.');
        if (runningGame()) showToast('La nouvelle difficulté s’appliquera à la prochaine partie.');
    },
    toggles: [{ label: 'Son', get: () => !audio.muted, set: (on) => audio.setMuted(!on) }],
    controls: CONTROLS,
    onPause: () => { gamePaused = true; clearKeys(); },
    onResume: () => { gamePaused = false; clearKeys(); },
    onTitle: goToMap,
    canTitle: () => currentScreen !== 'worldmap',
    onLeave: () => { persist(); audio.shutdown(); },
    leaveWarning: 'Votre profil est sauvegardé. La partie, l’expédition ou le tournoi en cours seront perdus.',
    button: { top: '8px', left: '8px' },
    saveKeys: [SAVE_KEY, SOUND_KEY],
    records: showRecords,
    guide: guideSteps
});

window.Tactile.init({
    keys: { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS' },
    buttons: [
        { id: 'a', label: 'ENTRER', code: 'TactA' },
        { id: 'b', label: 'PICORER', code: 'TactB' },
        { id: 'c', label: 'VOIR', code: 'TactC' },
        { id: 'd', label: 'SOIN', code: 'TactD', at: '1/1' }
    ],
    active: () => touchContext() !== null
});

window.addEventListener('pagehide', () => { persist(); audio.shutdown(); });

document.getElementById('app-version').textContent = `Chocobo Odyssey v${GAME_VERSION}`;
audio.updateButton();
updateTopHUD();
switchScreen('worldmap', null, true);
requestAnimationFrame(mainLoop);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
