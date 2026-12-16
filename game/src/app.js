// The Velvet Grand Hotel — shell: HUD, map, input, magnifier, overlays.
// 12 scenes · 120 differences · 4 modes. All art is procedural canvas.

import { SCENES, PANEL_W, PANEL_H, TOTAL_DIFFS } from './data.js';
import { drawScene } from './paint.js';
import {
  MODES, newRun, clickAt, useHint, tick, remaining, starsFor,
  marathonNext, totalScore, formatTime,
} from './engine.js';
import { sound } from './audio.js';

const W = 1280, H = 720;
const LX = 18, RX = 682, PY = 96;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const GOLD = '#e3b959', CREAM = '#f6ecd8', PLUM = '#241226', PLUM2 = '#3a1d3e';

let screen = 'map';
let selectedMode = 'classic';
let run = null;
let foundOrder = [];
let panelImgs = [null, null];
let thumbs = [];
let buttons = [];
let cards = [];
let mouse = { x: -99, y: -99 };
let magnifier = false;
let hintDiff = null, hintUntil = 0;
let shake = { panel: -1, until: 0 };
let missFlash = null;
let floats = [];
let message = 'Pick a room, pick a mode — then find all ten differences.';
let reticle = { panel: 0, x: 290, y: 215, show: false };
const starsByScene = new Map();
let lastTs = 0;

const now = () => (SHOT ? 4000 : performance.now());

function announce(text) { if (statusEl) statusEl.textContent = text; }

function makePanel(scene, altered) {
  const cv = document.createElement('canvas');
  cv.width = PANEL_W; cv.height = PANEL_H;
  drawScene(cv.getContext('2d'), scene, altered);
  return cv;
}

function buildThumbs() {
  thumbs = SCENES.map((scene) => {
    const cv = document.createElement('canvas');
    cv.width = 174; cv.height = 129;
    const c = cv.getContext('2d');
    c.scale(174 / PANEL_W, 129 / PANEL_H);
    drawScene(c, scene, false);
    return cv;
  });
}

function startScene(index, mode) {
  run = newRun(mode, index);
  foundOrder = [];
  hintDiff = null;
  magnifier = false;
  floats = [];
  const scene = SCENES[index];
  panelImgs = [makePanel(scene, false), makePanel(scene, true)];
  screen = 'play';
  reticle = { panel: 0, x: 290, y: 215, show: false };
  message = `${scene.name} — ${scene.sub}. Find 10 differences.`;
  announce(message);
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function text(str, x, y, size, col, align = 'left', weight = 'bold', font = 'Georgia, serif') {
  ctx.fillStyle = col;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function fitText(str, x, y, size, col, maxW, align = 'left') {
  ctx.font = `bold ${size}px Georgia, serif`;
  let s = str;
  while (ctx.measureText(s).width > maxW && s.length > 4) s = s.slice(0, -2);
  if (s !== str) s = s.trimEnd() + '…';
  text(s, x, y, size, col, align);
}

function drawButton(x, y, w, h, label, action, opts = {}) {
  const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = opts.active ? GOLD : hover && !opts.disabled ? '#54305c' : PLUM2;
  ctx.fill();
  ctx.strokeStyle = opts.active ? '#fff0c9' : 'rgba(227,185,89,0.65)';
  ctx.lineWidth = opts.active ? 2.4 : 1.4;
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 16,
    opts.disabled ? 'rgba(246,236,216,0.4)' : opts.active ? PLUM : CREAM, 'center');
  if (!opts.disabled) buttons.push({ x, y, w, h, action });
}

function backdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2e1733'); g.addColorStop(0.55, PLUM); g.addColorStop(1, '#180b1c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // damask speckle
  ctx.fillStyle = 'rgba(227,185,89,0.07)';
  for (let x = 24; x < W; x += 48) {
    for (let y = 24; y < H; y += 48) {
      const ox = ((y / 48) % 2) * 24;
      ctx.beginPath();
      ctx.moveTo(x + ox, y - 7); ctx.lineTo(x + ox + 5, y); ctx.lineTo(x + ox, y + 7); ctx.lineTo(x + ox - 5, y);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(227,185,89,0.5)'; ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, W - 12, H - 12);
}

function starShape(x, y, r, col) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rad = i % 2 ? r * 0.46 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill();
}

// ---------------- map screen ----------------
function drawMap() {
  backdrop();
  text('THE VELVET GRAND HOTEL', W / 2, 42, 40, GOLD, 'center');
  text('12 scenes  ·  120 differences  ·  4 modes  —  a spot-the-difference anthology', W / 2, 76, 18, CREAM, 'center', 'normal');
  // mode pills
  const mw = 238, gap = 14, totalW = mw * 4 + gap * 3, x0 = (W - totalW) / 2;
  MODES.forEach((m, i) => {
    const x = x0 + i * (mw + gap);
    const active = selectedMode === m.id;
    drawButton(x, 96, mw, 52, '', () => { selectedMode = m.id; sound.click(); }, { active });
    text(m.name.toUpperCase(), x + mw / 2, 114, 19, active ? PLUM : GOLD, 'center');
    text(m.blurb, x + mw / 2, 136, 12.5, active ? '#5c4030' : 'rgba(246,236,216,0.8)', 'center', 'normal', 'Verdana, sans-serif');
  });
  // scene cards
  cards = [];
  const cw = 304, ch = 132, gx = 14, gy = 12;
  const cx0 = (W - (cw * 4 + gx * 3)) / 2, cy0 = 164;
  SCENES.forEach((scene, i) => {
    const x = cx0 + (i % 4) * (cw + gx);
    const y = cy0 + Math.floor(i / 4) * (ch + gy);
    const hover = mouse.x >= x && mouse.x <= x + cw && mouse.y >= y && mouse.y <= y + ch;
    rr(ctx, x, y, cw, ch, 12);
    ctx.fillStyle = hover ? '#46254e' : PLUM2; ctx.fill();
    ctx.strokeStyle = hover ? GOLD : 'rgba(227,185,89,0.45)';
    ctx.lineWidth = hover ? 2.6 : 1.4; ctx.stroke();
    ctx.save();
    rr(ctx, x + 8, y + 8, 150, 116, 8); ctx.clip();
    ctx.drawImage(thumbs[i], x + 8, y + 8, 150, 116);
    ctx.restore();
    ctx.strokeStyle = 'rgba(227,185,89,0.7)'; ctx.lineWidth = 1.6;
    rr(ctx, x + 8, y + 8, 150, 116, 8); ctx.stroke();
    text(`${i + 1}`, x + 24, y + 24, 15, GOLD, 'center');
    ctx.beginPath(); ctx.arc(x + 24, y + 24, 12, 0, Math.PI * 2);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; ctx.stroke();
    const tx = x + 168;
    // wrap the room name over two lines at most
    const words = scene.name.replace('The ', '').split(' ');
    let line1 = '', line2 = '';
    for (const w of words) {
      if ((line1 + ' ' + w).trim().length <= 13) line1 = (line1 + ' ' + w).trim();
      else line2 = (line2 + ' ' + w).trim();
    }
    text(line1, tx, y + 26, 19, CREAM);
    if (line2) text(line2, tx, y + 49, 19, CREAM);
    text('10 differences', tx, y + (line2 ? 74 : 56), 13, 'rgba(246,236,216,0.75)', 'left', 'normal', 'Verdana, sans-serif');
    const earned = starsByScene.get(i) || 0;
    for (let s = 0; s < 3; s++) starShape(tx + 13 + s * 30, y + ch - 24, 11, s < earned ? GOLD : 'rgba(246,236,216,0.22)');
    cards.push({ x, y, w: cw, h: ch, index: i });
  });
  const done = [...starsByScene.values()].filter((v) => v > 0).length;
  text(`Rooms completed: ${done} of 12   ·   Click a room to begin   ·   Keys 1–4 choose a mode`,
    W / 2, H - 26, 15, 'rgba(246,236,216,0.85)', 'center', 'normal', 'Verdana, sans-serif');
}

// ---------------- play screen ----------------
function drawPlay() {
  backdrop();
  const scene = SCENES[run.sceneIndex];
  const left = remaining(run);
  const found = run.found.size;

  // header: hotel + room (left), counter (centre), stats (right)
  text('THE VELVET GRAND HOTEL', 22, 24, 17, GOLD);
  fitText(`${run.sceneIndex + 1}. ${scene.name} — ${MODES.find((m) => m.id === run.mode).name}`,
    22, 52, 21, CREAM, 430);
  rr(ctx, 468, 10, 344, 68, 14);
  ctx.fillStyle = PLUM2; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  text(`${found} of 10 found`, 640, 32, 29, CREAM, 'center');
  text(left > 0 ? `${left} LEFT TO FIND` : 'ALL FOUND!', 640, 62, 17, GOLD, 'center');
  const timeStr = run.mode === 'zen' ? 'ZEN' : run.mode === 'blitz' ? formatTime(run.timeLeft) : formatTime(run.elapsed);
  const timeCol = run.mode === 'blitz' && run.timeLeft <= 15 ? '#ff8a7a' : CREAM;
  const stats = [
    ['SCORE', String(totalScore(run)), CREAM],
    [run.mode === 'blitz' ? 'TIME LEFT' : 'TIME', timeStr, timeCol],
    ['STREAK', run.streak > 1 ? `×${run.streak}` : '—', run.streak > 1 ? '#ffb347' : CREAM],
  ];
  stats.forEach(([label, value, col], i) => {
    const x = 836 + i * 144;
    rr(ctx, x, 10, 132, 68, 12);
    ctx.fillStyle = PLUM2; ctx.fill();
    ctx.strokeStyle = 'rgba(227,185,89,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(label, x + 66, 28, 12, 'rgba(246,236,216,0.7)', 'center', 'bold', 'Verdana, sans-serif');
    text(value, x + 66, 56, 26, col, 'center');
  });

  // panels
  const t = now();
  [LX, RX].forEach((px, panel) => {
    let ox = 0;
    if (shake.panel === panel && t < shake.until) ox = Math.sin(t / 18) * 5;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    rr(ctx, px + ox, PY, PANEL_W, PANEL_H, 10);
    ctx.fillStyle = '#000'; ctx.fill();
    ctx.restore();
    ctx.save();
    rr(ctx, px + ox, PY, PANEL_W, PANEL_H, 10); ctx.clip();
    ctx.drawImage(panelImgs[panel], px + ox, PY);
    ctx.restore();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4;
    rr(ctx, px + ox, PY, PANEL_W, PANEL_H, 10); ctx.stroke();
    // panel label chip
    const label = panel === 0 ? 'ORIGINAL' : 'ALTERED';
    rr(ctx, px + 12, PY + 10, 118, 28, 8);
    ctx.fillStyle = 'rgba(24,11,28,0.82)'; ctx.fill();
    ctx.strokeStyle = 'rgba(227,185,89,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(label, px + 71, PY + 25, 14, GOLD, 'center', 'bold', 'Verdana, sans-serif');
    // found markers: numbered rings on both panels
    foundOrder.forEach((id, i) => {
      const d = scene.diffs.find((dd) => dd.id === id);
      if (!d) return;
      const mx = px + d.x, my = PY + d.y;
      ctx.beginPath(); ctx.arc(mx, my, 27, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(24,11,28,0.85)'; ctx.lineWidth = 7; ctx.stroke();
      ctx.beginPath(); ctx.arc(mx, my, 27, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(mx + 21, my - 21, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#c22f4e'; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      text(String(i + 1), mx + 21, my - 20, 13, '#fff', 'center', 'bold', 'Verdana, sans-serif');
    });
    // hint glow
    if (hintDiff && t < hintUntil && !run.found.has(hintDiff.id)) {
      const pulse = 30 + Math.sin(t / 160) * 7;
      const hx = px + hintDiff.x, hy = PY + hintDiff.y;
      const g = ctx.createRadialGradient(hx, hy, 4, hx, hy, pulse + 26);
      g.addColorStop(0, 'rgba(255,240,180,0.0)');
      g.addColorStop(0.72, 'rgba(255,220,130,0.35)');
      g.addColorStop(1, 'rgba(255,220,130,0)');
      ctx.beginPath(); ctx.arc(hx, hy, pulse + 26, 0, Math.PI * 2);
      ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); ctx.arc(hx, hy, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(24,11,28,0.85)'; ctx.lineWidth = 8; ctx.stroke();
      ctx.beginPath(); ctx.arc(hx, hy, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
      ctx.setLineDash([9, 7]); ctx.stroke(); ctx.setLineDash([]);
      rr(ctx, hx - 27, hy - pulse - 30, 54, 23, 7);
      ctx.fillStyle = '#c22f4e'; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.stroke();
      text('HINT', hx, hy - pulse - 18, 12.5, '#fff', 'center', 'bold', 'Verdana, sans-serif');
    }
    // miss flash
    if (missFlash && missFlash.panel === panel && t < missFlash.until) {
      const mx = px + missFlash.x, my = PY + missFlash.y;
      ctx.strokeStyle = '#ff6b5e'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - 11, my - 11); ctx.lineTo(mx + 11, my + 11);
      ctx.moveTo(mx + 11, my - 11); ctx.lineTo(mx - 11, my + 11);
      ctx.stroke();
    }
    // keyboard reticle
    if (reticle.show && reticle.panel === panel && run.state === 'playing') {
      const mx = px + reticle.x, my = PY + reticle.y;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(mx, my, 20, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - 28, my); ctx.lineTo(mx - 10, my);
      ctx.moveTo(mx + 10, my); ctx.lineTo(mx + 28, my);
      ctx.moveTo(mx, my - 28); ctx.lineTo(mx, my - 10);
      ctx.moveTo(mx, my + 10); ctx.lineTo(mx, my + 28);
      ctx.stroke();
    }
  });

  // centre column between panels
  text('vs', 640, PY + 150, 30, GOLD, 'center', 'normal');
  for (let i = 0; i < 10; i++) {
    ctx.beginPath(); ctx.arc(640, PY + 188 + i * 22, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < found ? GOLD : 'rgba(246,236,216,0.22)';
    ctx.fill();
    if (i < found) { ctx.strokeStyle = '#fff0c9'; ctx.lineWidth = 1.6; ctx.stroke(); }
  }
  text(left > 0 ? `${left} to go` : 'done!', 640, PY + 188 + 10 * 22 + 4, 14, CREAM, 'center', 'normal', 'Verdana, sans-serif');

  // floating score popups
  floats = floats.filter((f) => t - f.at < 1100);
  for (const f of floats) {
    const age = (t - f.at) / 1100;
    ctx.globalAlpha = 1 - age;
    text(f.label, f.x, f.y - age * 44, 21, '#ffd166', 'center');
    ctx.globalAlpha = 1;
  }

  // magnifier lens
  if (magnifier && run.state === 'playing') drawLens();

  // bottom bar: controls, log, message
  const by = PY + PANEL_H + 16;
  const btns = [
    [`Hint (${run.hintsLeft})`, doHint, { disabled: run.hintsLeft <= 0 || run.state !== 'playing' }],
    ['Magnifier', () => { magnifier = !magnifier; sound.click(); }, { active: magnifier }],
    [run.state === 'paused' ? 'Resume' : 'Pause', togglePause, {}],
    ['Restart', () => startScene(run.sceneIndex, run.mode), {}],
    [sound.muted ? 'Sound: off' : 'Sound: on', () => { sound.toggleMute(); }, {}],
    ['Hotel map', () => { screen = 'map'; sound.click(); }, {}],
  ];
  btns.forEach(([label, action, opts], i) => {
    drawButton(18 + i * 156, by, 144, 46, label, action, opts);
  });
  text(`Scene ${run.sceneIndex + 1} of 12 · ${TOTAL_DIFFS} differences in the hotel`,
    1262, by + 23, 14.5, 'rgba(246,236,216,0.85)', 'right', 'normal', 'Verdana, sans-serif');

  const ly = by + 58;
  rr(ctx, 18, ly, 1244, 66, 12);
  ctx.fillStyle = 'rgba(58,29,62,0.85)'; ctx.fill();
  ctx.strokeStyle = 'rgba(227,185,89,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
  fitText(message, 38, ly + 20, 16.5, GOLD, 1204);
  const recent = run.log.slice(-3);
  if (recent.length) {
    fitText('Found: ' + recent.map((s, i) => `${run.log.length - recent.length + i + 1}. ${s}`).join('   ·   '),
      38, ly + 46, 14.5, 'rgba(246,236,216,0.9)', 1204);
  } else {
    text('Found: nothing yet — click either picture where they differ. Arrows + Enter work too, Tab swaps panel.',
      38, ly + 46, 14.5, 'rgba(246,236,216,0.65)', 'left', 'normal', 'Verdana, sans-serif');
  }

  if (run.state === 'paused') drawOverlay('Paused', 'The hotel holds its breath.', [
    ['Resume', togglePause],
    ['Restart room', () => startScene(run.sceneIndex, run.mode)],
    ['Hotel map', () => { screen = 'map'; }],
  ]);
  if (run.state === 'won') drawWin();
  if (run.state === 'lost') drawOverlay('Time up!', `You found ${found} of 10 in ${scene.name}. The concierge believes in you.`, [
    ['Try again', () => startScene(run.sceneIndex, run.mode)],
    ['Hotel map', () => { screen = 'map'; }],
  ]);
}

function drawLens() {
  const inLeft = mouse.x >= LX && mouse.x <= LX + PANEL_W;
  const inRight = mouse.x >= RX && mouse.x <= RX + PANEL_W;
  if ((!inLeft && !inRight) || mouse.y < PY || mouse.y > PY + PANEL_H) return;
  const panel = inLeft ? 0 : 1;
  const px = panel === 0 ? LX : RX;
  const sx = mouse.x - px, sy = mouse.y - PY;
  const R = 96, zoom = 2.1, src = R / zoom;
  ctx.save();
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, R, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(panelImgs[panel],
    Math.max(0, Math.min(PANEL_W - src * 2, sx - src)),
    Math.max(0, Math.min(PANEL_H - src * 2, sy - src)),
    src * 2, src * 2,
    mouse.x - R, mouse.y - R, R * 2, R * 2);
  ctx.restore();
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, R, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, R - 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(24,11,28,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mouse.x + R * 0.72, mouse.y + R * 0.72);
  ctx.lineTo(mouse.x + R * 1.18, mouse.y + R * 1.18);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.stroke();
  rr(ctx, mouse.x - 34, mouse.y - R - 34, 68, 26, 8);
  ctx.fillStyle = 'rgba(24,11,28,0.88)'; ctx.fill();
  text('2.1× zoom', mouse.x, mouse.y - R - 20, 13, GOLD, 'center', 'bold', 'Verdana, sans-serif');
}

function drawOverlay(title, sub, actions) {
  ctx.fillStyle = 'rgba(16,7,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  const w = 560, h = 300, x = (W - w) / 2, y = (H - h) / 2 - 20;
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = PLUM2; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6; ctx.stroke();
  text(title, W / 2, y + 58, 40, GOLD, 'center');
  fitText(sub, W / 2, y + 104, 17, CREAM, w - 70, 'center');
  actions.forEach(([label, action], i) => {
    drawButton(W / 2 - 150, y + 134 + i * 56, 300, 46, label, action, { size: 18 });
  });
}

function drawWin() {
  const scene = SCENES[run.sceneIndex];
  const stars = starsFor(run);
  const isMarathon = run.mode === 'marathon';
  const lastRoom = run.sceneIndex >= SCENES.length - 1;
  ctx.fillStyle = 'rgba(16,7,20,0.66)';
  ctx.fillRect(0, 0, W, H);
  const w = 600, h = 352, x = (W - w) / 2, y = (H - h) / 2 - 24;
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = PLUM2; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6; ctx.stroke();
  text(isMarathon && lastRoom ? 'Marathon complete!' : 'Room complete!', W / 2, y + 50, 38, GOLD, 'center');
  text(scene.name, W / 2, y + 88, 20, CREAM, 'center', 'normal');
  for (let s = 0; s < 3; s++) {
    starShape(W / 2 - 58 + s * 58, y + 132, s === 1 ? 30 : 24, s < stars ? GOLD : 'rgba(246,236,216,0.22)');
  }
  const mins = formatTime(run.elapsed);
  text(`Score ${totalScore(run)}   ·   Time ${mins}   ·   Misses ${run.misses}   ·   Best streak ×${Math.max(1, run.bestStreak)}`,
    W / 2, y + 182, 17, CREAM, 'center', 'normal', 'Verdana, sans-serif');
  const actions = [];
  if (isMarathon && !lastRoom) actions.push(['Next room →', () => { marathonNext(run); refreshPanels(); }]);
  else if (!lastRoom) actions.push(['Next room →', () => startScene(run.sceneIndex + 1, run.mode)]);
  actions.push(['Replay room', () => startScene(run.sceneIndex, run.mode)]);
  actions.push(['Hotel map', () => { screen = 'map'; }]);
  actions.forEach(([label, action], i) => {
    drawButton(W / 2 - 160, y + 208 + i * 50, 320, 42, label, action, { size: 17 });
  });
}

function refreshPanels() {
  const scene = SCENES[run.sceneIndex];
  foundOrder = [];
  hintDiff = null;
  panelImgs = [makePanel(scene, false), makePanel(scene, true)];
  message = `${scene.name} — ${scene.sub}. Marathon score so far: ${totalScore(run)}.`;
}

// ---------------- actions ----------------
function doHint() {
  const d = useHint(run);
  if (d) {
    hintDiff = d;
    hintUntil = now() + 2600;
    message = 'The concierge coughs politely near one difference…';
    sound.hint();
  }
}

function togglePause() {
  if (!run) return;
  if (run.state === 'playing') run.state = 'paused';
  else if (run.state === 'paused') run.state = 'playing';
  sound.click();
}

function panelClick(panel, x, y) {
  if (!run || run.state !== 'playing') return;
  const res = clickAt(run, x, y);
  const px = panel === 0 ? LX : RX;
  if (res.type === 'found') {
    foundOrder.push(res.diff.id);
    floats.push({ x: px + res.diff.x, y: PY + res.diff.y - 34, label: `+${res.points}`, at: now() });
    message = `Found ${run.found.size} of 10 — ${res.diff.label}.`;
    announce(message);
    sound.found(run.streak);
    if (hintDiff && hintDiff.id === res.diff.id) hintDiff = null;
    if (res.won) {
      const earned = starsFor(run);
      if (earned > (starsByScene.get(run.sceneIndex) || 0)) starsByScene.set(run.sceneIndex, earned);
      message = `All ten found in ${SCENES[run.sceneIndex].name}!`;
      sound.win();
    }
  } else if (res.type === 'miss') {
    shake = { panel, until: now() + 320 };
    missFlash = { panel, x, y, until: now() + 520 };
    message = run.mode === 'zen'
      ? 'Not there — no harm done. Keep looking.'
      : run.mode === 'blitz'
        ? 'Miss! Three seconds melt away.'
        : 'Miss! Five seconds added to the clock.';
    sound.miss();
    if (run.state === 'lost') sound.lose();
  }
}

function toLogical(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (W / rect.width),
    y: (e.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointermove', (e) => { mouse = toLogical(e); });
canvas.addEventListener('pointerdown', (e) => {
  mouse = toLogical(e);
  for (const b of buttons) {
    if (mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (screen === 'map') {
    for (const card of cards) {
      if (mouse.x >= card.x && mouse.x <= card.x + card.w && mouse.y >= card.y && mouse.y <= card.y + card.h) {
        sound.click();
        startScene(selectedMode === 'marathon' ? 0 : card.index, selectedMode);
        return;
      }
    }
    return;
  }
  if (screen === 'play' && run && run.state === 'playing') {
    if (mouse.y >= PY && mouse.y <= PY + PANEL_H) {
      if (mouse.x >= LX && mouse.x <= LX + PANEL_W) panelClick(0, mouse.x - LX, mouse.y - PY);
      else if (mouse.x >= RX && mouse.x <= RX + PANEL_W) panelClick(1, mouse.x - RX, mouse.y - PY);
    }
  }
});

window.addEventListener('keydown', (e) => {
  if (screen === 'map') {
    const idx = ['1', '2', '3', '4'].indexOf(e.key);
    if (idx >= 0) selectedMode = MODES[idx].id;
    if (e.key === 'Enter') startScene(0, selectedMode);
    return;
  }
  if (!run) return;
  const step = e.shiftKey ? 26 : 13;
  if (e.key === 'Tab') { e.preventDefault(); reticle.panel = 1 - reticle.panel; reticle.show = true; }
  else if (e.key === 'ArrowLeft') { reticle.x = Math.max(8, reticle.x - step); reticle.show = true; e.preventDefault(); }
  else if (e.key === 'ArrowRight') { reticle.x = Math.min(PANEL_W - 8, reticle.x + step); reticle.show = true; e.preventDefault(); }
  else if (e.key === 'ArrowUp') { reticle.y = Math.max(8, reticle.y - step); reticle.show = true; e.preventDefault(); }
  else if (e.key === 'ArrowDown') { reticle.y = Math.min(PANEL_H - 8, reticle.y + step); reticle.show = true; e.preventDefault(); }
  else if (e.key === 'Enter' || e.key === ' ') { panelClick(reticle.panel, reticle.x, reticle.y); e.preventDefault(); }
  else if (e.key === 'h' || e.key === 'H') doHint();
  else if (e.key === 'g' || e.key === 'G') magnifier = !magnifier;
  else if (e.key === 'p' || e.key === 'P') togglePause();
  else if (e.key === 'r' || e.key === 'R') startScene(run.sceneIndex, run.mode);
  else if (e.key === 'Escape') { if (run.state === 'paused') togglePause(); else screen = 'map'; }
});

// ---------------- shot staging (deterministic screenshots) ----------------
function stageShot(name) {
  if (name === 'map') {
    [[0, 3], [1, 2], [2, 3], [3, 1], [5, 2], [6, 3]].forEach(([i, s]) => starsByScene.set(i, s));
    selectedMode = 'classic';
    screen = 'map';
    mouse = { x: 330, y: 230 };
    return;
  }
  if (name === 'hint') {
    startScene(1, 'classic');
    doHint(); // glow on the first difference…
    const diffs = SCENES[1].diffs;
    [1, 2, 3].forEach((i) => panelClick(i % 2, diffs[i].x, diffs[i].y)); // …streak builds meanwhile
    run.elapsed = 47; run.score = 980;
    hintUntil = now() + 99999;
    message = 'Hint glowing on the patisserie — streak ×3 and counting.';
    return;
  }
  if (name === 'zoom') {
    startScene(5, 'blitz');
    const diffs = SCENES[5].diffs;
    for (let i = 0; i < 7; i++) panelClick(i % 2, diffs[i].x, diffs[i].y);
    run.elapsed = 38; run.timeLeft = 64; run.score = 2210;
    magnifier = true;
    mouse = { x: RX + 330, y: PY + 190 };
    message = 'Blitz in the Aquarium Bar — magnifier out, 3 left to find.';
    return;
  }
  // cover: first room, mid-hunt
  startScene(0, 'classic');
  const diffs = SCENES[0].diffs;
  for (let i = 0; i < 4; i++) panelClick(i % 2, diffs[i].x, diffs[i].y);
  run.elapsed = 83; run.score = 1450;
  message = 'The Grand Lobby — 4 found, 6 still hiding in the marble and brass.';
}

function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0);
  lastTs = ts;
  if (!SHOT && screen === 'play' && run && run.state === 'playing') {
    if (tick(run, dt) === 'timeout') { message = 'Time up in the Blitz!'; sound.lose(); }
  }
  buttons = [];
  if (screen === 'map') drawMap();
  else drawPlay();
  const overButton = buttons.some((b) => mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h);
  canvas.style.cursor = overButton || screen === 'map' ? 'pointer' : magnifier ? 'none' : 'crosshair';
  requestAnimationFrame(frame);
}

buildThumbs();
if (SHOT) { stageShot(SHOT); floats = []; }
window.__velvet = { ready: true, scenes: SCENES.length, diffs: TOTAL_DIFFS };
requestAnimationFrame(frame);
