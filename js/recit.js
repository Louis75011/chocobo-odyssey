"use strict";

/* The story: a welcome at the first visit, an end screen once the three trials are done. */

const MOTTO = 'Sub umbra alarum tuarum';

function questState() {
    return {
        maps: gameState.solvedChocographs.length,
        boss: gameState.bossKills > 0,
        race: gameState.gpWins > 0,
        guardians: gameState.guardians.length,
        slalom: gameState.slalomWins > 0,
        party: gameState.partyWins > 0
    };
}
/* First act: the three original trials. */
function questDone() {
    const q = questState();
    return q.maps >= CHOCOGRAPHS.length && q.boss && q.race;
}
/* Second act: the three that follow. */
function trueQuestDone() {
    const q = questState();
    return questDone() && q.guardians >= Object.keys(GUARDIANS).length && q.slalom && q.party;
}

const STORIES = {
    intro: {
        title: 'Chocobo Odyssey',
        lines: [
            'La Citadelle veille sur l’archipel de Coerthas. Sous ses murs, une petite étable et un chocobo jaune d’or : le vôtre.',
            'Trois trésors dorment dans les prairies, les chars se défient au Gold Saucer, et trois ruines se sont réveillées, chacune avec son Gardien.',
            'L’abbé Benoît, de passage sur la route de son abbaye, bénit votre attelage : « Creusez avec patience, courez droit et partagez le butin. Quand les trois Chocographes seront trouvés, un Gardien vaincu et un Grand Prix remporté, revenez me le dire. »'
        ],
        button: 'En route'
    },
    fin: {
        title: 'La Citadelle vous ouvre ses portes',
        lines: [
            'Les trois trésors sont rentrés à l’étable, le Gardien ne gronde plus au fond des ruines et la bannière du Grand Prix flotte sur votre chariot.',
            'L’abbé Benoît vous attendait à la porte. « Vous voilà. Gardez une part pour la Citadelle, une pour ceux de la route, et un grand légume pour votre compagnon. »',
            '« Mais la route n’est pas finie, reprit-il. La Tarasque, le Graoully et le Behemoth tiennent encore leurs ruines ; la Plaine aux Ballons et le Palais du plateau attendent leur champion. Trois épreuves encore. »'
        ],
        button: 'Poursuivre l’aventure'
    },
    triomphe: {
        title: 'La paix sur Coerthas',
        lines: [
            'La Tarasque dort sous les racines, le Graoully ne souffle plus dans la crypte, et les cristaux de l’Abîme sont redevenus muets.',
            'Vainqueur des ballons et du plateau, vous rentrez par la grande porte. La Citadelle sonne les cloches.',
            'L’abbé Benoît pose la main sur le front de votre chocobo : « Vous avez combattu sans haine et partagé sans compter. Allez en paix, et revenez jouer quand il vous plaira. »'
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
    let kind = null;
    if (!gameState.endSeen && questDone()) { kind = 'fin'; gameState.endSeen = true; }
    else if (!gameState.trueEndSeen && trueQuestDone()) { kind = 'triomphe'; gameState.trueEndSeen = true; }
    if (!kind) return;
    saveGame();
    renderQuest();
    audio.sfxFanfare();
    showStory(kind);
}

function replayEnd() {
    showStory(trueQuestDone() ? 'triomphe' : 'fin');
}

function renderQuest() {
    const el = document.getElementById('wm-quest');
    if (!el) return;
    const q = questState();
    const mark = ok => (ok ? '✅' : '⬜');
    const total = Object.keys(GUARDIANS).length;
    let html = `
        <div>${mark(q.maps >= CHOCOGRAPHS.length)} Chocographes trouvés : ${q.maps} / ${CHOCOGRAPHS.length}</div>
        <div>${mark(q.boss)} Un Gardien du donjon vaincu</div>
        <div>${mark(q.race)} Grand Prix remporté</div>`;
    if (gameState.endSeen) {
        html += `<div style="margin-top:4px;"><strong>Puis trois épreuves de plus</strong></div>
        <div>${mark(q.guardians >= total)} Les trois Gardiens vaincus : ${q.guardians} / ${total}</div>
        <div>${mark(q.slalom)} Slalom aux Ballons gagné</div>
        <div>${mark(q.party)} Tournoi du Plateau remporté</div>`;
    }
    el.innerHTML = html;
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
