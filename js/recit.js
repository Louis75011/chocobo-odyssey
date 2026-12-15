"use strict";

/* The story: a welcome at the first visit, an end screen once the three trials are done. */

const MOTTO = 'Sub umbra alarum tuarum';

function questState() {
    return {
        maps: gameState.solvedChocographs.length,
        boss: gameState.bossKills > 0,
        race: gameState.gpWins > 0
    };
}
function questDone() {
    const q = questState();
    return q.maps >= CHOCOGRAPHS.length && q.boss && q.race;
}

const STORIES = {
    intro: {
        title: 'Chocobo Odyssey',
        lines: [
            'La Citadelle veille sur l’archipel de Coerthas. Sous ses murs, une petite étable et un chocobo jaune d’or : le vôtre.',
            'Trois trésors dorment dans les prairies, les chars se défient au Gold Saucer, et au fond des ruines le Gardien Behemoth s’est réveillé.',
            'L’abbé Benoît, de passage sur la route de son abbaye, bénit votre attelage : « Creusez avec patience, courez droit et partagez le butin. Quand les trois Chocographes seront trouvés, le Gardien vaincu et un Grand Prix remporté, revenez me le dire. »'
        ],
        button: 'En route'
    },
    fin: {
        title: 'La Citadelle vous ouvre ses portes',
        lines: [
            'Les trois trésors sont rentrés à l’étable, le Gardien ne gronde plus au fond des ruines et la bannière du Grand Prix flotte sur votre chariot.',
            'L’abbé Benoît vous attendait à la porte. « Vous voilà. Gardez une part pour la Citadelle, une pour ceux de la route, et un grand légume pour votre compagnon. »',
            'Au soir, le chocobo replie l’aile sur vous. La salle de jeux, comme une citadelle, reste ouverte : d’autres courses vous attendent.'
        ],
        button: 'Poursuivre l’aventure'
    }
};

let storyAfter = null;

function showStory(kind, after) {
    const story = STORIES[kind];
    storyAfter = after || null;
    document.getElementById('story-title').textContent = story.title;
    document.getElementById('story-text').innerHTML = story.lines.map(l => `<p>${l}</p>`).join('');
    document.getElementById('story-next').textContent = story.button;
    document.getElementById('story').classList.remove('hidden');
    const cv = document.getElementById('story-art');
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#1e3a8a'; ctx.fillRect(0, 0, 240, 96);
    ctx.fillStyle = '#15803d'; ctx.fillRect(0, 96, 240, 34);
    drawChocobo(ctx, 142, 92, { dir: 1, scale: 2.4, withCart: true });
    document.getElementById('story-next').focus({ preventScroll: true });
}

function closeStory() {
    document.getElementById('story').classList.add('hidden');
    if (document.activeElement) document.activeElement.blur();
    const next = storyAfter;
    storyAfter = null;
    if (next) next();
}

/* Called after anything that can complete the quest. */
function checkQuest() {
    renderQuest();
    if (gameState.endSeen || !questDone()) return;
    gameState.endSeen = true;
    saveGame();
    audio.sfxFanfare();
    showStory('fin');
}

function renderQuest() {
    const el = document.getElementById('wm-quest');
    if (!el) return;
    const q = questState();
    const mark = ok => (ok ? '✅' : '⬜');
    el.innerHTML = `
        <div>${mark(q.maps >= CHOCOGRAPHS.length)} Chocographes trouvés : ${q.maps} / ${CHOCOGRAPHS.length}</div>
        <div>${mark(q.boss)} Gardien du donjon vaincu</div>
        <div>${mark(q.race)} Grand Prix remporté</div>`;
    document.getElementById('btn-story-end').classList.toggle('hidden', !questDone());
}

function playIntroStory() {
    if (gameState.storySeen) return false;
    showStory('intro', () => {
        gameState.storySeen = true;
        saveGame();
        Salle.firstGuide('main');
    });
    return true;
}
