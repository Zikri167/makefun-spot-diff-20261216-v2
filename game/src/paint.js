// Procedural painter for The Velvet Grand Hotel.
// Every room is drawn from code: patterned walls, textured floors, shelves
// of clutter, a hero set-piece per room, then the ten difference props.

import { PANEL_W, PANEL_H } from './data.js';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rr = (c, x, y, w, h, r) => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
};
const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); };
const ell = (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const fill = (c, col) => { c.fillStyle = col; c.fill(); };
const stroke = (c, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
const shadow = (c, x, y, rx) => { ell(c, x, y, rx, rx * 0.28); fill(c, 'rgba(0,0,0,0.22)'); };

const BOOK_COLS = ['#b5533c', '#2e7d74', '#d9a441', '#5b4a8a', '#c94f6d', '#7fb069', '#3d628c', '#e8836b'];

// ---------- small props (also used as difference objects) ----------
// v: 0 = original panel, 1 = altered panel. `change` bends the drawing.
export function drawProp(c, kind, x, y, s, v, change, pal) {
  if (change === 'gone' && v === 1) return;
  if (change === 'add' && v === 0) return;
  if (change === 'shift' && v === 1) x += 28;
  if (change === 'size' && v === 1) s *= 1.5;
  const alt = v === 1;
  const colA = pal.accent, colB = pal.accent2;
  const main = change === 'color' && alt ? colB : colA;
  const second = change === 'color' && alt ? colA : colB;
  const pat = change === 'pattern' && alt;
  const num = change === 'text' && alt ? '9' : '4';
  const count = change === 'count' ? (alt ? 2 : 3) : 3;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  shadow(c, 0, 20, 20);
  switch (kind) {
    case 'clock': {
      circ(c, 0, 0, 21); fill(c, '#f6ecd8'); stroke(c, pal.trim, 5);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; circ(c, Math.sin(a) * 16, -Math.cos(a) * 16, 1.6); fill(c, pal.dark); }
      const h = change === 'text' && alt ? 9 : 4;
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(h / 12 * Math.PI * 2) * 10, -Math.cos(h / 12 * Math.PI * 2) * 10); stroke(c, pal.dark, 3.4);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(11, -8); stroke(c, pal.dark, 2.4);
      circ(c, 0, 0, 2.6); fill(c, main);
      break;
    }
    case 'cat': {
      ell(c, 0, 10, 19, 11); fill(c, '#3a3340'); // body
      circ(c, -14, -2, 10); fill(c, '#3a3340'); // head
      poly(c, [[-22, -8], [-20, -18], [-14, -11]]); fill(c, '#3a3340');
      poly(c, [[-12, -11], [-7, -18], [-5, -8]]); fill(c, '#3a3340');
      c.beginPath(); c.moveTo(17, 12); c.quadraticCurveTo(30, 2, 26, -12); stroke(c, '#3a3340', 5);
      circ(c, -17, -3, 1.8); fill(c, '#ffd166'); circ(c, -11, -3, 1.8); fill(c, '#ffd166');
      ell(c, -2, 13, 9, 6); fill(c, '#f2e6d8'); // chest patch
      c.beginPath(); c.moveTo(-14, 6); c.lineTo(-14, 12); stroke(c, main, 3); // collar tag
      circ(c, -14, 14, 2.6); fill(c, pal.trim);
      break;
    }
    case 'dog': {
      ell(c, 0, 9, 18, 10); fill(c, '#a9713f');
      circ(c, 15, -2, 9.5); fill(c, '#b9834f');
      ell(c, 10, -8, 4.5, 8); fill(c, '#7a4e28'); // floppy ear
      ell(c, 22, 2, 6, 4.5); fill(c, '#d9b98a');
      circ(c, 27, 0, 2.2); fill(c, '#2a1c12'); circ(c, 16, -4, 1.8); fill(c, '#2a1c12');
      c.beginPath(); c.moveTo(-17, 6); c.quadraticCurveTo(-27, -2, -24, -10); stroke(c, '#a9713f', 4.5);
      ell(c, -4, 8, 7, 5); fill(c, '#f2e6d8');
      for (const lx of [-11, 9]) { rr(c, lx, 14, 5, 9, 2); fill(c, '#8a5c33'); }
      c.beginPath(); c.moveTo(8, 4); c.lineTo(18, 7); stroke(c, main, 3.4);
      break;
    }
    case 'bird': {
      ell(c, 0, 4, 13, 9.5); fill(c, main);
      circ(c, 11, -4, 7); fill(c, main);
      poly(c, [[17, -5], [25, -2], [17, 1]]); fill(c, '#f2a541');
      circ(c, 12, -6, 1.7); fill(c, '#1c1c22');
      ell(c, -2, 3, 8, 5.5); fill(c, second);
      poly(c, [[-12, 2], [-24, -4], [-21, 8]]); fill(c, second);
      ell(c, 3, 9, 7, 4); fill(c, 'rgba(255,255,255,0.75)');
      c.beginPath(); c.moveTo(-2, 13); c.lineTo(-2, 19); c.moveTo(5, 13); c.lineTo(5, 19); stroke(c, '#8a5c33', 2);
      break;
    }
    case 'lamp': {
      const g = c.createRadialGradient(0, -6, 2, 0, -6, 34);
      g.addColorStop(0, 'rgba(255,230,160,0.55)'); g.addColorStop(1, 'rgba(255,230,160,0)');
      circ(c, 0, -6, 34); fill(c, g);
      poly(c, [[-14, 2], [-8, -18], [8, -18], [14, 2]]); fill(c, main);
      if (pat) { circ(c, -5, -8, 2.4); fill(c, '#fff'); circ(c, 5, -4, 2.4); fill(c, '#fff'); }
      rr(c, -2, 2, 4, 14, 2); fill(c, pal.dark);
      ell(c, 0, 18, 11, 3.4); fill(c, pal.trim);
      break;
    }
    case 'plant': {
      poly(c, [[-11, 4], [11, 4], [8, 20], [-8, 20]]); fill(c, '#b5533c');
      rr(c, -12, 0, 24, 6, 2); fill(c, '#8f3f2c');
      for (let i = -2; i <= 2; i++) {
        c.beginPath(); c.moveTo(0, 2);
        c.quadraticCurveTo(i * 7, -12, i * 10, -22 + Math.abs(i) * 4);
        stroke(c, i % 2 ? '#2e7d4f' : '#3f9e63', 4.4);
        ell(c, i * 10, -22 + Math.abs(i) * 4, 5.5, 3.4); fill(c, i % 2 ? '#3f9e63' : '#57b877');
      }
      break;
    }
    case 'painting': {
      rr(c, -20, -24, 40, 48, 3); fill(c, pal.trim);
      rr(c, -15, -19, 30, 38, 2); fill(c, '#274b73');
      circ(c, pat ? 6 : -6, -8, 6); fill(c, pat ? '#f6ecd8' : '#ffd166');
      poly(c, [[-15, 19], [-4, 2], [4, 12], [10, 4], [15, 19]]); fill(c, '#2e5d4f');
      circ(c, 8, -14, 1.6); fill(c, '#fff'); circ(c, -10, -15, 1.3); fill(c, '#fff');
      break;
    }
    case 'sign': {
      rr(c, -24, -17, 48, 34, 4); fill(c, '#2c2c34'); stroke(c, pal.trim, 3);
      c.fillStyle = '#ffe9b8'; c.font = 'bold 17px Georgia, serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(`No. ${num}`, 0, -4);
      c.font = '8px Georgia, serif'; c.fillStyle = '#cfd6dd';
      c.fillText('· VELVET ·', 0, 10);
      circ(c, -19, -12, 2); fill(c, pal.trim); circ(c, 19, -12, 2); fill(c, pal.trim);
      break;
    }
    case 'bell': {
      ell(c, 0, 14, 16, 4); fill(c, pal.dark);
      c.beginPath(); c.arc(0, 13, 13, Math.PI, 0); c.closePath(); fill(c, '#e8c476');
      ell(c, -4, 4, 4, 6); fill(c, 'rgba(255,255,255,0.65)');
      circ(c, 0, -4, 3.4); fill(c, main);
      rr(c, -1.6, -2, 3.2, 4, 1); fill(c, pal.trim);
      break;
    }
    case 'suitcase': {
      rr(c, -23, -14, 46, 32, 6); fill(c, main);
      if (pat) { for (const [px, py] of [[-14, -6], [0, 4], [14, -6], [-7, 10], [8, -11]]) { circ(c, px, py, 3.2); fill(c, 'rgba(255,255,255,0.8)'); } }
      else { rr(c, -23, -3, 46, 6, 2); fill(c, second); rr(c, -4, -14, 7, 32, 2); fill(c, 'rgba(0,0,0,0.18)'); }
      rr(c, -9, -21, 18, 8, 3); stroke(c, pal.dark, 3.4);
      rr(c, 8, 6, 10, 8, 2); fill(c, '#f6ecd8'); // travel sticker
      c.fillStyle = pal.dark; c.font = 'bold 6px Georgia'; c.textAlign = 'center';
      c.fillText('PARIS', 13, 12);
      break;
    }
    case 'hat': {
      ell(c, 0, 10, 22, 6); fill(c, main);
      c.beginPath(); c.arc(0, 10, 13, Math.PI, 0); c.closePath(); fill(c, main);
      rr(c, -13, 4, 26, 5, 2); fill(c, second);
      circ(c, 11, 2, 4); fill(c, '#f6ecd8'); circ(c, 15, 5, 3); fill(c, '#f2c14e');
      break;
    }
    case 'key': {
      c.save(); c.rotate(-0.5);
      circ(c, -12, 0, 9); stroke(c, '#e8c476', 4.6);
      c.beginPath(); c.moveTo(-4, 0); c.lineTo(20, 0); stroke(c, '#e8c476', 4.6);
      c.beginPath(); c.moveTo(13, 0); c.lineTo(13, 8); c.moveTo(20, 0); c.lineTo(20, 10); stroke(c, '#e8c476', 4);
      circ(c, -12, 0, 3); fill(c, main);
      c.restore();
      break;
    }
    case 'cake': {
      ell(c, 0, 18, 22, 4.6); fill(c, '#e8e2d4');
      rr(c, -17, 2, 34, 15, 3); fill(c, main);
      rr(c, -13, -11, 26, 14, 3); fill(c, '#fff4e0');
      rr(c, -9, -21, 18, 11, 3); fill(c, main);
      for (let i = -1; i <= 1; i++) { circ(c, i * 7, -23, 3.4); fill(c, '#c22f4e'); }
      for (let i = 0; i < 6; i++) { circ(c, -13 + i * 5.4, 8, 1.7); fill(c, 'rgba(255,255,255,0.85)'); }
      break;
    }
    case 'cup': {
      for (let i = 0; i < count; i++) {
        const cx = (i - (count - 1) / 2) * 19;
        ell(c, cx, 14, 9, 2.6); fill(c, '#e8e2d4');
        rr(c, cx - 7.5, -4, 15, 13, 3); fill(c, i === 1 ? second : '#fdf8ee');
        if (pat) { rr(c, cx - 7.5, 1, 15, 3, 1); fill(c, main); rr(c, cx - 7.5, 6, 15, 3, 1); fill(c, main); }
        ell(c, cx, -4, 7.5, 2.6); fill(c, '#6b4226');
        c.beginPath(); c.arc(cx + 9.5, 3, 4.4, -1.2, 1.2); stroke(c, '#fdf8ee', 2.6);
      }
      break;
    }
    case 'jar': {
      rr(c, -13, -16, 26, 34, 6); fill(c, 'rgba(210,235,240,0.55)'); stroke(c, 'rgba(120,160,170,0.8)', 2);
      const sweets = ['#d96a7b', '#f2c14e', '#7fb069', '#7fb3d5', '#c94f6d'];
      for (let i = 0; i < 9; i++) { circ(c, -8 + (i % 3) * 8, 10 - Math.floor(i / 3) * 9, 4); fill(c, sweets[i % 5]); }
      rr(c, -14, -21, 28, 7, 3); fill(c, main);
      break;
    }
    case 'flower': {
      poly(c, [[-8, 6], [8, 6], [5, 20], [-5, 20]]); fill(c, second);
      for (let i = -1; i <= 1; i++) {
        c.beginPath(); c.moveTo(0, 8); c.quadraticCurveTo(i * 8, -4, i * 12, -13); stroke(c, '#2e7d4f', 2.6);
        for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; ell(c, i * 12 + Math.cos(a) * 4.6, -15 + Math.sin(a) * 4.6, 4, 3); fill(c, main); }
        circ(c, i * 12, -15, 3); fill(c, '#ffd166');
      }
      break;
    }
    case 'teapot': {
      ell(c, 0, 6, 17, 12); fill(c, main);
      ell(c, 0, -5, 9, 4); fill(c, second);
      circ(c, 0, -10, 3.2); fill(c, pal.trim);
      poly(c, [[-15, 2], [-26, -6], [-24, 6]]); fill(c, main);
      c.beginPath(); c.arc(17, 4, 8, -1.1, 1.1); stroke(c, main, 4);
      circ(c, -5, 6, 2.4); fill(c, 'rgba(255,255,255,0.8)'); circ(c, 4, 10, 2); fill(c, 'rgba(255,255,255,0.8)');
      break;
    }
    case 'ribbon': {
      rr(c, -17, -4, 34, 22, 3); fill(c, second);
      rr(c, -3, -4, 6, 22, 2); fill(c, main);
      if (!(change === 'gone')) {
        ell(c, -8, -10, 8, 5); fill(c, main); ell(c, 8, -10, 8, 5); fill(c, main);
        circ(c, 0, -8, 3.6); fill(c, pal.trim);
      }
      break;
    }
    case 'candle': {
      for (let i = 0; i < count; i++) {
        const cx = (i - (count - 1) / 2) * 17;
        const h = 20 + (i % 2) * 7;
        rr(c, cx - 5, 16 - h, 10, h, 2); fill(c, pat ? main : '#f6ecd8');
        if (pat) { circ(c, cx, 16 - h + 7, 1.8); fill(c, '#fff'); circ(c, cx, 16 - h + 14, 1.8); fill(c, '#fff'); }
        ell(c, cx, 12 - h, 3.4, 6); fill(c, '#ffb347');
        ell(c, cx, 13 - h, 1.7, 3.4); fill(c, '#fff3c9');
        ell(c, cx, 18, 8, 2.6); fill(c, pal.trim);
      }
      break;
    }
    case 'book': {
      for (let i = 0; i < count; i++) {
        const bx = (i - (count - 1) / 2) * 15;
        rr(c, bx - 6.5, -18 + (i % 2) * 3, 13, 36 - (i % 2) * 3, 2);
        fill(c, i === 1 ? main : BOOK_COLS[(i * 3 + 1) % BOOK_COLS.length]);
        rr(c, bx - 6.5, -12 + (i % 2) * 3, 13, 3, 1); fill(c, 'rgba(246,236,216,0.85)');
        rr(c, bx - 6.5, 8, 13, 3, 1); fill(c, 'rgba(246,236,216,0.85)');
      }
      break;
    }
    case 'globe': {
      circ(c, 0, -4, 17); fill(c, change === 'color' && alt ? '#2e9e8f' : '#3d7ea6');
      const land = pat ? [[6, -12], [-4, 2], [10, 8]] : [[-8, -10], [4, -2], [-2, 10]];
      for (const [lx, ly] of land) { ell(c, lx, ly, 6.5, 4.6); fill(c, '#7fb069'); }
      c.beginPath(); c.arc(0, -4, 19.5, 0.5, 2.6); stroke(c, pal.trim, 3);
      poly(c, [[-3, 13], [3, 13], [8, 20], [-8, 20]]); fill(c, pal.dark);
      break;
    }
    case 'star': {
      const star = (cx, cy, r, col) => {
        c.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
          const rad = i % 2 ? r * 0.45 : r;
          const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
          i ? c.lineTo(px, py) : c.moveTo(px, py);
        }
        c.closePath(); fill(c, col);
      };
      if (change === 'count') { for (let i = 0; i < count; i++) star((i - (count - 1) / 2) * 20, 0, 11, i === 1 ? main : '#f2c14e'); }
      else {
        star(0, 0, 17, main === colA && change !== 'color' ? '#f2c14e' : main);
        if (pat) { circ(c, 0, 0, 20); stroke(c, '#f6ecd8', 2.6); }
        circ(c, -3, -2, 1.8); fill(c, pal.dark); circ(c, 3, -2, 1.8); fill(c, pal.dark);
      }
      break;
    }
    case 'balloon': {
      ell(c, 0, -8, 14, 17); fill(c, main);
      ell(c, -5, -14, 4.4, 7); fill(c, 'rgba(255,255,255,0.5)');
      poly(c, [[-3, 9], [3, 9], [0, 14]]); fill(c, main);
      c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(6, 20, 0, 27); stroke(c, 'rgba(60,40,40,0.7)', 1.8);
      break;
    }
    case 'toy': {
      rr(c, -22, -4, 30, 13, 3); fill(c, main); // loco body
      rr(c, 2, -16, 13, 13, 2); fill(c, second); // cab
      rr(c, -20, -14, 6, 10, 2); fill(c, pal.dark); // chimney
      circ(c, -17, -19, 4); fill(c, 'rgba(255,255,255,0.8)'); circ(c, -22, -25, 5); fill(c, 'rgba(255,255,255,0.6)');
      for (const wx of [-14, 0, 10]) { circ(c, wx, 12, 6); fill(c, pal.dark); circ(c, wx, 12, 2.4); fill(c, pal.trim); }
      rr(c, -24, 16, 48, 3, 1); fill(c, 'rgba(0,0,0,0.35)');
      break;
    }
    case 'kite': {
      poly(c, [[0, -22], [16, -4], [0, 18], [-16, -4]]); fill(c, main);
      if (pat) { circ(c, 0, -6, 3.4); fill(c, '#fff'); circ(c, -7, 2, 2.6); fill(c, '#fff'); circ(c, 7, 2, 2.6); fill(c, '#fff'); }
      else { poly(c, [[0, -22], [16, -4], [0, -4]]); fill(c, second); poly(c, [[0, 18], [-16, -4], [0, -4]]); fill(c, '#f6ecd8'); }
      c.beginPath(); c.moveTo(0, 18); c.quadraticCurveTo(8, 26, 2, 34); stroke(c, 'rgba(60,40,40,0.7)', 1.8);
      poly(c, [[4, 24], [11, 27], [4, 30]]); fill(c, second);
      break;
    }
    case 'fish': {
      ell(c, 0, 0, 17, 9.5); fill(c, main);
      poly(c, [[-15, 0], [-26, -9], [-26, 9]]); fill(c, second);
      poly(c, [[-2, -8], [6, -16], [9, -7]]); fill(c, second);
      circ(c, 10, -2, 2.2); fill(c, '#14202a'); circ(c, 10.8, -2.8, 0.8); fill(c, '#fff');
      c.beginPath(); c.arc(4, 0, 7, -1, 1); stroke(c, 'rgba(255,255,255,0.6)', 2.4);
      circ(c, 20, -12, 2.6); stroke(c, 'rgba(255,255,255,0.8)', 1.6);
      circ(c, 25, -19, 1.9); stroke(c, 'rgba(255,255,255,0.7)', 1.4);
      break;
    }
    case 'shell': {
      c.beginPath(); c.arc(0, 8, 17, Math.PI, 0); c.closePath(); fill(c, '#f2c9a8');
      for (let i = -2; i <= 2; i++) {
        c.beginPath(); c.moveTo(0, 10); c.lineTo(i * 7.4, -6 + Math.abs(i) * 2.4);
        stroke(c, pat ? main : '#d99a6c', pat ? 3.4 : 2.2);
      }
      ell(c, 0, 11, 13, 4); fill(c, '#e8b48c');
      circ(c, 0, 6, 3.4); fill(c, '#fdf8ee');
      break;
    }
    case 'bottle': {
      for (let i = 0; i < count; i++) {
        const bx = (i - (count - 1) / 2) * 17;
        const col = [main, second, '#7fb069'][i % 3];
        rr(c, bx - 6, -6, 12, 24, 4); fill(c, col);
        rr(c, bx - 2.6, -18, 5.2, 13, 2); fill(c, col);
        rr(c, bx - 3.4, -21, 6.8, 4.4, 1.6); fill(c, pal.trim);
        rr(c, bx - 4.4, 0, 8.8, 10, 1.6); fill(c, '#f6ecd8');
        rr(c, bx - 4.4, -4, 2.6, 20, 1.2); fill(c, 'rgba(255,255,255,0.45)');
      }
      break;
    }
    case 'moon': {
      circ(c, 0, 0, 17); fill(c, '#f6e3ac');
      circ(c, 8, -6, 14.5); fill(c, pal.wall2);
      if (pat) { circ(c, -8, 4, 3.6); stroke(c, '#d9b36a', 2.2); circ(c, -11, -6, 2.4); stroke(c, '#d9b36a', 2); }
      circ(c, -13, -13, 1.8); fill(c, '#fff');
      break;
    }
    case 'umbrella': {
      c.beginPath(); c.arc(0, 4, 23, Math.PI, 0); c.closePath(); fill(c, main);
      for (let i = -2; i <= 2; i++) {
        c.beginPath(); c.moveTo(0, -19); c.quadraticCurveTo(i * 8, -8, i * 11, 4);
        stroke(c, pat ? '#f6ecd8' : 'rgba(0,0,0,0.22)', pat ? 3.4 : 2);
      }
      if (pat) { circ(c, -11, -6, 2.8); fill(c, '#fff'); circ(c, 11, -6, 2.8); fill(c, '#fff'); }
      c.beginPath(); c.moveTo(0, -19); c.lineTo(0, 16); c.arc(4.4, 16, 4.4, Math.PI, 0, true); stroke(c, pal.dark, 3);
      break;
    }
    case 'ticket': {
      c.save(); c.rotate(-0.14);
      rr(c, -22, -11, 44, 22, 3); fill(c, '#f6ecd8'); stroke(c, main, 2.6);
      c.setLineDash([3, 3]); c.beginPath(); c.moveTo(8, -11); c.lineTo(8, 11); stroke(c, main, 2); c.setLineDash([]);
      c.fillStyle = pal.dark; c.font = 'bold 10px Georgia'; c.textAlign = 'center';
      c.fillText('VELVET', -7, -1);
      c.font = '7px Georgia'; c.fillText('ADMIT ONE', -7, 8);
      c.font = 'bold 11px Georgia'; c.fillText(num, 15, 4);
      c.restore();
      break;
    }
    default: {
      circ(c, 0, 0, 14); fill(c, main);
    }
  }
  c.restore();
}

// ---------- room dressing ----------

function wallPattern(c, scene) {
  const { pal, pattern } = scene;
  c.save();
  c.globalAlpha = 0.16;
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#ffffff';
  if (pattern === 'stripes') {
    for (let x = 8; x < PANEL_W; x += 34) c.fillRect(x, 0, 9, 300);
  } else if (pattern === 'tiles') {
    c.lineWidth = 2;
    for (let x = 0; x <= PANEL_W; x += 44) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 300); c.stroke(); }
    for (let y = 0; y <= 300; y += 44) { c.beginPath(); c.moveTo(0, y); c.lineTo(PANEL_W, y); c.stroke(); }
    for (let x = 22; x < PANEL_W; x += 44) for (let y = 22; y < 300; y += 44) { circ(c, x, y, 3); c.fill(); }
  } else if (pattern === 'arches') {
    c.lineWidth = 3;
    for (let x = 30; x < PANEL_W; x += 86) {
      c.beginPath(); c.arc(x, 120, 34, Math.PI, 0); c.lineTo(x + 34, 300); c.moveTo(x - 34, 120); c.lineTo(x - 34, 300); c.stroke();
    }
  } else if (pattern === 'bubbles' || pattern === 'snow') {
    const r = rng(scene.seed + 7);
    for (let i = 0; i < 90; i++) { circ(c, r() * PANEL_W, r() * 300, 1.4 + r() * 3.4); c.fill(); }
  } else if (pattern === 'stars') {
    const r = rng(scene.seed + 9);
    for (let i = 0; i < 70; i++) {
      const x = r() * PANEL_W, y = r() * 290, s = 2 + r() * 3;
      poly(c, [[x, y - s], [x + s * 0.4, y], [x, y + s], [x - s * 0.4, y]]); c.fill();
    }
  } else { // damask diamonds
    for (let x = 24; x < PANEL_W; x += 48) {
      for (let y = 24; y < 300; y += 48) {
        const ox = ((y / 48) % 2) * 24;
        poly(c, [[x + ox, y - 9], [x + ox + 7, y], [x + ox, y + 9], [x + ox - 7, y]]); c.fill();
        circ(c, x + ox, y, 2); c.fill();
      }
    }
  }
  c.restore();
}

function floorDraw(c, scene) {
  const { pal, floor } = scene;
  const top = 300;
  const g = c.createLinearGradient(0, top, 0, PANEL_H);
  g.addColorStop(0, pal.floor2); g.addColorStop(1, pal.floor);
  c.fillStyle = g; c.fillRect(0, top, PANEL_W, PANEL_H - top);
  c.save();
  c.beginPath(); c.rect(0, top, PANEL_W, PANEL_H - top); c.clip();
  if (floor === 'checker') {
    const s = 46;
    for (let row = 0; row < 4; row++) for (let col = -1; col < 14; col++) {
      if ((row + col) % 2) continue;
      const y = top + row * 34, w = s + row * 7;
      c.fillStyle = 'rgba(30,18,24,0.55)';
      poly(c, [[col * w + 290 - (290 - col * w) * 0.12, y], [col * w + w, y], [col * w + w + 8, y + 34], [col * w - 8, y + 34]]);
      c.fill();
    }
  } else if (floor === 'tiles') {
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2;
    for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(290 + i * 44, top); c.lineTo(290 + i * 86, PANEL_H); c.stroke(); }
    for (let y = top + 18; y < PANEL_H; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(PANEL_W, y); c.stroke(); }
  } else if (floor === 'carpet') {
    const r = rng(scene.seed + 3);
    c.globalAlpha = 0.2; c.fillStyle = '#ffd98a';
    for (let i = 0; i < 46; i++) { circ(c, r() * PANEL_W, top + r() * 126, 2.6); c.fill(); }
    c.globalAlpha = 1;
  } else { // planks / parquet
    c.strokeStyle = 'rgba(0,0,0,0.32)'; c.lineWidth = 2;
    for (let i = -7; i <= 7; i++) { c.beginPath(); c.moveTo(290 + i * 40, top); c.lineTo(290 + i * 82, PANEL_H); c.stroke(); }
    for (let y = top + 16; y < PANEL_H; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(PANEL_W, y); c.stroke(); }
    if (floor === 'parquet') {
      c.strokeStyle = 'rgba(255,220,150,0.28)';
      for (let x = 20; x < PANEL_W; x += 58) { c.beginPath(); c.moveTo(x, top + 8); c.lineTo(x + 30, PANEL_H - 8); c.stroke(); }
    }
  }
  // rug
  ell(c, 290, 382, 196, 40); fill(c, pal.accent);
  ell(c, 290, 382, 172, 32); fill(c, pal.dark);
  ell(c, 290, 382, 146, 25); fill(c, pal.accent);
  c.globalAlpha = 0.5; c.fillStyle = '#f6ecd8';
  for (let x = 176; x <= 404; x += 28) { poly(c, [[x, 374], [x + 8, 382], [x, 390], [x - 8, 382]]); c.fill(); }
  c.globalAlpha = 1;
  c.restore();
  c.fillStyle = pal.trim; c.fillRect(0, top - 5, PANEL_W, 5);
}

function shelf(c, x, y, w, scene, rows) {
  const r = rng(scene.seed + x * 3 + y);
  for (let row = 0; row < rows; row++) {
    const sy = y + row * 52;
    rr(c, x, sy + 40, w, 6, 2); fill(c, scene.pal.dark);
    let bx = x + 5;
    while (bx < x + w - 14) {
      const kind = r();
      if (kind < 0.62) {
        const bw = 8 + r() * 7, bh = 26 + r() * 13;
        rr(c, bx, sy + 40 - bh, bw, bh, 1.6); fill(c, BOOK_COLS[Math.floor(r() * BOOK_COLS.length)]);
        rr(c, bx, sy + 40 - bh + 5, bw, 3, 1); fill(c, 'rgba(246,236,216,0.8)');
        bx += bw + 2.4;
      } else if (kind < 0.82) {
        drawProp(c, 'bottle', bx + 8, sy + 20, 0.62, 0, 'none', scene.pal);
        bx += 22;
      } else {
        drawProp(c, 'jar', bx + 9, sy + 21, 0.58, 0, 'none', scene.pal);
        bx += 24;
      }
    }
  }
}

function windowArch(c, x, y, w, h, scene, sky) {
  const { pal } = scene;
  c.save();
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h); c.closePath(); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
  c.fillStyle = g; c.fillRect(x, y, w, h);
  const r = rng(scene.seed + x);
  c.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 16; i++) { circ(c, x + r() * w, y + r() * h * 0.6, 1.5); c.fill(); }
  circ(c, x + w * 0.72, y + h * 0.24, 13); fill(c, '#f6e3ac');
  // rooftops silhouette
  c.fillStyle = 'rgba(24,20,44,0.75)';
  let bx = x;
  while (bx < x + w) { const bw = 16 + r() * 22, bh = 22 + r() * 42; c.fillRect(bx, y + h - bh, bw, bh); bx += bw + 2; }
  c.fillStyle = '#ffd98a';
  for (let i = 0; i < 18; i++) c.fillRect(x + r() * w, y + h - 12 - r() * 44, 3, 4);
  c.restore();
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h); c.closePath(); stroke(c, pal.trim, 5);
  c.beginPath(); c.moveTo(x + w / 2, y + 2); c.lineTo(x + w / 2, y + h); stroke(c, pal.trim, 3);
  // curtains
  for (const side of [0, 1]) {
    const cx = side ? x + w - 4 : x + 4;
    c.beginPath(); c.moveTo(cx, y + 6);
    c.quadraticCurveTo(cx + (side ? -20 : 20), y + h * 0.45, cx + (side ? -6 : 6), y + h - 8);
    c.lineTo(cx + (side ? 8 : -8), y + h - 8); c.closePath();
    fill(c, pal.accent);
  }
}

function garland(c, scene, y, sag) {
  const cols = [scene.pal.accent, scene.pal.accent2, '#f2c14e', '#f6ecd8'];
  c.beginPath(); c.moveTo(6, y);
  c.quadraticCurveTo(PANEL_W / 2, y + sag * 2, PANEL_W - 6, y);
  stroke(c, 'rgba(246,236,216,0.65)', 2);
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const x = 6 + t * (PANEL_W - 12);
    const yy = y + sag * 2 * 2 * t * (1 - t);
    circ(c, x, yy + 5, 4.6); fill(c, cols[i % 4]);
    circ(c, x - 1.4, yy + 3.4, 1.5); fill(c, 'rgba(255,255,255,0.75)');
  }
}

function chandelier(c, x, y, scene) {
  const { pal } = scene;
  c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y); stroke(c, pal.trim, 3);
  const g = c.createRadialGradient(x, y + 16, 4, x, y + 16, 78);
  g.addColorStop(0, 'rgba(255,226,160,0.5)'); g.addColorStop(1, 'rgba(255,226,160,0)');
  circ(c, x, y + 16, 78); fill(c, g);
  c.beginPath(); c.arc(x, y + 8, 44, 0.25, Math.PI - 0.25); stroke(c, pal.trim, 4);
  for (let i = -2; i <= 2; i++) {
    const cx = x + i * 21, cy = y + 22 - Math.abs(i) * -4 + (Math.abs(i) === 2 ? -8 : 0);
    rr(c, cx - 3, cy - 13, 6, 13, 2); fill(c, '#f6ecd8');
    ell(c, cx, cy - 17, 3.2, 5.6); fill(c, '#ffb347');
    circ(c, cx, cy + 9, 3); fill(c, 'rgba(220,240,255,0.9)');
  }
  circ(c, x, y + 14, 6); fill(c, pal.trim);
}

function table(c, x, y, w, scene) {
  const { pal } = scene;
  shadow(c, x + w / 2, y + 56, w / 2);
  poly(c, [[x, y], [x + w, y], [x + w - 12, y + 16], [x + 12, y + 16]]); fill(c, '#f2e6d8');
  rr(c, x + 8, y + 14, w - 16, 30, 3); fill(c, pal.dark);
  for (const lx of [x + 14, x + w - 20]) { rr(c, lx, y + 42, 6, 18, 2); fill(c, pal.dark); }
  rr(c, x + 8, y + 14, w - 16, 5, 2); fill(c, pal.trim);
}

function guest(c, x, y, s, col, hatCol) {
  // a simple elegant silhouette guest
  ell(c, x, y + 34 * s, 15 * s, 4 * s); fill(c, 'rgba(0,0,0,0.25)');
  poly(c, [[x - 9 * s, y + 34 * s], [x - 6 * s, y], [x + 6 * s, y], [x + 10 * s, y + 34 * s]]); fill(c, col);
  circ(c, x, y - 9 * s, 7.5 * s); fill(c, '#e8b48c');
  ell(c, x, y - 15 * s, 11 * s, 3 * s); fill(c, hatCol);
  rr(c, x - 6.5 * s, y - 24 * s, 13 * s, 10 * s, 2); fill(c, hatCol);
  c.beginPath(); c.moveTo(x + 6 * s, y + 6 * s); c.quadraticCurveTo(x + 15 * s, y + 12 * s, x + 13 * s, y + 20 * s);
  stroke(c, col, 4.6 * s);
}

function hero(c, scene) {
  const { pal } = scene;
  switch (scene.hero) {
    case 'lobby': {
      windowArch(c, 228, 26, 124, 196, scene, ['#2a3560', '#7a4a6b']);
      // staircase left
      for (let i = 0; i < 6; i++) { rr(c, 14 + i * 16, 292 - i * 17, 118 - i * 16, 13, 2); fill(c, i % 2 ? pal.wall2 : pal.dark); }
      c.beginPath(); c.moveTo(20, 272); c.lineTo(122, 184); stroke(c, pal.trim, 5);
      for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(34 + i * 21, 262 - i * 17); c.lineTo(34 + i * 21, 292 - i * 17); stroke(c, pal.trim, 3); }
      // reception desk
      table(c, 196, 252, 210, scene);
      rr(c, 196, 236, 210, 18, 4); fill(c, pal.dark);
      c.fillStyle = '#ffe9b8'; c.font = 'bold 13px Georgia'; c.textAlign = 'center';
      c.fillText('R E C E P T I O N', 301, 250);
      shelf(c, 452, 96, 116, scene, 3);
      chandelier(c, 150, 34, scene); chandelier(c, 440, 26, scene);
      guest(c, 168, 292, 1.05, '#274b73', '#1c2c42');
      guest(c, 430, 300, 0.95, '#7a2e4a', '#f2c14e');
      break;
    }
    case 'patisserie': {
      windowArch(c, 30, 30, 104, 170, scene, ['#f6c98a', '#e8836b']);
      shelf(c, 160, 44, 270, scene, 2);
      // glass display case with cakes
      rr(c, 150, 196, 300, 92, 8); fill(c, 'rgba(220,242,245,0.4)'); stroke(c, pal.trim, 4);
      rr(c, 150, 282, 300, 20, 4); fill(c, pal.dark);
      rr(c, 158, 244, 284, 5, 2); fill(c, 'rgba(138,75,42,0.55)');
      const r = rng(scene.seed);
      for (let i = 0; i < 6; i++) drawProp(c, 'cake', 182 + i * 47, 238 + (i % 2) * 26, 0.72, 0, 'none', pal);
      for (let i = 0; i < 7; i++) { circ(c, 172 + i * 42, 214, 7); fill(c, BOOK_COLS[i % 8]); }
      c.beginPath(); c.moveTo(170, 286); c.lineTo(250, 200); stroke(c, 'rgba(255,255,255,0.5)', 9);
      table(c, 24, 306, 130, scene); table(c, 448, 306, 116, scene);
      garland(c, scene, 16, 20);
      guest(c, 492, 210, 0.95, '#8a4b2a', '#f6ecd8');
      break;
    }
    case 'library': {
      shelf(c, 18, 34, 168, scene, 5);
      shelf(c, 398, 34, 164, scene, 5);
      windowArch(c, 228, 30, 124, 200, scene, ['#1d2a52', '#3d5a73']);
      // ladder
      c.save(); c.translate(386, 120); c.rotate(0.16);
      rr(c, -4, -90, 7, 196, 3); fill(c, '#8a5c33'); rr(c, 26, -90, 7, 196, 3); fill(c, '#8a5c33');
      for (let i = 0; i < 7; i++) rr(c, 0, -76 + i * 27, 30, 5, 2), fill(c, '#a9713f');
      c.restore();
      table(c, 196, 278, 190, scene);
      guest(c, 300, 238, 0.9, '#35584a', '#16241d');
      chandelier(c, 290, 18, scene);
      break;
    }
    case 'ballroom': {
      // stage curtains
      for (const side of [0, 1]) {
        const x = side ? PANEL_W : 0, dir = side ? -1 : 1;
        for (let i = 0; i < 5; i++) {
          c.beginPath(); c.moveTo(x + dir * i * 17, 0);
          c.quadraticCurveTo(x + dir * (i * 17 + 26), 150, x + dir * (i * 17 + 8), 306);
          c.lineTo(x + dir * (i * 17 - 14), 306); c.closePath();
          fill(c, i % 2 ? '#6b2440' : '#84304f');
        }
      }
      rr(c, 0, 0, PANEL_W, 26, 0); fill(c, '#6b2440');
      for (let x = 16; x < PANEL_W; x += 34) { circ(c, x, 27, 9); fill(c, '#84304f'); }
      windowArch(c, 232, 44, 116, 176, scene, ['#2a3560', '#553d7d']);
      garland(c, scene, 44, 26);
      chandelier(c, 290, 40, scene);
      table(c, 96, 286, 118, scene); table(c, 372, 286, 118, scene);
      guest(c, 238, 286, 1.1, '#221638', '#221638');
      guest(c, 292, 290, 1.05, '#c94f6d', '#f2c14e');
      guest(c, 344, 286, 1.1, '#274b73', '#1c2c42');
      break;
    }
    case 'atelier': {
      windowArch(c, 36, 34, 110, 168, scene, ['#f2a541', '#c94f6d']);
      shelf(c, 392, 40, 170, scene, 3);
      // pegboard of tools
      rr(c, 176, 44, 176, 118, 6); fill(c, '#274b73'); stroke(c, pal.trim, 3);
      const r = rng(scene.seed + 5);
      for (let i = 0; i < 14; i++) {
        const tx = 192 + (i % 5) * 34, ty = 66 + Math.floor(i / 5) * 38;
        drawProp(c, ['key', 'star', 'bell', 'ticket'][i % 4], tx, ty, 0.55, 0, 'none', pal);
      }
      // workbench
      table(c, 120, 262, 340, scene);
      drawProp(c, 'toy', 196, 238, 0.95, 0, 'none', pal);
      drawProp(c, 'kite', 420, 226, 0.8, 0, 'none', pal);
      // rocking horse silhouette
      c.save(); c.translate(84, 330);
      ell(c, 0, -22, 30, 15); fill(c, '#a9713f');
      poly(c, [[22, -32], [40, -48], [46, -34], [30, -20]]); fill(c, '#b9834f');
      c.beginPath(); c.arc(0, 6, 36, 0.35, Math.PI - 0.35); stroke(c, '#7a4e28', 6);
      for (const lx of [-18, 16]) { c.beginPath(); c.moveTo(lx, -12); c.lineTo(lx, 8); stroke(c, '#8a5c33', 6); }
      c.restore();
      garland(c, scene, 14, 18);
      break;
    }
    case 'aquarium': {
      // the great tank
      rr(c, 56, 36, 468, 218, 14); fill(c, 'rgba(23,110,140,0.75)'); stroke(c, pal.trim, 5);
      const g = c.createLinearGradient(0, 36, 0, 254);
      g.addColorStop(0, 'rgba(140,230,220,0.35)'); g.addColorStop(1, 'rgba(8,50,80,0.35)');
      rr(c, 56, 36, 468, 218, 14); fill(c, g);
      const r = rng(scene.seed + 11);
      for (let i = 0; i < 26; i++) { circ(c, 70 + r() * 440, 50 + r() * 190, 1.6 + r() * 3); stroke(c, 'rgba(255,255,255,0.55)', 1.4); }
      for (let i = 0; i < 9; i++) {
        const fx = 100 + r() * 380, fy = 80 + r() * 130;
        c.save(); if (r() < 0.5) { c.translate(fx * 2, 0); c.scale(-1, 1); }
        drawProp(c, 'fish', fx, fy, 0.55 + r() * 0.4, 0, 'none', pal);
        c.restore();
      }
      // coral + weed at tank floor
      for (let i = 0; i < 12; i++) {
        const cx = 76 + i * 40 + r() * 14;
        c.beginPath(); c.moveTo(cx, 252); c.quadraticCurveTo(cx + 8, 224, cx - 4, 206 - r() * 26);
        stroke(c, i % 3 ? '#2e9e6b' : '#e8836b', 5);
        circ(c, cx, 248, 7); fill(c, i % 2 ? '#c94f6d' : '#f28c5a');
      }
      c.beginPath(); c.moveTo(90, 248); c.lineTo(200, 44); stroke(c, 'rgba(255,255,255,0.28)', 16);
      // bar counter with bottles, glasses and stools
      table(c, 120, 292, 340, scene);
      shelf(c, 18, 262, 92, scene, 1); shelf(c, 472, 262, 92, scene, 1);
      for (let i = 0; i < 5; i++) drawProp(c, 'bottle', 168 + i * 62, 272, 0.66, 0, 'none', pal);
      for (let i = 0; i < 4; i++) drawProp(c, 'cup', 198 + i * 62, 284, 0.6, 0, 'none', pal);
      for (let i = 0; i < 5; i++) {
        const sx = 158 + i * 66;
        ell(c, sx, 352, 21, 8); fill(c, '#7a2e4a');
        ell(c, sx, 348, 21, 8); fill(c, '#9c3a5c');
        rr(c, sx - 3, 354, 6, 30, 3); fill(c, pal.trim);
        ell(c, sx, 386, 15, 4); fill(c, pal.dark);
      }
      guest(c, 290, 252, 0.9, '#0f3a4a', '#f2c14e');
      break;
    }
    case 'rooftop': {
      // skyline
      const r = rng(scene.seed + 13);
      c.fillStyle = 'rgba(16,22,48,0.9)';
      let bx = 0;
      while (bx < PANEL_W) { const bw = 34 + r() * 46, bh = 70 + r() * 130; c.fillRect(bx, 300 - bh, bw, bh); bx += bw + 4; }
      c.fillStyle = '#ffd98a';
      for (let i = 0; i < 90; i++) c.fillRect(r() * PANEL_W, 130 + r() * 160, 4, 5);
      // pergola
      for (const px of [70, 500]) { rr(c, px, 96, 10, 208, 3); fill(c, '#4a3220'); }
      rr(c, 44, 82, 492, 12, 4); fill(c, '#5c4030');
      for (let x = 60; x < 530; x += 38) { rr(c, x, 70, 9, 16, 3); fill(c, '#6b4a2e'); }
      garland(c, scene, 96, 34);
      // planters
      for (const px of [36, 452]) {
        rr(c, px, 318, 96, 34, 5); fill(c, '#7a4a34');
        for (let i = 0; i < 4; i++) drawProp(c, 'plant', px + 16 + i * 22, 306, 0.8, 0, 'none', pal);
      }
      table(c, 216, 300, 150, scene);
      guest(c, 290, 262, 0.95, '#2e4278', '#e8836b');
      break;
    }
    case 'arcade': {
      // glass roof arcs
      c.strokeStyle = 'rgba(255,240,200,0.5)'; c.lineWidth = 4;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(290, 316, 330 - i * 52, Math.PI * 1.18, Math.PI * 1.82); c.stroke(); }
      // shop fronts
      for (let i = 0; i < 3; i++) {
        const sx = 26 + i * 186;
        rr(c, sx, 108, 162, 196, 6); fill(c, i % 2 ? pal.wall2 : pal.dark);
        // awning
        for (let a = 0; a < 6; a++) { poly(c, [[sx + a * 27, 108], [sx + a * 27 + 27, 108], [sx + a * 27 + 22, 136], [sx + a * 27 + 5, 136]]); fill(c, a % 2 ? '#f6ecd8' : pal.accent); }
        rr(c, sx + 16, 150, 130, 104, 4); fill(c, 'rgba(255,236,190,0.92)');
        shelf(c, sx + 22, 158, 118, scene, 2);
        rr(c, sx + 58, 262, 46, 42, 4); fill(c, pal.dark);
        circ(c, sx + 96, 284, 3); fill(c, pal.trim);
      }
      garland(c, scene, 62, 24);
      guest(c, 290, 322, 1.0, '#2e7d74', '#f6ecd8');
      break;
    }
    case 'baths': {
      for (let i = 0; i < 3; i++) windowArch(c, 52 + i * 176, 30, 116, 178, scene, ['#bfe3ea', '#e8f2ec']);
      // columns
      for (const px of [196, 372]) {
        rr(c, px, 44, 20, 256, 6); fill(c, '#e8f2ec');
        rr(c, px - 5, 36, 30, 14, 3); fill(c, pal.trim);
        rr(c, px - 5, 292, 30, 14, 3); fill(c, pal.trim);
        for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(px + i * 5, 54); c.lineTo(px + i * 5, 290); stroke(c, 'rgba(90,130,125,0.4)', 2); }
      }
      // pool
      ell(c, 290, 356, 232, 52); fill(c, '#e8f2ec');
      ell(c, 290, 352, 214, 44); fill(c, '#3fa8b8');
      ell(c, 290, 348, 190, 36); fill(c, '#57c4d4');
      c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 2.4;
      for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(150 + i * 56, 346 + (i % 2) * 12, 17, 0.2, Math.PI - 0.6); c.stroke(); }
      // steam
      c.globalAlpha = 0.35; c.fillStyle = '#ffffff';
      const r = rng(scene.seed + 17);
      for (let i = 0; i < 12; i++) { ell(c, 110 + r() * 360, 286 + r() * 40, 26 + r() * 22, 9); c.fill(); }
      c.globalAlpha = 1;
      // towel rail
      rr(c, 452, 216, 104, 6, 3); fill(c, pal.trim);
      rr(c, 464, 222, 34, 52, 4); fill(c, '#f6ecd8'); rr(c, 464, 262, 34, 7, 3); fill(c, pal.accent);
      rr(c, 508, 222, 34, 44, 4); fill(c, '#cfe4dd'); rr(c, 508, 254, 34, 7, 3); fill(c, pal.accent2);
      break;
    }
    case 'cinema': {
      // screen
      rr(c, 130, 34, 320, 178, 8); fill(c, '#101828'); stroke(c, pal.trim, 5);
      const g = c.createRadialGradient(290, 110, 10, 290, 110, 220);
      g.addColorStop(0, '#3d5a8a'); g.addColorStop(1, '#141c30');
      rr(c, 138, 42, 304, 162, 6); fill(c, g);
      const r = rng(scene.seed + 19);
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 40; i++) { circ(c, 150 + r() * 280, 52 + r() * 90, 1.5); c.fill(); }
      poly(c, [[138, 204], [220, 132], [300, 178], [372, 124], [442, 204]]); fill(c, '#1d2c42');
      c.fillStyle = '#ffe9b8'; c.font = 'bold 19px Georgia'; c.textAlign = 'center';
      c.fillText('THE VELVET', 290, 84);
      c.font = '12px Georgia'; c.fillText('· a hotel mystery ·', 290, 104);
      // projector beam
      poly(c, [[290, 252], [150, 60], [430, 60]]); fill(c, 'rgba(255,240,190,0.13)');
      // seat rows
      for (let row = 0; row < 3; row++) {
        const y = 286 + row * 44, n = 7 - row;
        for (let i = 0; i < n; i++) {
          const x = 290 + (i - (n - 1) / 2) * 62;
          rr(c, x - 24, y, 48, 36, 9); fill(c, row % 2 ? '#6b2440' : '#84304f');
          rr(c, x - 24, y, 48, 10, 5); fill(c, 'rgba(255,255,255,0.14)');
        }
      }
      // two heads in the front row
      circ(c, 252, 292, 13); fill(c, '#2a1c22'); circ(c, 330, 292, 13); fill(c, '#3a2430');
      garland(c, scene, 16, 14);
      break;
    }
    case 'terrace': {
      for (let i = 0; i < 3; i++) windowArch(c, 40 + i * 182, 26, 132, 196, scene, ['#31435f', '#7a93ad']);
      // fireplace
      rr(c, 226, 196, 128, 110, 6); fill(c, '#6b4a3a');
      rr(c, 216, 186, 148, 14, 4); fill(c, '#4a3226');
      c.beginPath(); c.arc(290, 306, 40, Math.PI, 0); c.closePath(); fill(c, '#2c1a12');
      for (let i = -1; i <= 1; i++) {
        ell(c, 290 + i * 15, 282 - Math.abs(i) * -6, 11, 24 - Math.abs(i) * 6);
        fill(c, i === 0 ? '#ffb347' : '#e0653a');
      }
      ell(c, 290, 292, 8, 14); fill(c, '#fff3c9');
      rr(c, 258, 300, 64, 8, 4); fill(c, '#4a2c1c');
      garland(c, scene, 196, 12);
      // snowy pines
      for (const px of [66, 514]) {
        for (let i = 0; i < 3; i++) {
          poly(c, [[px - 34 + i * 8, 316 - i * 44], [px + 34 - i * 8, 316 - i * 44], [px, 238 - i * 44]]);
          fill(c, i % 2 ? '#2e5d4f' : '#35705c');
          poly(c, [[px - 20 + i * 6, 292 - i * 44], [px + 20 - i * 6, 292 - i * 44], [px, 252 - i * 44]]);
          fill(c, 'rgba(240,248,255,0.75)');
        }
      }
      table(c, 116, 316, 118, scene); table(c, 352, 316, 118, scene);
      guest(c, 290, 322, 0.95, '#7a2e4a', '#f6ecd8');
      break;
    }
    case 'maproom': {
      // the great map
      rr(c, 118, 30, 344, 196, 6); fill(c, '#e8d9b0'); stroke(c, pal.trim, 6);
      const r = rng(scene.seed + 23);
      for (let i = 0; i < 7; i++) {
        const cx = 160 + r() * 260, cy = 62 + r() * 130;
        ell(c, cx, cy, 30 + r() * 34, 17 + r() * 20); fill(c, i % 2 ? '#a8b877' : '#c9a86a');
        ell(c, cx + 14, cy + 8, 18, 11); fill(c, i % 2 ? '#c9a86a' : '#a8b877');
      }
      c.strokeStyle = 'rgba(120,90,50,0.5)'; c.lineWidth = 1.6;
      for (let x = 150; x < 460; x += 38) { c.beginPath(); c.moveTo(x, 36); c.lineTo(x, 220); c.stroke(); }
      for (let y = 62; y < 226; y += 34) { c.beginPath(); c.moveTo(124, y); c.lineTo(456, y); c.stroke(); }
      // dashed voyage route + pins
      c.setLineDash([6, 5]); c.beginPath();
      c.moveTo(160, 196); c.quadraticCurveTo(280, 92, 420, 150);
      stroke(c, '#b5533c', 3); c.setLineDash([]);
      for (const [px, py] of [[160, 196], [286, 126], [420, 150]]) {
        circ(c, px, py, 6); fill(c, '#c22f4e'); circ(c, px - 2, py - 2, 2); fill(c, '#fff');
      }
      // compass rose
      c.save(); c.translate(428, 66);
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4);
        poly(c, [[0, -19], [4.4, 0], [-4.4, 0]]); fill(c, i % 2 ? pal.trim : '#8a5c33');
      }
      c.restore();
      shelf(c, 14, 60, 92, scene, 4);
      shelf(c, 474, 60, 92, scene, 4);
      table(c, 150, 282, 280, scene);
      drawProp(c, 'globe', 206, 258, 0.85, 0, 'none', pal);
      drawProp(c, 'book', 380, 262, 0.8, 0, 'none', pal);
      chandelier(c, 290, 8, scene);
      break;
    }
    default: break;
  }
}

// Foreground clutter along the bottom edge so no room feels empty.
function foreground(c, scene) {
  const r = rng(scene.seed + 31);
  const kinds = ['plant', 'book', 'jar', 'candle', 'flower'];
  for (const fx of [30, 548]) {
    drawProp(c, 'plant', fx, 392, 1.25, 0, 'none', scene.pal);
  }
  for (let i = 0; i < 5; i++) {
    const x = 84 + i * 104 + r() * 22;
    if (Math.abs(x - 290) < 60) continue;
    drawProp(c, kinds[Math.floor(r() * kinds.length)], x, 404, 0.62, 0, 'none', scene.pal);
  }
}

// Draw one whole panel. `altered` selects original (false) or altered (true).
export function drawScene(c, scene, altered) {
  const { pal } = scene;
  const g = c.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, pal.wall2); g.addColorStop(0.72, pal.wall); g.addColorStop(1, pal.dark);
  c.fillStyle = g; c.fillRect(0, 0, PANEL_W, PANEL_H);
  wallPattern(c, scene);
  // crown moulding + picture rail
  c.fillStyle = pal.trim; c.fillRect(0, 0, PANEL_W, 7);
  c.globalAlpha = 0.55; c.fillRect(0, 12, PANEL_W, 3); c.globalAlpha = 1;
  floorDraw(c, scene);
  hero(c, scene);
  foreground(c, scene);
  // the ten differences, drawn last so they sit cleanly in the scene
  for (const d of scene.diffs) {
    drawProp(c, d.kind, d.x, d.y, 1.06, altered ? 1 : 0, d.change, pal);
  }
  // warm light pools + vignette
  const vg = c.createRadialGradient(290, 196, 150, 290, 215, 420);
  vg.addColorStop(0, 'rgba(255,230,170,0.10)');
  vg.addColorStop(0.75, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.34)');
  c.fillStyle = vg; c.fillRect(0, 0, PANEL_W, PANEL_H);
  c.strokeStyle = pal.trim; c.lineWidth = 3;
  c.strokeRect(1.5, 1.5, PANEL_W - 3, PANEL_H - 3);
}
