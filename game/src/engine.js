// Pure game rules for The Velvet Grand Hotel. No DOM in here, so the
// self-test can drive every mode headlessly.

import { SCENES } from './data.js';

export const MODES = [
  { id: 'classic', name: 'Classic', blurb: 'Timer climbs · misses cost time' },
  { id: 'blitz', name: 'Blitz', blurb: '90 seconds · +4s per find' },
  { id: 'zen', name: 'Zen', blurb: 'No timer · no penalties' },
  { id: 'marathon', name: 'Marathon', blurb: 'All 12 scenes · one score' },
];

export const BLITZ_START = 90;
export const BLITZ_BONUS = 4;
export const HINTS_PER_SCENE = 3;

export function newRun(modeId, sceneIndex) {
  return {
    mode: modeId,
    sceneIndex,
    found: new Set(),
    score: 0,
    carryScore: 0, // marathon: banked score from finished scenes
    streak: 0,
    bestStreak: 0,
    misses: 0,
    hintsLeft: HINTS_PER_SCENE,
    hintsUsed: 0,
    elapsed: 0, // seconds spent in this scene
    timeLeft: modeId === 'blitz' ? BLITZ_START : null,
    state: 'playing', // playing | won | lost | paused
    log: [],
    scenesDone: 0,
  };
}

export function sceneOf(run) { return SCENES[run.sceneIndex]; }
export function remaining(run) { return sceneOf(run).diffs.length - run.found.size; }
export function totalScore(run) { return run.carryScore + run.score; }

// One click in panel space. Returns what happened so the shell can react.
export function clickAt(run, x, y) {
  if (run.state !== 'playing') return { type: 'ignored' };
  const scene = sceneOf(run);
  let hit = null;
  let hitDist = Infinity;
  for (const d of scene.diffs) {
    if (run.found.has(d.id)) continue;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < hitDist) { hit = d; hitDist = dist; }
  }
  if (hit) {
    run.found.add(hit.id);
    run.streak += 1;
    run.bestStreak = Math.max(run.bestStreak, run.streak);
    const combo = Math.min(run.streak - 1, 8) * 25;
    const points = 100 + combo;
    run.score += points;
    if (run.mode === 'blitz') run.timeLeft += BLITZ_BONUS;
    run.log.push(hit.label);
    const won = remaining(run) === 0;
    if (won) finishScene(run);
    return { type: 'found', diff: hit, points, won };
  }
  // A miss.
  run.misses += 1;
  run.streak = 0;
  let penalty = 0;
  if (run.mode === 'classic' || run.mode === 'marathon') {
    run.elapsed += 5;
    penalty = Math.min(run.score, 50);
    run.score -= penalty;
  } else if (run.mode === 'blitz') {
    run.timeLeft = Math.max(0, run.timeLeft - 3);
    penalty = Math.min(run.score, 50);
    run.score -= penalty;
    if (run.timeLeft <= 0) run.state = 'lost';
  }
  // Zen: a miss is just a gentle wobble, nothing is taken away.
  return { type: 'miss', penalty };
}

export function useHint(run) {
  if (run.state !== 'playing' || run.hintsLeft <= 0) return null;
  const next = sceneOf(run).diffs.find((d) => !run.found.has(d.id));
  if (!next) return null;
  run.hintsLeft -= 1;
  run.hintsUsed += 1;
  run.streak = 0;
  if (run.mode !== 'zen') run.score = Math.max(0, run.score - 75);
  return next;
}

// Advance clocks by dt seconds. Returns 'timeout' when Blitz runs dry.
export function tick(run, dt) {
  if (run.state !== 'playing') return null;
  run.elapsed += dt;
  if (run.mode === 'blitz') {
    run.timeLeft -= dt;
    if (run.timeLeft <= 0) {
      run.timeLeft = 0;
      run.state = 'lost';
      return 'timeout';
    }
  }
  return null;
}

export function starsFor(run) {
  if (run.misses === 0 && run.hintsUsed === 0) return 3;
  if (run.misses <= 3 && run.hintsUsed <= 1) return 2;
  return 1;
}

function finishScene(run) {
  // Speed bonus, except in Zen where nobody is watching the clock.
  if (run.mode !== 'zen') {
    const par = run.mode === 'blitz' ? Math.max(0, run.timeLeft) * 5 : Math.max(0, 300 - run.elapsed) * 2;
    run.score += Math.round(par);
  }
  run.state = 'won';
  run.scenesDone += 1;
}

// Marathon only: bank this scene and step into the next room.
export function marathonNext(run) {
  if (run.mode !== 'marathon') return false;
  if (run.sceneIndex >= SCENES.length - 1) return false;
  const banked = totalScore(run);
  const done = run.scenesDone;
  const best = run.bestStreak;
  const fresh = newRun('marathon', run.sceneIndex + 1);
  Object.assign(run, fresh);
  run.carryScore = banked;
  run.scenesDone = done;
  run.bestStreak = best;
  return true;
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
