/*
 * Takes the nine presentation pictures of the game (1280x720 PNG), silently, in an invisible browser.
 * Usage: node outils/captures.mjs [output folder]   then   bash outils/vers_portail.sh [folder]
 */
import fs from 'fs';
import path from 'path';
import { root, startServer, launch, openPage } from './base.mjs';

const out = path.resolve(process.argv[2] || path.join(root, '.tmp', 'photos'));
fs.mkdirSync(out, { recursive: true });

// The headless browser has no emoji font: borrow the one of the system, for the pictures only.
const emoji = '/mnt/c/Windows/Fonts/seguiemj.ttf';
if (fs.existsSync(emoji)) {
  const dir = path.join(out, 'fonts');
  fs.mkdirSync(dir, { recursive: true });
  // the Windows file is read-only: copy it once
  if (!fs.existsSync(path.join(dir, 'emoji.ttf'))) fs.copyFileSync(emoji, path.join(dir, 'emoji.ttf'));
  const conf = path.join(out, 'fonts.conf');
  fs.writeFileSync(conf, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><include ignore_missing="yes">/etc/fonts/fonts.conf</include><dir>${dir}</dir><cachedir>${path.join(out, 'fccache')}</cachedir></fontconfig>`);
  process.env.FONTCONFIG_FILE = conf;
}

const profile = {
  name: 'Boko', storySeen: true, gils: 2450, trophies: 4, partyStarsTotal: 6, plumage: 'yellow', cart: 'royal',
  unlockedCarts: ['sulky', 'royal', 'magitek'], unlockedPlumages: ['yellow', 'blue', 'green', 'black']
};
const DRIVE = `
  const sets = [['KeyW', 'KeyS', 'KeyA', 'KeyD'], ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']];
  raceState.racers.filter(r => r.isHuman && !r.finished).forEach(r => {
    const w = raceState.waypoints[r.wp], k = sets[r.slot];
    keys[k[0]] = w.y < r.y - 12; keys[k[1]] = w.y > r.y + 12; keys[k[2]] = w.x < r.x - 12; keys[k[3]] = w.x > r.x + 12;
  });`;

const { server, url } = await startServer();
const browser = await launch();
const { page, errors } = await openPage(browser, url, { storage: { arcade_chocobo_odyssey_save: JSON.stringify(profile) } });

// Room under the page so that any screen can be scrolled to the top of the window.
await page.addStyleTag({ content: 'body { padding-bottom: 300px !important; }' });
const wait = (ms = 350) => page.waitForTimeout(ms);
const go = (screen) => page.evaluate((s) => switchScreen(s, null, true), screen);
/* Puts the top of the current screen (or its title) at the top of the window. */
const frame = (sel) => page.evaluate((sel) => {
  const el = document.querySelector(sel);
  window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - 8);
}, sel);
const shot = async (n) => {
  await page.evaluate(() => { document.getElementById('toast')?.classList.add('hidden'); });
  await page.screenshot({ path: path.join(out, `${n}.png`) });
};
/* Runs the game forward without waiting for the screen. */
const run = (frames, code = '') => page.evaluate(({ frames, code }) => {
  const step = new Function(code);
  for (let i = 0; i < frames; i++) { step(); tickGames(1 / 60); }
}, { frames, code });

// 1. World map
await go('worldmap');
await wait();
await shot(1);

// 2. Stable
await go('stable');
await wait();
await shot(2);

// 3. Grand Prix, two players
await go('race');
await page.locator('#race-type').selectOption('gp');
await page.locator('#race-players').selectOption('2p');
await page.locator('#screen-race button', { hasText: 'Départ' }).click();
await run(250, DRIVE);
await frame('#screen-race');
await shot(3);

// 4. Balloon slalom
await page.evaluate(() => { raceState.running = false; clearKeys(); });
await page.locator('#race-type').selectOption('balloons');
await page.locator('#race-players').selectOption('1p');
await page.locator('#screen-race button', { hasText: 'Départ' }).click();
await run(150, `keys.KeyS = raceState.elapsed > 0.4 && raceState.elapsed < 1.1; keys.KeyD = true;`);
await frame('#screen-race');
await shot(4);
await page.evaluate(() => { raceState.running = false; clearKeys(); });

// 5. Digging, two players, a few holes and two chests found
await go('dig');
await page.locator('#dig-mode').selectOption('2p');
await page.locator('#dig-start').click();
await page.evaluate(() => {
  const [a, b] = digState.players;
  const peck = (i, x, y) => { const p = digState.players[i]; p.x = x; p.y = y; p.cool = 0; digAction(i); };
  [[100, 110], [190, 150], [290, 300], [560, 120], [640, 330]].forEach(([x, y], k) => peck(k % 2, x, y));
  digState.treasures.slice(0, 2).forEach((t, i) => { t.depth = 1; peck(i, t.gx * 64 + 32, t.gy * 64 + 32); });
  const t = digState.treasures.find((q) => !q.found);
  a.x = t.gx * 64 + 32; a.y = t.gy * 64 + 32; a.cool = 0; digAction(0);
  b.x = a.x > 384 ? a.x - 190 : a.x + 190; b.y = a.y > 240 ? a.y - 90 : a.y + 90; b.cool = 0; digAction(1);
  digState.time = 38.4;
  document.getElementById('dig-timer').textContent = '38.4s';
  drawDig();
});
await frame('#screen-dig');
await shot(5);
await page.evaluate(() => { digState.running = false; });

// 6. Dungeon, partly explored
await go('dungeon');
await page.locator('#dng-mode').selectOption('2p');
await page.locator('#screen-dungeon [data-primary]').click();
await wait(200);
// the two heroes go from monster to monster and fight
for (let i = 0; i < 30; i++) {
  await page.evaluate(() => {
    const h = dngState.heroes[dngState.turnIdx];
    if (!h || !dngState.active) return;
    dngState.heroes.forEach((x) => { x.hp = x.maxHp; });
    const targets = new Set(dngState.enemies.filter((e) => e.hp > 0 && !e.isBoss).map((e) => e.x + ',' + e.y));
    const stairs = dngState.stairs.x + ',' + dngState.stairs.y;
    const prev = new Map([[h.x + ',' + h.y, null]]);
    const queue = [[h.x, h.y]];
    let found = null;
    while (queue.length && !found) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = x + dx, ny = y + dy, key = nx + ',' + ny;
        if (!dngState.grid[ny] || dngState.grid[ny][nx] !== 1 || prev.has(key) || key === stairs) continue;
        prev.set(key, [x, y]);
        if (targets.has(key)) { found = [nx, ny]; break; }
        queue.push([nx, ny]);
      }
    }
    if (!found) { dngMove(0, 0); return; }
    let step = found;
    while (prev.get(step.join(',')) && prev.get(step.join(',')).join(',') !== h.x + ',' + h.y) step = prev.get(step.join(','));
    dngMove(Math.sign(step[0] - h.x), Math.sign(step[1] - h.y));
  });
  await wait(30);
}
await frame('#screen-dungeon');
await wait(300);
await shot(6);
await page.evaluate(() => { dngState.active = false; });

// 7. Party board, a game in progress
await go('party');
await page.locator('#party-setup-view button', { hasText: 'LANCER' }).click();
await page.evaluate(() => {
  [3, 9, 16, 27].forEach((t, i) => { const p = partyState.players[i]; p.tileIdx = t; p.gils = [42, 27, 33, 18][i]; p.stars = [2, 1, 1, 0][i]; });
  partyState.turn = 6;
  document.getElementById('party-turn-counter') && (document.getElementById('party-turn-counter').textContent = '6');
  renderPartyUI();
});
await wait(500);
await frame('#screen-party');
await shot(7);
await page.evaluate(() => abortParty());

// 8. Market
await go('market');
await wait();
await shot(8);

// 9. Story of the end
await go('worldmap');
await page.evaluate(() => {
  gameState.solvedChocographs = CHOCOGRAPHS.map((c) => c.id);
  gameState.ownedChocographs = CHOCOGRAPHS.map((c) => c.id);
  gameState.bossKills = 1; gameState.gpWins = 1; gameState.endSeen = false;
  checkQuest();
});
await page.locator('#story').waitFor({ state: 'visible' });
await wait(600);
await shot(9);

await browser.close();
server.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('9 images dans ' + out);
