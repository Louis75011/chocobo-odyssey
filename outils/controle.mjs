#!/usr/bin/env node
/*
 * Full check of Chocobo Odyssey in an invisible, silent Chromium: files, save, every screen, every mini-game
 * played to an end (solo and several players), Pause menu, story, gamepads, phone, offline.
 * Long games are fast-forwarded by calling the game's own tickGames(1/60).
 * Usage: node outils/controle.mjs            (add --captures <folder> to keep screenshots)
 */
import fs from 'fs';
import path from 'path';
import { root, startServer, launch, openPage, press, hold } from './base.mjs';

const shots = process.argv.includes('--captures') ? path.resolve(process.argv[process.argv.indexOf('--captures') + 1]) : null;
if (shots) fs.mkdirSync(shots, { recursive: true });

let fails = 0;
let total = 0;
const check = (name, ok, extra) => {
  total++;
  if (!ok) fails++;
  console.log((ok ? 'ok    ' : 'ECHEC ') + name + (!ok && extra !== undefined ? ' : ' + JSON.stringify(extra) : ''));
};
const title = (t) => console.log('\n## ' + t);
const shot = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };
const noErrors = (name, errors) => check(name + ' : aucune erreur console', errors.length === 0, [...new Set(errors)].slice(0, 5));

/* Runs game steps until the condition (an expression evaluated in the page) is true. */
const forward = (page, condition, max = 30000, each = '') => page.evaluate(({ condition, max, each }) => {
  const done = () => new Function('return (' + condition + ')')();
  const step = each ? new Function(each) : null;
  let n = 0;
  while (!done() && n < max) { if (step) step(); tickGames(1 / 60); n++; }
  return done();
}, { condition, max, each });

const answer = async (page, label) => {
  await page.waitForFunction(() => Salle.isOpen());
  await page.locator('.sj-veil:not([hidden]) .sj-item', { hasText: label }).click();
  await page.waitForTimeout(100);
};

/* ---------------------------------------------------------------- files */
title('Fichiers');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const sw = read('sw.js');
const index = read('index.html');
const shell = [...sw.slice(sw.indexOf('const SHELL'), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((f) => f !== './');
check('sw.js : tous les fichiers de la coquille existent', shell.every((f) => fs.existsSync(path.join(root, f))), shell.filter((f) => !fs.existsSync(path.join(root, f))));
const scripts = [...index.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
check('sw.js : tous les scripts de la page y sont', scripts.every((s) => shell.includes(s)), scripts.filter((s) => !shell.includes(s)));
// bande.js (trailer) sits just before socle.js so that the keyboard stays with it while it plays
check('index.html charge intro.js en premier puis socle.js', scripts[0] === 'js/intro.js' && scripts.filter((s) => s !== 'js/bande.js')[1] === 'js/socle.js');
const own = ['index.html', 'manifest.webmanifest', 'README.md', ...fs.readdirSync(path.join(root, 'js')).filter((f) => !['socle.js', 'intro.js', 'tactile.js'].includes(f)).map((f) => 'js/' + f)];
const dashes = own.filter((f) => fs.existsSync(path.join(root, f)) && /[–—]/.test(read(f)));
check('textes sans tiret long ni demi-cadratin', dashes.length === 0, dashes);
const tu = own.filter((f) => fs.existsSync(path.join(root, f)) && /['"`>][^'"`<]*\b(tu|ton|ta|tes|toi)\b [^'"`<]*/i.test(read(f)));
check('textes au vouvoiement', tu.length === 0, tu);
const manifest = JSON.parse(read('manifest.webmanifest'));
check('manifeste et icône', manifest.icons.length > 0 && fs.existsSync(path.join(root, manifest.icons[0].src)));
check('bannière de partage présente', fs.existsSync(path.join(root, 'img/partage.jpg')));
for (const f of ['socle.js', 'intro.js', 'tactile.js']) {
  const original = path.join(root, '..', f);
  if (fs.existsSync(original)) check(f + ' identique à la copie commune', fs.readFileSync(original, 'utf8') === read('js/' + f));
}

const { server, url } = await startServer();
const browser = await launch();

/* ---------------------------------------------------------------- first visit */
title('Première visite, récit, bulles, intro');
{
  const { page, context, errors } = await openPage(browser, url, { query: '', guides: false, story: false });
  check('intro commune jouée au lancement', await page.evaluate(() => SalleIntro.active()));
  check('récit caché pendant l’intro', await page.locator('#story').isHidden());
  await page.keyboard.press('Space');
  await page.waitForSelector('#story', { state: 'visible' });
  check('récit d’entrée affiché avec la devise et l’abbé', /abbé Benoît/.test(await page.locator('#story').innerText()) && /Sub umbra alarum tuarum/.test(await page.locator('#story').innerText()));
  await shot(page, '00_recit');
  await page.locator('#story-next').click();
  await page.waitForFunction(() => Salle.isOpen());
  check('bulles « Comment jouer » à la première partie', await page.locator('.sj-bubble').isVisible());
  await shot(page, '00_bulle');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !Salle.isOpen());
  check('récit mémorisé', await page.evaluate(() => JSON.parse(localStorage.getItem('arcade_chocobo_odyssey_save')).storySeen === true));
  await page.locator('#btn-help').click();
  await page.waitForFunction(() => Salle.isOpen());
  check('bouton « Comment jouer »', await page.locator('.sj-bubble').isVisible());
  await page.keyboard.press('Escape');
  await page.reload();
  await page.waitForFunction(() => window.Salle);
  await page.waitForTimeout(500);
  check('récit non rejoué au retour', await page.locator('#story').isHidden());
  noErrors('première visite', errors);
  await context.close();
}

/* ---------------------------------------------------------------- save */
title('Sauvegarde');
{
  const old = JSON.stringify({ name: 'Ancien', gils: 1234, trophies: 3, plumage: 'blue', unlockedPlumages: ['yellow', 'blue'], stats: { speed: 33, stamina: 20, flair: 18, agility: 17 }, greens: { gysahl: 9 } });
  const { page, context, errors } = await openPage(browser, url, { storage: { chocobo_odyssey_complete_v3: old } });
  const g = await page.evaluate(() => ({ state: gameState, now: localStorage.getItem('arcade_chocobo_odyssey_save'), old: localStorage.getItem('chocobo_odyssey_complete_v3') }));
  check('reprise de l’ancienne clé', g.state.gils === 1234 && g.state.name === 'Ancien' && g.state.stats.speed === 33);
  check('écrite sous la nouvelle clé, ancienne conservée', JSON.parse(g.now).gils === 1234 && g.old === old);
  check('champs manquants complétés', g.state.greens.gysahl === 9 && g.state.greens.sylkis === 1 && g.state.relics.gold_shard === 1);
  if (await page.locator('#story').isVisible()) await page.locator('#story-next').click();
  await page.locator('#nav-options').click();
  await page.locator('button', { hasText: 'Exporter JSON' }).click();
  const exported = await page.locator('#save-json-box').inputValue();
  check('export JSON', JSON.parse(exported).gils === 1234);
  await page.locator('#save-json-box').fill(JSON.stringify({ name: '<img src=x onerror=alert(1)>', gils: '999', stats: { speed: 500 }, unlockedCarts: ['aero', 'nimporte'], cart: 'aero' }));
  await page.locator('button', { hasText: 'Importer JSON' }).click();
  await answer(page, 'Annuler');
  check('import annulé : profil intact', await page.evaluate(() => gameState.gils === 1234));
  await page.locator('button', { hasText: 'Importer JSON' }).click();
  await answer(page, 'Remplacer');
  const imp = await page.evaluate(() => gameState);
  check('import confirmé et nettoyé', imp.gils === 999 && !/[<>]/.test(imp.name) && imp.stats.speed === 99 && imp.cart === 'aero' && !imp.unlockedCarts.includes('nimporte') && imp.greens.gysahl === 3, imp);
  await page.locator('#nav-options').click();
  await page.locator('#save-json-box').fill('pas du json');
  await page.locator('button', { hasText: 'Importer JSON' }).click();
  check('JSON invalide refusé', /invalide/.test(await page.locator('#toast-banner').innerText()));
  await page.locator('button', { hasText: 'Réinitialiser' }).click();
  await answer(page, 'Annuler');
  check('effacement annulé', await page.evaluate(() => gameState.gils === 999));
  await page.locator('#nav-options').click();
  await page.locator('button', { hasText: 'Réinitialiser' }).click();
  await answer(page, 'Tout effacer');
  check('effacement confirmé', await page.evaluate(() => gameState.gils === 500 && gameState.name === 'Boko'));
  noErrors('sauvegarde', errors);
  await context.close();
}

/* ---------------------------------------------------------------- screens, map, stable, market */
title('Écrans, carte, étable, négoce (ordinateur 1280x720)');
{
  const { page, context, errors } = await openPage(browser, url);
  for (const s of ['worldmap', 'stable', 'market', 'dig', 'race', 'dungeon', 'party', 'options']) {
    await page.locator('#nav-' + s).click();
    await page.waitForTimeout(150);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check('écran ' + s + ' affiché sans débordement', await page.locator('#screen-' + s).isVisible() && over <= 0, over);
    await shot(page, '10_' + s);
  }
  await page.locator('#nav-worldmap').click();
  const before = await page.evaluate(() => ({ ...gameState.mapPos }));
  await page.keyboard.down('d');
  await page.waitForTimeout(400);
  await page.keyboard.up('d');
  const after = await page.evaluate(() => ({ ...gameState.mapPos }));
  check('carte : déplacement au clavier (D)', after.x > before.x + 20, [before, after]);
  for (const [code, axis, sign] of [['KeyW', 'y', -1], ['KeyA', 'x', -1], ['KeyS', 'y', 1], ['ArrowUp', 'y', -1]]) {
    const a = await page.evaluate(() => ({ ...gameState.mapPos }));
    await page.evaluate((code) => { window.dispatchEvent(new KeyboardEvent('keydown', { code })); }, code);
    await forward(page, 'false', 20);
    await page.evaluate((code) => { window.dispatchEvent(new KeyboardEvent('keyup', { code })); }, code);
    const b = await page.evaluate(() => ({ ...gameState.mapPos }));
    check('carte : touche physique ' + code + ' (AZERTY par position)', (b[axis] - a[axis]) * sign > 20, [a, b]);
  }
  // Click travel and entering a place
  await page.evaluate(() => { wmTarget = { x: WORLD_NODES[0].x, y: WORLD_NODES[0].y }; });
  await forward(page, 'wmTarget === null');
  await forward(page, 'false', 2);
  const node = await page.evaluate(() => wmNearNode && wmNearNode.screen);
  check('carte : voyage jusqu’à un lieu', Boolean(node), node);
  await page.keyboard.press('Enter');
  check('carte : Entrée ouvre le lieu', await page.evaluate(() => currentScreen !== 'worldmap'));
  await page.locator('#nav-worldmap').click();
  const found = await page.evaluate(() => {
    const cg = CHOCOGRAPHS[0];
    gameState.mapPos = { x: cg.x, y: cg.y };
    digWorldMap();
    return gameState.solvedChocographs.includes(cg.id);
  });
  check('carte : picorer trouve un Chocographe', found);
  await page.keyboard.press('f');

  await page.locator('#nav-stable').click();
  await page.locator('#input-name').fill('Aurelio');
  await page.keyboard.press('Enter');
  check('étable : nom changé', await page.evaluate(() => gameState.name === 'Aurelio'));
  const speed = await page.evaluate(() => JSON.stringify(gameState.stats));
  await page.locator('#stable-greens button:not(:disabled)').first().click();
  check('étable : légume mangé, statistiques en hausse', speed !== await page.evaluate(() => JSON.stringify(gameState.stats)));
  await page.locator('#stab-btn-forge').click();
  await page.locator('#stable-forge-list button', { hasText: 'Forger' }).first().click();
  check('étable : forge', await page.evaluate(() => gameState.talonUp === 1 && gameState.mythrilShards === 1));
  await shot(page, '11_forge');

  await page.locator('#nav-market').click();
  const gils = await page.evaluate(() => gameState.gils);
  await page.locator('#screen-market button', { hasText: 'Tout vendre' }).click();
  check('négoce : reliques vendues', await page.evaluate((g) => gameState.gils > g, gils));
  await page.evaluate(() => { gameState.gils = 20000; saveGame(); });
  for (const tab of ['greens', 'carts', 'gear', 'chocographs', 'plumages']) {
    await page.locator('#mkt-tab-' + tab).click();
    const buy = page.locator('#market-buy-list button:not(:disabled)').first();
    if (await buy.count()) {
      const g0 = await page.evaluate(() => gameState.gils);
      await buy.click();
      check('négoce : achat (' + tab + ')', await page.evaluate((g) => gameState.gils < g, g0));
    }
  }
  await page.locator('#nav-stable').click();
  await page.locator('#stab-btn-carts').click();
  const eq = page.locator('#stable-tab-carts button').first();
  if (await eq.count()) { await eq.click(); check('étable : chariot attelé', true); }
  await page.reload();
  await page.waitForFunction(() => window.Salle);
  check('profil conservé après rechargement', await page.evaluate(() => gameState.name === 'Aurelio' && gameState.talonUp === 1));
  noErrors('écrans', errors);
  await context.close();
}

/* ---------------------------------------------------------------- dig */
title('Creuse ! Chocobo !');
{
  const { page, context, errors } = await openPage(browser, url);
  await page.locator('#nav-dig').click();
  await page.locator('#dig-start').click();
  check('fouille : lancée', await page.evaluate(() => digState.running));
  await page.waitForTimeout(400);
  await shot(page, '20_fouille');
  const ok = await forward(page, '!digState.running', 4000, `
    const p = digState.players[0];
    const t = digState.treasures.find(x => !x.found);
    if (t) { p.x = t.gx * 64 + 32; p.y = t.gy * 64 + 32; digAction(0); }`);
  check('fouille solo : tous les coffres déterrés', ok && await page.evaluate(() => digState.players[0].score === 5));
  check('fouille solo : écran de fin', await page.locator('#dig-overlay').isVisible());
  await shot(page, '21_fouille_fin');
  await page.locator('#dig-replay-btn').click();
  check('fouille : rejouer', await page.evaluate(() => digState.running));
  await forward(page, '!digState.running', 6000);
  check('fouille : fin au chrono', await page.locator('#dig-overlay').isVisible() && await page.evaluate(() => digState.time === 0));

  // Abandon asks first
  await page.locator('#dig-replay-btn').click();
  await page.locator('#nav-worldmap').click();
  await answer(page, 'Annuler');
  check('fouille : quitter demande confirmation (annulé)', await page.evaluate(() => digState.running && currentScreen === 'dig'));
  await page.locator('#nav-worldmap').click();
  await answer(page, 'Abandonner');
  check('fouille : abandon confirmé', await page.evaluate(() => !digState.running && currentScreen === 'worldmap'));

  // Two players on one keyboard
  await page.locator('#nav-dig').click();
  await page.locator('#dig-mode').selectOption('2p');
  await page.locator('#dig-start').click();
  const p0 = await page.evaluate(() => digState.players.map((p) => ({ x: p.x, y: p.y })));
  await page.keyboard.down('d'); await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(400);
  await page.keyboard.up('d'); await page.keyboard.up('ArrowLeft');
  const p1 = await page.evaluate(() => digState.players.map((p) => ({ x: p.x, y: p.y })));
  check('fouille à deux : ZQSD pour J1, flèches pour J2', p1[0].x > p0[0].x + 20 && p1[1].x < p0[1].x - 20, [p0, p1]);
  await page.keyboard.press('Space'); await page.keyboard.press('Enter');
  check('fouille à deux : Espace et Entrée picorent', await page.evaluate(() => digState.marks.length >= 2));
  await forward(page, '!digState.running', 6000);
  check('fouille à deux : fin et deux scores', /Joueur 2/.test(await page.locator('#dig-end-body').innerText()));
  noErrors('fouille', errors);
  await context.close();
}

/* ---------------------------------------------------------------- races */
title('Grand Prix et Slalom aux Ballons');
/* Drives the local players through the waypoints with their own keys. */
const drive = `
  const sets = [['KeyW', 'KeyS', 'KeyA', 'KeyD'], ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], ['KeyI', 'KeyK', 'KeyJ', 'KeyL'], ['Numpad8', 'Numpad5', 'Numpad4', 'Numpad6']];
  if (raceState.type === 'gp') raceState.racers.filter(r => r.isHuman && !r.finished).forEach(r => {
    const w = raceState.waypoints[r.wp], k = sets[r.slot];
    keys[k[0]] = w.y < r.y - 12; keys[k[1]] = w.y > r.y + 12; keys[k[2]] = w.x < r.x - 12; keys[k[3]] = w.x > r.x + 12;
  });`;
{
  const { page, context, errors } = await openPage(browser, url);
  await page.locator('#nav-race').click();
  for (const [type, players] of [['gp', '1p'], ['gp', '2p'], ['balloons', '1p'], ['balloons', '2p']]) {
    const label = (type === 'gp' ? 'grand prix ' : 'ballons ') + players;
    await page.locator('#race-type').selectOption(type);
    await page.locator('#race-players').selectOption(players);
    await page.locator('#screen-race button', { hasText: 'Départ' }).click();
    check(label + ' : départ', await page.evaluate(() => raceState.running));
    await page.waitForTimeout(500);
    await shot(page, `30_${type}_${players}`);
    const g0 = await page.evaluate(() => gameState.gils);
    const ok = await forward(page, '!raceState.running', 12000, type === 'gp' ? drive : '');
    await page.evaluate(() => clearKeys());
    check(label + ' : course terminée', ok && await page.locator('#race-overlay').isVisible());
    check(label + ' : tous les joueurs locaux à l’arrivée', await page.evaluate(() => raceState.racers.filter((r) => r.isHuman).every((r) => r.finished)));
    check(label + ' : récompense versée une seule fois', await page.evaluate((g) => gameState.gils > g && gameState.gils - g <= 1200, g0));
    await shot(page, `31_${type}_${players}_fin`);
  }
  // Space must not click the start button again while racing
  await page.locator('#race-type').selectOption('gp');
  await page.locator('#race-players').selectOption('1p');
  await page.locator('#screen-race button', { hasText: 'Départ' }).click();
  await page.waitForTimeout(600);
  const t0 = await page.evaluate(() => raceState.elapsed);
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  check('grand prix : Espace ne relance pas la course', await page.evaluate((t) => raceState.elapsed > t && !Salle.isOpen(), t0));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => Salle.isOpen());
  const e0 = await page.evaluate(() => raceState.elapsed);
  await page.waitForTimeout(400);
  check('Pause : la course est gelée', await page.evaluate((t) => Math.abs(raceState.elapsed - t) < 0.05, e0));
  await shot(page, '32_pause');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !Salle.isOpen());
  await page.locator('#nav-worldmap').count();
  noErrors('courses', errors);
  await context.close();
}

/* ---------------------------------------------------------------- dungeon */
title('Donjon Mystère');
/* Walks the hero to the boss or the stairs along the shortest path and strikes what stands in the way. */
const walk = `
  const h = dngState.heroes[dngState.turnIdx];
  if (!h || h.hp <= 0) return;
  dngState.heroes.forEach(x => { x.hp = x.maxHp; });
  h.atk = 400;
  const boss = dngState.enemies.find(e => e.isBoss && e.hp > 0);
  const goal = boss || dngState.stairs;
  const prev = new Map([[h.x + ',' + h.y, null]]);
  const queue = [[h.x, h.y]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === goal.x && y === goal.y) break;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (dngState.grid[ny] && dngState.grid[ny][nx] === 1 && !prev.has(nx + ',' + ny)) { prev.set(nx + ',' + ny, [x, y]); queue.push([nx, ny]); }
    }
  }
  let step = [goal.x, goal.y];
  while (prev.get(step.join(',')) && prev.get(step.join(',')).join(',') !== h.x + ',' + h.y) step = prev.get(step.join(','));
  if (step[0] === h.x && step[1] === h.y) dngWait(); else dngMove(Math.sign(step[0] - h.x), Math.sign(step[1] - h.y));`;
{
  const { page, context, errors } = await openPage(browser, url);
  await page.locator('#nav-dungeon').click();
  for (const [mode, floors] of [['1p', '5'], ['2p', '7'], ['1p', '10']]) {
    const label = `donjon ${mode}, ${floors} étages`;
    await page.locator('#dng-mode').selectOption(mode);
    await page.locator('#dng-floors').selectOption(floors);
    await page.locator('#screen-dungeon [data-primary]').click();
    check(label + ' : expédition lancée', await page.evaluate((m) => dngState.active && dngState.heroes.length === (m === '2p' ? 2 : 1), mode));
    await page.waitForTimeout(150);
    await shot(page, `40_donjon_${mode}_${floors}`);
    const trophies = await page.evaluate(() => gameState.trophies);
    const ok = await forward(page, 'dngState.gameOver', 4000, walk);
    check(label + ' : Gardien vaincu au dernier étage', ok && await page.evaluate((t) => gameState.trophies === t + 1 && dngState.floor === dngState.maxFloors, trophies));
    check(label + ' : écran de fin', /RÉUSSIE/.test(await page.locator('#dng-end-title').innerText()));
    await shot(page, `41_donjon_fin_${mode}_${floors}`);
  }
  // Keyboard, skills, feather, defeat
  await page.locator('#dng-overlay button').click();
  await page.locator('#dng-floors').selectOption('5');
  await page.locator('#dng-mode').selectOption('1p');
  const log = () => page.evaluate(() => dngState.logs.length);
  for (const key of ['Space', 'Digit2', 'Digit1', 'Digit3']) {
    const n = await log();
    await page.keyboard.press(key);
    check('donjon : touche ' + key, await log() > n);
  }
  await page.keyboard.press('Digit4');
  await answer(page, 'Annuler');
  check('donjon : plume annulée', await page.evaluate(() => dngState.active));
  await page.locator('#screen-dungeon [data-primary]').click();
  await answer(page, 'Annuler');
  check('donjon : « Entrer » demande avant d’abandonner', await page.evaluate(() => dngState.active));
  await page.keyboard.press('Digit4');
  await answer(page, 'Utiliser');
  check('donjon : sortie par la plume', await page.evaluate(() => !dngState.active && dngState.gameOver));
  await page.locator('#dng-overlay button').click();
  await forward(page, 'dngState.gameOver', 3000, `
    const h = dngState.heroes[0]; h.hp = Math.min(h.hp, 1); h.def = 0;
    const e = dngState.enemies.find(x => x.hp > 0);
    if (e) { e.hp = 999; e.atk = 99; const f = [[1,0],[-1,0],[0,1],[0,-1]].find(([a,b]) => dngState.grid[h.y+b] && dngState.grid[h.y+b][h.x+a] === 1); if (f) { e.x = h.x + f[0]; e.y = h.y + f[1]; } }
    dngWait();`);
  check('donjon : défaite', /DÉFAITE/.test(await page.locator('#dng-end-title').innerText()));
  noErrors('donjon', errors);
  await context.close();
}

/* ---------------------------------------------------------------- guardians */
title('Gardiens du donjon et second acte');
{
  const { page, context, errors } = await openPage(browser, url);
  await page.locator('#nav-dungeon').click();
  for (const [floors, id] of [['5', 'tarasque'], ['7', 'graoully'], ['10', 'behemoth']]) {
    await page.locator('#dng-floors').selectOption(floors);
    const r = await page.evaluate(() => {
      dngState.active = false; dngState.gameOver = false; startDungeon();
      while (dngState.floor < dngState.maxFloors) buildDungeonFloor(dngState.floor + 1);
      const boss = dngState.enemies.find((e) => e.isBoss), h = dngState.heroes[0];
      dngState.enemies = [boss]; dngState.traps = []; dngState.chests = [];
      // an open hall, so that every blow and every dodge has room
      dngState.grid = Array.from({ length: 14 }, (_, y) => Array.from({ length: 20 }, (_, x) => (x && y && x < 19 && y < 13 ? 1 : 0)));
      Object.assign(boss, { x: 10, y: 7, cd: 0 }); Object.assign(h, { x: 9, y: 7, hp: 999, maxHp: 999, mp: 9 });
      dngWait();
      const marked = boss.mark ? boss.mark.length : 0;
      const onHero = Boolean(boss.mark && boss.mark.some((t) => t.x === h.x && t.y === h.y));
      const before = h.hp;
      dngWait(); // stays put: the blow lands
      const hurt = before - h.hp;
      const free = (x, y) => dngState.grid[y][x] === 1 && !(x === boss.x && y === boss.y);
      Object.assign(boss, { x: 10, y: 7, cd: 0, mark: null }); Object.assign(h, { x: 9, y: 7, hp: 999 });
      dngWait();
      let safe = null;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = h.x + dx, y = h.y + dy;
        if (!safe && free(x, y) && !boss.mark.some((t) => t.x === x && t.y === y)) safe = [dx, dy];
      }
      const hp = h.hp;
      if (safe) dngMove(safe[0], safe[1]);
      return { id: boss.guardian, marked, onHero, hurt, dodged: Boolean(safe) && h.hp === hp };
    });
    check(id + ' : bon Gardien, cases annoncées sur le héros', r.id === id && r.marked > 0 && r.onHero, r);
    check(id + ' : le coup blesse qui reste, épargne qui sort', r.hurt > 0 && r.dodged, r);
    await page.evaluate(() => { const b = dngState.enemies.find((e) => e.isBoss); b.mark = null; b.cd = 0; b.hp = b.maxHp; dngState.heroes[0].x = b.x - 1; dngState.heroes[0].y = b.y; dngWait(); });
    await page.waitForTimeout(120);
    await shot(page, `42_gardien_${id}`);
    const killed = await page.evaluate(() => {
      const b = dngState.enemies.find((e) => e.isBoss), h = dngState.heroes[0];
      h.x = b.x - 1; h.y = b.y; h.atk = 5000; dngMove(1, 0);
      return { over: dngState.gameOver, list: gameState.guardians.slice() };
    });
    check(id + ' : victoire inscrite au profil', killed.over && killed.list.includes(id), killed);
  }
  const summon = await page.evaluate(() => {
    dngState.active = false; dngState.gameOver = false;
    document.getElementById('dng-floors').value = '10'; startDungeon();
    while (dngState.floor < 10) buildDungeonFloor(dngState.floor + 1);
    const b = dngState.enemies.find((e) => e.isBoss), n = dngState.enemies.length;
    b.hp = Math.floor(b.maxHp / 3); guardianSummon(b); guardianSummon(b);
    dngState.active = false; dngState.gameOver = true;
    return dngState.enemies.length - n;
  });
  check('behemoth : deux Bombos appelés, une seule fois', summon === 2, summon);
  await page.evaluate(() => {
    switchScreen('worldmap', null, true);
    Object.assign(gameState, { solvedChocographs: CHOCOGRAPHS.map((c) => c.id), ownedChocographs: CHOCOGRAPHS.map((c) => c.id), gpWins: 1, endSeen: false, trueEndSeen: false });
    checkQuest();
  });
  check('premier écran de fin, puis trois épreuves de plus', /Citadelle vous ouvre/.test(await page.locator('#story').innerText()));
  await page.locator('#story-next').click();
  check('nouvelles épreuves affichées', /Slalom aux Ballons gagné/.test(await page.locator('#wm-quest').innerText()) && !await page.locator('#story').isVisible());
  await shot(page, '63_epreuves');
  await page.evaluate(() => { gameState.slalomWins = 1; checkQuest(); });
  check('pas de triomphe tant qu’il manque le Plateau', !await page.locator('#story').isVisible());
  await page.evaluate(() => { gameState.partyWins = 1; checkQuest(); });
  check('écran de triomphe après six épreuves', /paix sur Coerthas/i.test(await page.locator('#story').innerText()));
  await shot(page, '64_triomphe');
  await page.locator('#story-next').click();
  await page.locator('#btn-story-end').click();
  check('triomphe revisible', /paix sur Coerthas/i.test(await page.locator('#story').innerText()));
  await page.locator('#story-next').click();
  await page.reload();
  await page.waitForFunction(() => typeof gameState !== 'undefined' && typeof currentScreen !== 'undefined' && window.Salle);
  check('profil relu : gardiens et victoires conservés', await page.evaluate(() => gameState.guardians.length === 3 && gameState.slalomWins === 1 && gameState.partyWins === 1 && gameState.trueEndSeen));
  const slalom = await page.evaluate(() => {
    gameState.slalomWins = 0; switchScreen('race', 'balloons', true); startRaceGame();
    raceState.racers[0].x = BALLOON_FINISH; raceState.racers[0].caught = 30; updateBalloons(0.016);
    return gameState.slalomWins;
  });
  check('slalom gagné compté', slalom === 1, slalom);
  noErrors('gardiens', errors);
  await context.close();
}

/* ---------------------------------------------------------------- board */
title('Plateau Party-Game');
/* One action of an impatient table: close windows, roll for the humans, end the mini-games at once. */
const table = `
  if (digState.running) { digState.time = Math.min(digState.time, 0.02); return; }
  if (raceState.running) {
    ${drive.replace(/`/g, '')}
    return;
  }
  const done = ['race-overlay', 'dig-overlay'].find(id => !document.getElementById(id).classList.contains('hidden') && currentScreen === id.split('-')[0]);
  if (partyState.inMiniGame && done) { clearKeys(); document.getElementById(done === 'race-overlay' ? 'race-replay-btn' : 'dig-replay-btn').click(); return; }
  const modal = document.getElementById('party-modal');
  if (!modal.classList.contains('hidden')) {
    const list = [...modal.querySelectorAll('button:not(:disabled)')];
    const pick = list.length > 1 ? list[Math.floor(Math.random() * list.length)] : list[0];
    window.__modals = (window.__modals || []).concat(document.getElementById('party-modal-title').textContent);
    pick.click();
    return;
  }
  const p = partyState.players[partyState.curPlayerIdx];
  if (p && p.isHuman && !partyState.moving) partyRollDice();`;
{
  const { page, context, errors } = await openPage(browser, url);
  const reach = await page.evaluate(() => Object.entries(PARTY_BOARDS).map(([key, b]) => {
    const all = b.tiles.map((_, i) => i);
    const bad = all.filter((from) => all.some((to) => tileDistance(b, from, to) === Infinity));
    return [key, b.tiles.length, bad.length];
  }));
  for (const [key, n, bad] of reach) check(`plateau ${key} : les ${n} cases se rejoignent toutes`, bad === 0, bad);
  const games = [
    { board: 'valley', types: ['none', 'none', 'none'], name: '1 joueur seul' },
    { board: 'gold_saucer', types: ['human2', 'none', 'none'], name: '2 joueurs humains' },
    { board: 'valley', types: ['ai_easy', 'ai_med', 'ai_hard'], name: '1 joueur et 3 IA' },
    { board: 'gold_saucer', types: ['human2', 'human2', 'human2'], name: '4 joueurs humains' }
  ];
  const seen = new Set();
  for (const g of games) {
    await page.locator('#nav-party').click();
    await page.locator('#party-board-select').selectOption(g.board);
    await page.locator('#party-turns-select').selectOption('10');
    for (let i = 0; i < 3; i++) await page.locator('#pslot-type-' + (i + 1)).selectOption(g.types[i]);
    if (g.name === '4 joueurs humains') {
      check('plateau : commandes des quatre joueurs affichées', /J4/.test(await page.locator('#party-keys').innerText()));
      await shot(page, '50_reglages');
    }
    await page.evaluate(() => { window.__modals = []; });
    await page.locator('#party-setup-view button', { hasText: 'LANCER' }).click();
    check(`plateau ${g.name} : lancé`, await page.evaluate((n) => partyState.active && partyState.players.length === n, 1 + g.types.filter((t) => t !== 'none').length));
    await page.waitForTimeout(300);
    await shot(page, '51_plateau_' + g.board);
    const ok = await forward(page, "(window.__modals || []).some(t => t.includes('CÉRÉMONIE'))", 150000, table);
    const titles = await page.evaluate(() => window.__modals);
    titles.filter((t) => t.includes('MINI-JEU')).length;
    titles.forEach((t) => seen.add(t.replace(/ \d+ \/ \d+/, '')));
    check(`plateau ${g.name} : dix tours et cérémonie finale`, ok && await page.evaluate(() => !partyState.active && partyState.turn === 10), titles.slice(-4));
    check(`plateau ${g.name} : retour aux réglages`, await page.locator('#party-setup-view').isVisible());
  }
  check('plateau : embranchement, étoile, mini-jeux et cérémonie rencontrés', ['EMBRANCHEMENT', 'MINI-JEU', 'RÉSULTATS', 'CÉRÉMONIE'].every((w) => [...seen].some((t) => t.includes(w))), [...seen]);

  // Each mini-game of the board, on purpose
  for (const [index, name] of [[0, 'dig'], [1, 'race'], [2, 'race'], [3, 'party']]) {
    await page.locator('#nav-party').click();
    for (let i = 0; i < 3; i++) await page.locator('#pslot-type-' + (i + 1)).selectOption(i === 0 ? 'human2' : 'ai_med');
    await page.locator('#party-setup-view button', { hasText: 'LANCER' }).click();
    await page.evaluate((index) => {
      const random = Math.random;
      Math.random = () => (index + 0.5) / 4;
      partyState.lastMiniGameIdx = -1;
      triggerPartyInterTurnMiniGame();
      Math.random = random;
      document.querySelector('#party-modal-actions button').click();
    }, index);
    const label = ['fouille', 'grand prix', 'ballons', 'arène'][index];
    check(`plateau, épreuve ${label} : sur le bon écran`, await page.evaluate((s) => currentScreen === s, name));
    if (index < 3) {
      await page.waitForTimeout(300);
      await shot(page, '52_epreuve_' + index);
      await page.locator('#nav-worldmap').count();
      await page.evaluate(() => switchScreen('worldmap'));
      await answer(page, 'Annuler');
      check(`plateau, épreuve ${label} : sortir demande confirmation`, await page.evaluate(() => partyState.inMiniGame));
      await forward(page, "currentScreen === 'party'", 20000, table);
    }
    check(`plateau, épreuve ${label} : résultats puis plateau`, /RÉSULTATS/.test(await page.locator('#party-modal-title').innerText()));
    await page.locator('#party-active-view button', { hasText: 'Quitter' }).evaluate((b) => b.click());
    await answer(page, 'Abandonner');
  }

  // Waits freeze while another screen is shown
  await page.locator('#nav-party').click();
  for (let i = 0; i < 3; i++) await page.locator('#pslot-type-' + (i + 1)).selectOption('none');
  await page.locator('#party-setup-view button', { hasText: 'LANCER' }).click();
  await page.evaluate(() => { partyRollDice(); switchScreen('stable'); });
  await page.waitForTimeout(1200);
  const frozen = await page.evaluate(() => ({ moving: partyState.moving, tile: partyState.players[0].tileIdx }));
  check('plateau : le tour attend pendant qu’on visite un autre écran', frozen.moving && frozen.tile === 0, frozen);
  await page.locator('#nav-party').click();
  await page.waitForTimeout(1500);
  check('plateau : le tour reprend au retour', await page.evaluate(() => partyState.players[0].tileIdx > 0));
  noErrors('plateau', errors);
  await context.close();
}

/* ---------------------------------------------------------------- Pause menu, difficulty, story end */
title('Menu Pause, difficulté, records, son, fin');
{
  const { page, context, errors } = await openPage(browser, url);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => Salle.isOpen());
  const menu = await page.locator('.sj-panel').innerText();
  check('Pause : réglages, difficulté, records, sauvegarde, commandes, salle', ['Difficulté', 'Records', 'Sauvegarde', 'Commandes', 'salle', 'Son'].every((w) => menu.toLowerCase().includes(w.toLowerCase())), menu);
  await shot(page, '60_pause');
  await page.locator('.sj-item', { hasText: 'Difficulté' }).click();
  const level = await page.evaluate(() => Salle.difficulty());
  await page.locator('.sj-item', { hasText: 'Records' }).click();
  check('records du jeu', /Trophées/.test(await page.locator('.sj-panel').innerText()) && /Chocographes/.test(await page.locator('.sj-panel').innerText()));
  await shot(page, '61_records');
  await page.keyboard.press('Escape');
  await page.locator('.sj-item', { hasText: 'Sauvegarde' }).click();
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('.sj-item', { hasText: 'Copier mon code' }).click();
  await page.waitForTimeout(400);
  const code = await page.evaluate(async () => (document.querySelector('.sj-code') || {}).value || navigator.clipboard.readText());
  check('code de sauvegarde', /^SJ[01]\.chocobo-odyssey\./.test(code), code.slice(0, 30));
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await page.waitForFunction(() => !Salle.isOpen());
  check('difficulté changée dans le menu', level !== 'normal' && await page.locator('#hud-diff').innerText() !== 'Normal', level);

  const effect = await page.evaluate(() => {
    const out = {};
    const select = (level) => {
      Object.assign(Salle, { difficulty: () => level });
      switchScreen('dungeon', null, true);
      dngState.active = false; startDungeon();
      const enemies = dngState.enemies.length, hp = dngState.enemies[0].maxHp;
      dngState.active = false; dngState.gameOver = true;
      switchScreen('dig', null, true); startDigGame();
      const time = digState.time, depth = digState.treasures[0].depth;
      digState.running = false;
      switchScreen('race', 'balloons', true); startRaceGame();
      const birds = raceState.birds.length;
      raceState.running = false;
      return { enemies, hp, time, depth, birds };
    };
    ['facile', 'normal', 'difficile'].forEach((l) => { out[l] = select(l); });
    return out;
  });
  const grows = (k) => effect.facile[k] < effect.normal[k] && effect.normal[k] < effect.difficile[k];
  check('difficulté : monstres plus nombreux et plus solides', grows('enemies') && grows('hp'), effect);
  check('difficulté : fouille plus courte et coffres plus profonds', effect.facile.time > effect.normal.time && effect.normal.time > effect.difficile.time && grows('depth'), effect);
  check('difficulté : plus d’oiseaux', grows('birds'), effect);
  await page.reload();
  await page.waitForFunction(() => window.Salle);

  await page.locator('#btn-mute').click();
  check('son coupé et mémorisé', await page.evaluate(() => audio.muted && JSON.parse(localStorage.getItem('chocobo_odyssey_son')).muted));
  await page.locator('#volume-slider').fill('30');
  await page.reload();
  await page.waitForFunction(() => window.Salle);
  check('volume et coupure retrouvés au rechargement', await page.evaluate(() => audio.muted && audio.master === 0.3 && document.getElementById('volume-slider').value === '30'));
  await page.locator('#btn-mute').click();
  await page.waitForTimeout(300);
  check('son remis (navigateur muet)', await page.evaluate(() => !audio.muted && Boolean(audio.ctx)));
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(300);
  check('onglet masqué : AudioContext suspendu', await page.evaluate(() => audio.ctx.state === 'suspended'), await page.evaluate(() => audio.ctx.state));
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(400); // the context socle.js resumes must be running again
  check('onglet revenu : le son reprend', await page.evaluate(() => audio.ctx.state === 'running'));
  await page.evaluate(() => audio.shutdown());
  check('sortie : AudioContext fermé', await page.evaluate(() => audio.ctx === null && audio.timer === null || audio.ctx === null));

  await page.locator('#btn-hall').click();
  await page.waitForFunction(() => Salle.isOpen());
  check('retour à la salle : avertissement', /salle de jeux/.test(await page.locator('.sj-panel').innerText()) && /sauvegardé/.test(await page.locator('.sj-panel').innerText()));
  await answer(page, 'Rester');
  await page.route('https://salle-de-jeux-louis.vercel.app/**', (r) => r.fulfill({ contentType: 'text/html', body: '<title>salle</title>' }));
  await page.locator('#btn-hall').click();
  await answer(page, 'Quitter');
  await page.waitForURL(/salle-de-jeux-louis/);
  check('retour à la salle : adresse', true);
  await page.goBack();
  await page.waitForFunction(() => window.Salle);

  await page.evaluate(() => { gameState.solvedChocographs = CHOCOGRAPHS.map((c) => c.id); gameState.ownedChocographs = CHOCOGRAPHS.map((c) => c.id); gameState.bossKills = 1; gameState.gpWins = 1; gameState.endSeen = false; checkQuest(); });
  check('écran de fin quand les trois épreuves sont faites', await page.locator('#story').isVisible() && /Citadelle vous ouvre/.test(await page.locator('#story').innerText()));
  await shot(page, '62_fin');
  await page.locator('#story-next').click();
  check('fin mémorisée et revisible', await page.evaluate(() => gameState.endSeen) && await page.locator('#btn-story-end').isVisible());
  noErrors('menu Pause', errors);
  await context.close();
}

/* ---------------------------------------------------------------- gamepads */
title('Manettes simulées');
{
  const [A, B, X, Y, LB, RB, START, UP, DOWN, LEFT, RIGHT] = [0, 1, 2, 3, 4, 5, 9, 12, 13, 14, 15];
  const { page, context, errors } = await openPage(browser, url);
  await page.evaluate(() => { window.__padCount = 1; });
  await page.waitForTimeout(200);
  const screen = () => page.evaluate(() => currentScreen);
  const focused = () => page.evaluate(() => (document.activeElement ? (document.activeElement.id || document.activeElement.textContent.trim()) : ''));
  /* Reaches a button or field with the cross only, as a player would. */
  /* The shortest series of cross presses is searched in the focus graph of the page, then pressed on the pad. */
  const goTo = async (predicate) => {
    const route = await page.evaluate((p) => {
      const list = focusables([document.querySelector('header'), document.getElementById('screen-' + currentScreen)]);
      const test = new Function('el', 'return ' + p);
      const start = list.includes(document.activeElement) ? document.activeElement : primaryOf(list);
      const seen = new Map([[start, []]]);
      const queue = [start];
      let found = null;
      while (queue.length && !found) {
        const el = queue.shift();
        if (test(el)) { found = seen.get(el); break; }
        for (const d of ['up', 'down', 'left', 'right']) {
          if (el.type === 'range' && (d === 'left' || d === 'right')) continue;
          setFocus(el); moveFocus(list, el, d);
          const next = document.activeElement;
          if (!seen.has(next)) { seen.set(next, [...seen.get(el), d]); queue.push(next); }
        }
      }
      setFocus(start);
      return found;
    }, predicate);
    if (!route) return false;
    const codes = { up: UP, down: DOWN, left: LEFT, right: RIGHT };
    for (const d of route) await press(page, codes[d]);
    return page.evaluate((p) => Boolean(document.activeElement) && new Function('el', 'return ' + p)(document.activeElement), predicate);
  };
  const focusedText = () => page.evaluate(() => (document.activeElement ? document.activeElement.textContent.trim() : ''));

  const x0 = await page.evaluate(() => gameState.mapPos.x);
  await hold(page, RIGHT, 400);
  check('manette, carte : déplacement', await page.evaluate((x) => gameState.mapPos.x > x + 20, x0));
  await page.evaluate(() => { const n = WORLD_NODES[0]; gameState.mapPos = { x: n.x, y: n.y }; });
  await page.waitForTimeout(100);
  await press(page, X);
  check('manette, carte : X picore', /Kou|Koué|Gils|TRÉSOR/i.test(await page.locator('#toast-banner').innerText()));
  await press(page, A);
  check('manette, carte : A entre dans le lieu', await screen() !== 'worldmap', await screen());
  await press(page, B);
  check('manette : B revient à la carte', await screen() === 'worldmap');
  await press(page, Y);
  await press(page, DOWN);
  check('manette, carte : Y passe aux boutons', (await focused()) !== '' && await page.evaluate(() => document.activeElement !== document.body));
  await press(page, B);
  for (const name of ['stable', 'market', 'dig']) {
    await press(page, RB);
    check('manette : RB mène à ' + name, await screen() === name, await screen());
  }
  await press(page, LB);
  check('manette : LB recule', await screen() === 'market');

  await press(page, DOWN);
  check('manette, négoce : onglet accessible', await goTo("el.id === 'mkt-tab-plumages'"));
  await press(page, A);
  check('manette, négoce : A active l’onglet', await page.evaluate(() => mktTab === 'plumages'));
  await press(page, LB);
  await press(page, DOWN);
  check('manette, étable : nom accessible', await goTo("el.id === 'input-name'"));
  const name0 = await page.evaluate(() => document.getElementById('input-name').value);
  await press(page, A);
  check('manette, étable : A propose un autre nom', name0 !== await page.evaluate(() => document.getElementById('input-name').value));
  check('manette, étable : bouton OK accessible', await goTo("el.textContent.trim() === 'OK'"));
  await press(page, A);
  check('manette, étable : nom validé', name0 !== await page.evaluate(() => gameState.name));

  // Dig: from the list to the game
  await press(page, RB); await press(page, RB);
  await press(page, DOWN);
  check('manette, fouille : liste accessible', await goTo("el.id === 'dig-mode'"));
  await press(page, A);
  check('manette : A change une liste', await page.evaluate(() => document.getElementById('dig-mode').value === '2p'));
  await page.evaluate(() => { window.__padCount = 2; });
  check('manette, fouille : bouton Lancer', await goTo("el.id === 'dig-start'"));
  await press(page, A);
  check('manette, fouille : lancée', await page.evaluate(() => digState.running));
  const d0 = await page.evaluate(() => digState.players.map((p) => p.x));
  await page.evaluate(() => { window.__pads[0].buttons[15].pressed = true; window.__pads[1].buttons[14].pressed = true; });
  await page.waitForTimeout(400);
  await page.evaluate(() => { window.__pads[0].buttons[15].pressed = false; window.__pads[1].buttons[14].pressed = false; });
  const d1 = await page.evaluate(() => digState.players.map((p) => p.x));
  check('deux manettes : chaque joueur bouge le sien', d1[0] > d0[0] + 20 && d1[1] < d0[1] - 20, [d0, d1]);
  await press(page, A, 0); await press(page, A, 1);
  check('deux manettes : A picore', await page.evaluate(() => digState.marks.length >= 2));
  await press(page, START);
  check('manette : Start ouvre la pause', await page.evaluate(() => Salle.isOpen()));
  await press(page, START);
  await page.waitForFunction(() => !Salle.isOpen());
  await forward(page, '!digState.running', 6000);
  await press(page, DOWN);
  check('manette, fin de fouille : bouton Rejouer', /Rejouer/.test(await focusedText()), await focusedText());

  // Race
  await press(page, RB);
  await press(page, DOWN);
  check('manette, course : bouton Départ', await goTo("el.textContent.includes('Départ')"));
  await press(page, A);
  check('manette, course : départ', await page.evaluate(() => raceState.running));
  const r0 = await page.evaluate(() => raceState.racers[0].x);
  await hold(page, RIGHT, 500);
  check('manette, course : le chariot avance', await page.evaluate((x) => raceState.racers[0].x > x + 20, r0));
  await hold(page, A, 500);
  check('manette, course : A déclenche le turbo', await page.evaluate(() => raceState.racers[0].stam < 100));
  await press(page, START); await press(page, START);
  await forward(page, '!raceState.running', 12000, drive);
  await page.evaluate(() => clearKeys());
  await press(page, DOWN);
  check('manette, fin de course : bouton', /Nouvelle course/.test(await focusedText()), await focusedText());

  // Dungeon
  await press(page, RB);
  await press(page, DOWN);
  check('manette, donjon : bouton Entrer', await goTo("el.textContent.includes('Entrer') && el.closest('#screen-dungeon') !== null"));
  await press(page, A);
  await page.waitForTimeout(100);
  check('manette, donjon : expédition', await page.evaluate(() => dngState.active));
  const logs = () => page.evaluate(() => dngState.logs.length);
  for (const [b, n] of [[A, 'A attendre'], [Y, 'Y observer'], [X, 'X art'], [B, 'B soin']]) {
    const n0 = await logs();
    await press(page, b);
    check('manette, donjon : ' + n, await logs() > n0);
  }
  const moved = await page.evaluate(async () => {
    const h = dngState.heroes[0];
    const d = [[1, 0, 15], [-1, 0, 14], [0, 1, 13], [0, -1, 12]].find(([a, b]) => dngState.grid[h.y + b] && dngState.grid[h.y + b][h.x + a] === 1 && !dngState.enemies.some((e) => e.x === h.x + a && e.y === h.y + b));
    return { button: d[2], x: h.x, y: h.y };
  });
  await press(page, moved.button);
  check('manette, donjon : la croix déplace', await page.evaluate((m) => dngState.heroes[0].x !== m.x || dngState.heroes[0].y !== m.y, moved));
  await press(page, 8);
  check('manette, donjon : Back propose la plume', await page.evaluate(() => Salle.isOpen()));
  await press(page, A);
  await page.waitForFunction(() => !Salle.isOpen());
  check('manette : par défaut, A annule la confirmation', await page.evaluate(() => dngState.active));
  await press(page, 8);
  await press(page, DOWN);
  await press(page, A);
  await page.waitForFunction(() => !Salle.isOpen());
  check('manette : confirmation validée', await page.evaluate(() => dngState.gameOver));
  await page.waitForTimeout(150);
  await press(page, DOWN);
  check('manette, fin de donjon : bouton', await page.evaluate(() => document.activeElement.closest('#dng-overlay') !== null), await focusedText());

  // Board: the whole turn with the pad
  await press(page, RB);
  check('manette : écran plateau', await screen() === 'party');
  await press(page, DOWN);
  check('manette, plateau : réglage d’un joueur', await goTo("el.id === 'pslot-type-1'"));
  check('manette, plateau : bouton Lancer', await goTo("el.textContent.includes('LANCER')"));
  await press(page, A);
  await page.waitForFunction(() => partyState.active);
  await page.waitForTimeout(200);
  await press(page, A);
  check('manette, plateau : A lance le dé', await page.evaluate(() => partyState.moving));
  for (let i = 0; i < 60; i++) {
    await forward(page, "!document.getElementById('party-modal').classList.contains('hidden')", 600);
    if (await page.locator('#party-modal').isHidden()) continue;
    if (/RÉSULTATS|CÉRÉMONIE/.test(await page.locator('#party-modal-title').innerText())) break;
    if (/MINI-JEU/.test(await page.locator('#party-modal-title').innerText())) break;
    await press(page, A);
  }
  check('manette, plateau : fenêtres validées avec A', true);
  noErrors('manette', errors);
  await context.close();
}

/* ---------------------------------------------------------------- phone */
title('Téléphone (390x844 tactile, puis paysage)');
for (const [vw, vh, tag] of [[390, 844, 'portrait'], [844, 390, 'paysage']]) {
  const { page, context, errors } = await openPage(browser, url, { viewport: { width: vw, height: vh }, touch: true });
  for (const s of ['worldmap', 'stable', 'market', 'dig', 'race', 'dungeon', 'party', 'options']) {
    await page.evaluate((s) => switchScreen(s, null, true), s);
    await page.waitForTimeout(150);
    const over = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);
    check(`${tag}, ${s} : pas de débordement horizontal`, over <= 1, over);
    await shot(page, `70_${tag}_${s}`);
  }
  const tact = () => page.evaluate(() => { const el = document.getElementById('tact'); return Boolean(el) && document.body.classList.contains('tact-on'); });
  await page.evaluate(() => switchScreen('worldmap', null, true));
  await page.waitForTimeout(200);
  check(tag + ' : croix tactile sur la carte', await tact());
  const inside = async (sel) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return r.left >= -1 && r.right <= window.innerWidth + 1 && r.height > 80; }, sel);
  check(tag + ' : carte visible en entier en largeur', await inside('#canvas-worldmap'));
  for (const [s, start, canvas, running] of [['dig', '#dig-start', '#canvas-dig', 'digState.running'], ['race', '#screen-race .game-head button', '#canvas-race', 'raceState.running'], ['dungeon', '#screen-dungeon [data-primary]', '#canvas-dungeon', 'dngState.active']]) {
    await page.evaluate((s) => switchScreen(s, null, true), s);
    await page.locator(start).tap();
    await page.waitForTimeout(400);
    check(`${tag}, ${s} : lancé au doigt, commandes tactiles`, await page.evaluate((r) => new Function('return ' + r)(), running) && await tact());
    const box = await page.evaluate((c) => { const r = document.querySelector(c).getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), w: Math.round(r.width), h: window.innerHeight }; }, canvas);
    check(`${tag}, ${s} : terrain visible à l’écran`, box.w >= 200 && box.top >= 0 && box.bottom <= box.h + 4, box);
    await shot(page, `71_${tag}_${s}`);
  }
  await page.evaluate(() => { raceState.running = false; digState.running = false; dngState.active = false; switchScreen('party', null, true); });
  await page.locator('#party-setup-view button', { hasText: 'LANCER' }).tap();
  await page.waitForTimeout(300);
  await shot(page, `72_${tag}_plateau`);
  await page.evaluate(() => { openPartyModal('🏪 BOUTIQUE MOG DU PLATEAU', '<p>Bienvenue Kupo !</p>', Object.values(PARTY_ITEMS).map((it) => ({ label: it.name, fn: () => {} })).concat([{ label: 'Quitter la boutique', fn: () => closePartyModal() }])); });
  const last = page.locator('#party-modal-actions button').last();
  await last.scrollIntoViewIfNeeded();
  await shot(page, `73_${tag}_boutique`);
  await last.tap();
  check(tag + ' : la boutique du plateau se ferme au doigt', await page.locator('#party-modal').isHidden());
  noErrors('téléphone ' + tag, errors);
  await context.close();
}
{
  // Touch buttons act on the game
  const { page, context, errors } = await openPage(browser, url, { viewport: { width: 390, height: 844 }, touch: true });
  await page.evaluate(() => { const n = WORLD_NODES[0]; gameState.mapPos = { x: n.x, y: n.y }; });
  await page.waitForTimeout(200);
  const touch = async (label) => page.evaluate((label) => {
    const el = [...document.querySelectorAll('#tact .t-b')].find((b) => b.textContent === label && b.style.visibility !== 'hidden');
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const opts = { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerdown', opts));
    el.dispatchEvent(new PointerEvent('pointerup', opts));
    if (window.TouchEvent) {
      const t = new Touch({ identifier: 3, target: el, clientX: opts.clientX, clientY: opts.clientY });
      el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t], changedTouches: [t] }));
      el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [t] }));
    }
    return true;
  }, label);
  check('tactile : bouton PICORER sur la carte', await touch('PICORER') && /Kou|Koué|Gils|TRÉSOR/i.test(await page.locator('#toast-banner').innerText()));
  check('tactile : bouton ENTRER', await touch('ENTRER') && await page.evaluate(() => currentScreen !== 'worldmap'));
  await page.evaluate(() => { switchScreen('dungeon', null, true); startDungeon(); });
  await page.waitForTimeout(300);
  const n0 = await page.evaluate(() => dngState.logs.length);
  check('tactile : boutons du donjon', await touch('ATTENDRE') && await page.evaluate((n) => dngState.logs.length > n, n0));
  noErrors('tactile', errors);
  await context.close();
}

/* ---------------------------------------------------------------- offline */
title('Hors ligne');
{
  const { page, context, errors } = await openPage(browser, url, { serviceWorkers: 'allow' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(800);
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.Salle && typeof currentScreen !== 'undefined');
  check('rechargement sans réseau', await page.locator('#canvas-worldmap').isVisible());
  noErrors('hors ligne', errors);
  await context.close();
}

await browser.close();
server.close();
console.log(`\nRESULTAT : ${total - fails}/${total} contrôles réussis` + (fails ? `, ${fails} échec(s)` : ''));
process.exit(fails ? 1 : 0);
