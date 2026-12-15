#!/usr/bin/env node
/*
 * Draws the share banner (img/partage.jpg, 1200x630) with the game's own art: chocobos, chariots and palette.
 * Usage: node outils/banniere.mjs
 */
import fs from 'fs';
import path from 'path';
import { root, startServer, launch, openPage } from './base.mjs';

const { server, url } = await startServer();
const browser = await launch();
const { page, errors } = await openPage(browser, url, { viewport: { width: 1200, height: 630 } });
const data = await page.evaluate(() => {
  const cv = document.createElement('canvas');
  cv.width = 1200; cv.height = 630;
  const c = cv.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, '#0a1433'); sky.addColorStop(0.7, '#1b3678'); sky.addColorStop(1, '#b45309');
  c.fillStyle = sky; c.fillRect(0, 0, 1200, 630);
  c.fillStyle = '#fef08a';
  for (let i = 0; i < 70; i++) c.fillRect((i * 173) % 1200, (i * 97) % 300, 3, 3);
  // The Citadel on its hill
  c.fillStyle = '#14100c';
  c.beginPath(); c.moveTo(640, 480); c.quadraticCurveTo(900, 320, 1200, 400); c.lineTo(1200, 480); c.fill();
  [[870, 270, 70, 150], [950, 210, 90, 200], [1050, 280, 70, 130]].forEach(([x, y, w, h]) => {
    c.fillRect(x, y, w, h);
    for (let k = 0; k < w; k += 24) c.fillRect(x + k, y - 14, 14, 16);
  });
  c.fillRect(993, 150, 5, 50);
  c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(998, 150); c.lineTo(1040, 162); c.lineTo(998, 176); c.fill();
  c.fillStyle = '#f7c948';
  [[895, 320], [985, 260], [985, 320], [1075, 330]].forEach(([x, y]) => c.fillRect(x, y, 14, 24));
  // Meadow and road
  c.fillStyle = '#15803d'; c.fillRect(0, 470, 1200, 160);
  c.fillStyle = '#d97706'; c.fillRect(0, 540, 1200, 46);
  drawChocobo(c, 205, 535, { plumageId: 'blue', cartId: 'magitek', dir: 1, frame: 4, scale: 4 });
  drawChocobo(c, 1005, 540, { plumageId: 'green', cartId: 'royal', dir: 1, frame: 11, scale: 3.6 });
  drawChocobo(c, 700, 525, { plumageId: 'yellow', cartId: 'sulky', dir: 1, frame: 9, scale: 7.4 });
  // Title
  c.textAlign = 'left';
  c.lineJoin = 'round';
  c.font = 'bold 96px Georgia, serif';
  c.lineWidth = 12; c.strokeStyle = '#14100c';
  c.strokeText('Chocobo Odyssey', 60, 130);
  c.fillStyle = '#f7c948'; c.fillText('Chocobo Odyssey', 60, 130);
  c.font = 'italic 32px Georgia, serif';
  c.lineWidth = 7;
  const lines = ['Élevage, trésors, courses, donjon', 'et plateau jusqu’à quatre joueurs'];
  lines.forEach((t, i) => { c.strokeText(t, 64, 196 + i * 44); c.fillStyle = '#f4ebd9'; c.fillText(t, 64, 196 + i * 44); });
  c.strokeStyle = '#f7c948'; c.lineWidth = 8; c.strokeRect(14, 14, 1172, 602);
  return cv.toDataURL('image/jpeg', 0.9);
});
fs.mkdirSync(path.join(root, 'img'), { recursive: true });
fs.writeFileSync(path.join(root, 'img/partage.jpg'), Buffer.from(data.split(',')[1], 'base64'));
await browser.close();
server.close();
console.log(errors.length ? 'ERREURS ' + errors.join(' | ') : 'img/partage.jpg écrit');
