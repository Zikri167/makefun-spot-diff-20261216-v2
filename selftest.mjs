// Deterministic self-test for The Velvet Grand Hotel.
// Drives the pure engine and validates the scene catalogue. No DOM needed.
import { SCENES, PANEL_W, PANEL_H, TOTAL_DIFFS } from './game/src/data.js';
import {
  MODES, newRun, clickAt, useHint, tick, remaining, starsFor,
  marathonNext, totalScore, BLITZ_START, BLITZ_BONUS, HINTS_PER_SCENE,
} from './game/src/engine.js';

let checks = 0;
function ok(cond, label) {
  checks += 1;
  if (!cond) throw new Error(`FAIL: ${label}`);
}
function eq(a, b, label) { ok(a === b, `${label} (got ${a}, want ${b})`); }

// ---- catalogue shape ----
eq(SCENES.length, 12, 'exactly 12 scenes');
eq(TOTAL_DIFFS, 120, 'exactly 120 differences');
const ids = new Set();
const sceneIds = new Set();
const changes = new Set();
for (const scene of SCENES) {
  ok(!sceneIds.has(scene.id), `scene id unique: ${scene.id}`);
  sceneIds.add(scene.id);
  eq(scene.diffs.length, 10, `${scene.id} has exactly 10 differences`);
  ok(scene.name.length > 3 && scene.sub.length > 8, `${scene.id} has name + subtitle`);
  for (const d of scene.diffs) {
    ok(!ids.has(d.id), `diff id unique: ${d.id}`);
    ids.add(d.id);
    changes.add(d.change);
    ok(d.x >= 36 && d.x <= PANEL_W - 36, `${d.id} x inside panel`);
    ok(d.y >= 36 && d.y <= PANEL_H - 36, `${d.id} y inside panel`);
    ok(d.r >= 28 && d.r <= 40, `${d.id} click radius sane`);
    ok(d.label.length > 12, `${d.id} has a descriptive label`);
  }
  // no two differences in a room may crowd each other
  for (let i = 0; i < scene.diffs.length; i++) {
    for (let j = i + 1; j < scene.diffs.length; j++) {
      const a = scene.diffs[i], b = scene.diffs[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      ok(dist >= 72, `${scene.id}: ${a.id} vs ${b.id} spaced ${Math.round(dist)}px >= 72`);
    }
  }
  const kinds = new Set(scene.diffs.map((d) => d.kind));
  ok(kinds.size >= 8, `${scene.id} uses varied prop kinds (${kinds.size})`);
}
eq(ids.size, 120, '120 unique difference ids');
for (const c of ['gone', 'add', 'color', 'size', 'shift', 'pattern', 'text', 'count']) {
  ok(changes.has(c), `change type present somewhere: ${c}`);
}
eq(new Set(SCENES.map((s) => s.hero)).size, 12, '12 distinct room set-pieces');
eq(new Set(SCENES.map((s) => s.pal.wall)).size, 12, '12 distinct wall palettes');

// ---- modes exist ----
eq(MODES.length, 4, 'exactly 4 modes');
eq(MODES.map((m) => m.id).join(','), 'classic,blitz,zen,marathon', 'mode ids');

// ---- classic: scoring, streak, miss penalty, win ----
{
  const run = newRun('classic', 0);
  eq(remaining(run), 10, 'classic starts with 10 remaining');
  const d0 = SCENES[0].diffs[0];
  const r1 = clickAt(run, d0.x, d0.y);
  eq(r1.type, 'found', 'click on a difference finds it');
  eq(r1.points, 100, 'first find is 100 points');
  const d1 = SCENES[0].diffs[1];
  const r2 = clickAt(run, d1.x, d1.y);
  eq(r2.points, 125, 'streak combo adds 25 on second find');
  eq(run.streak, 2, 'streak is 2');
  eq(clickAt(run, d1.x, d1.y).type, 'miss', 're-clicking a found spot is a miss');
  eq(run.streak, 0, 'miss resets the streak');
  ok(run.elapsed >= 5, 'classic miss adds 5 seconds');
  eq(run.score, 175, 'classic miss takes 50 points (225-50)');
  eq(run.log.length, 2, 'found-log records descriptions');
  // finish the room
  for (const d of SCENES[0].diffs.slice(2)) clickAt(run, d.x, d.y);
  eq(run.state, 'won', 'finding all 10 wins the scene');
  eq(remaining(run), 0, 'nothing remains after a win');
  ok(run.score > 1000, 'win score includes finds + speed bonus');
  eq(clickAt(run, 10, 10).type, 'ignored', 'clicks after a win are ignored');
}

// ---- hint economy ----
{
  const run = newRun('classic', 1);
  const hinted = useHint(run);
  ok(hinted && hinted.id === SCENES[1].diffs[0].id, 'hint points at an unfound difference');
  eq(run.hintsLeft, HINTS_PER_SCENE - 1, 'hint consumes one charge');
  useHint(run); useHint(run);
  eq(useHint(run), null, 'hints run out');
  eq(run.hintsUsed, 3, 'hints used counted');
}

// ---- blitz: countdown, bonus, timeout ----
{
  const run = newRun('blitz', 2);
  eq(run.timeLeft, BLITZ_START, 'blitz starts at 90s');
  tick(run, 10);
  eq(run.timeLeft, 80, 'blitz clock counts down');
  const d = SCENES[2].diffs[0];
  clickAt(run, d.x, d.y);
  eq(run.timeLeft, 80 + BLITZ_BONUS, 'blitz find adds bonus seconds');
  clickAt(run, 5, 5);
  eq(run.timeLeft, 80 + BLITZ_BONUS - 3, 'blitz miss burns 3 seconds');
  const res = tick(run, 999);
  eq(res, 'timeout', 'blitz timeout reported');
  eq(run.state, 'lost', 'blitz timeout loses the scene');
}

// ---- zen: no timer, no penalties ----
{
  const run = newRun('zen', 3);
  eq(run.timeLeft, null, 'zen has no countdown');
  const d = SCENES[3].diffs[0];
  clickAt(run, d.x, d.y);
  const scoreBefore = run.score;
  clickAt(run, 5, 5);
  eq(run.score, scoreBefore, 'zen miss takes no points');
  eq(run.elapsed, 0, 'zen miss adds no time');
  useHint(run);
  eq(run.score, scoreBefore, 'zen hint is free');
  for (const dd of SCENES[3].diffs.slice(1)) clickAt(run, dd.x, dd.y);
  eq(run.state, 'won', 'zen scene can be won');
}

// ---- marathon: cumulative score across scenes ----
{
  const run = newRun('marathon', 0);
  for (const d of SCENES[0].diffs) clickAt(run, d.x, d.y);
  eq(run.state, 'won', 'marathon scene 1 won');
  const banked = totalScore(run);
  ok(banked > 0, 'marathon banked a score');
  ok(marathonNext(run), 'marathon advances to scene 2');
  eq(run.sceneIndex, 1, 'now in scene 2');
  eq(run.found.size, 0, 'found set resets per scene');
  eq(totalScore(run), banked, 'marathon score carries over');
  eq(run.scenesDone, 1, 'scenes-done counted');
  const d = SCENES[1].diffs[0];
  clickAt(run, d.x, d.y);
  ok(totalScore(run) > banked, 'marathon score keeps accumulating');
  const last = newRun('marathon', 11);
  eq(marathonNext(last), false, 'marathon stops after the last room');
}

// ---- stars + pause safety ----
{
  const clean = newRun('classic', 4);
  for (const d of SCENES[4].diffs) clickAt(clean, d.x, d.y);
  eq(starsFor(clean), 3, 'flawless run earns 3 stars');
  const messy = newRun('classic', 4);
  for (let i = 0; i < 6; i++) clickAt(messy, 4, 4);
  useHint(messy); useHint(messy);
  for (const d of SCENES[4].diffs) clickAt(messy, d.x, d.y);
  eq(starsFor(messy), 1, 'messy run earns 1 star');
  const paused = newRun('classic', 5);
  paused.state = 'paused';
  eq(clickAt(paused, SCENES[5].diffs[0].x, SCENES[5].diffs[0].y).type, 'ignored', 'paused clicks ignored');
  eq(tick(paused, 5), null, 'paused clock does not tick');
  eq(paused.elapsed, 0, 'paused elapsed stays put');
}

// ---- every scene is winnable by clicking its own coordinates ----
for (let i = 0; i < SCENES.length; i++) {
  const run = newRun('classic', i);
  for (const d of SCENES[i].diffs) {
    eq(clickAt(run, d.x, d.y).type, 'found', `${d.id} clickable at its centre`);
  }
  eq(run.state, 'won', `${SCENES[i].id} winnable`);
}

console.log(`selftest OK — ${checks} checks passed (12 scenes x 10 = 120 differences, 4 modes)`);
