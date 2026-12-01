// Staged screenshot scenes. Each scene plays the real rules forward
// from a fresh world with a fixed step and a simple autopilot, so every
// frame is a frame a real game can reach and the same seed always gives
// the same frame. Scenes stage by CONDITION (wave + live shades), not
// by fixed seconds — a fixed run lands in a cleared wave and the frame
// looks empty.
import { stepWorld, startRun, createWorld, nearestShadeTo, nearestEmberTo } from './world.js';
import { SHIP } from './config.js';

const DT = 1 / 60;
const MAX_STEPS = 60 * 150;

// The careful pilot: flee the nearest shade, dash out of close calls,
// otherwise drift toward the nearest ember.
function carefulFrame(world) {
  const ship = world.ship;
  const threat = nearestShadeTo(world, ship.x, ship.y, 220);
  let mx = 0;
  let my = 0;
  let dash = false;
  if (threat) {
    const dx = ship.x - threat.x;
    const dy = ship.y - threat.y;
    const d = Math.hypot(dx, dy) || 1;
    mx = dx / d;
    my = dy / d;
    if (d < 78 && world.light >= SHIP.dashCost && world.dashCooldown <= 0) dash = true;
  } else {
    const ember = nearestEmberTo(world, ship.x, ship.y);
    if (ember) {
      const dx = ember.x - ship.x;
      const dy = ember.y - ship.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 20) {
        mx = dx / d;
        my = dy / d;
      }
    } else {
      // No danger, no ember: hold near the centre.
      const dx = 640 - ship.x;
      const dy = 300 - ship.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 60) {
        mx = dx / d;
        my = dy / d;
      }
    }
  }
  return { mx, my, dash };
}

// The skittish pilot: keep every shade out of firing range, so a wave's
// whole spawn budget piles up on screen at once. It flees the nearest
// shade and dashes out of close calls, but never closes in to fight —
// that is what makes the surge frame dense.
function skittishFrame(world) {
  const ship = world.ship;
  const threat = nearestShadeTo(world, ship.x, ship.y, 1200);
  if (!threat) return { mx: 0, my: 0, dash: false };
  let mx = (ship.x - threat.x) / (Math.hypot(ship.x - threat.x, ship.y - threat.y) || 1);
  let my = (ship.y - threat.y) / (Math.hypot(ship.x - threat.x, ship.y - threat.y) || 1);
  // Near a wall, stop fleeing and dive back toward the middle instead:
  // fleeing along a wall parks the ship in a corner for the screenshot.
  const EDGE = 140;
  if (ship.x < EDGE || ship.x > 1280 - EDGE || ship.y < EDGE || ship.y > 720 - EDGE) {
    const cx = 640 - ship.x;
    const cy = 360 - ship.y;
    const cd = Math.hypot(cx, cy) || 1;
    const d = Math.hypot(ship.x - threat.x, ship.y - threat.y);
    const dash = d < 110 && world.light >= SHIP.dashCost && world.dashCooldown <= 0;
    return { mx: cx / cd, my: cy / cd, dash };
  }
  const len = Math.hypot(mx, my) || 1;
  const d = Math.hypot(ship.x - threat.x, ship.y - threat.y);
  const dash = d < 110 && world.light >= SHIP.dashCost && world.dashCooldown <= 0;
  return { mx: mx / len, my: my / len, dash };
}

// The reckless pilot: chase embers, ignore danger, never dash.
// It gets caught once the waves speed up — that is the game-over shot.
function recklessFrame(world) {
  const ship = world.ship;
  const ember = nearestEmberTo(world, ship.x, ship.y);
  if (!ember) return { mx: 0, my: 0, dash: false };
  const dx = ember.x - ship.x;
  const dy = ember.y - ship.y;
  const d = Math.hypot(dx, dy) || 1;
  return { mx: dx / d, my: dy / d, dash: false };
}

function runUntil(world, pilot, done, maxSteps) {
  const limit = maxSteps || MAX_STEPS;
  for (let i = 0; i < limit; i += 1) {
    if (world.state !== 'playing') break;
    stepWorld(world, pilot(world), DT);
    if (done(world)) break;
  }
  return world;
}

// Title: ambient drift behind the title screen.
export function stageTitle(seed) {
  const world = createWorld(seed);
  for (let i = 0; i < 60 * 10; i += 1) stepWorld(world, { mx: 0, my: 0, dash: false }, DT);
  return world;
}

// Play: early wave, busy field — wave 2 with at least five shades alive.
export function stagePlay(seed) {
  const world = createWorld(seed);
  startRun(world);
  runUntil(world, carefulFrame, (w) => w.wave >= 2 && w.shades.length >= 5);
  return world;
}

// Surge: a later wave, dense — the skittish pilot lets wave 4 pile up
// to at least eight shades alive before the frame is taken.
export function stageSurge(seed) {
  const world = createWorld(seed);
  startRun(world);
  runUntil(world, skittishFrame, (w) => w.wave >= 4 && w.shades.length >= 8);
  return world;
}

// Game over: the reckless pilot is caught out once the waves speed up.
export function stageGameOver(seed) {
  const world = createWorld(seed);
  startRun(world);
  runUntil(world, recklessFrame, () => false);
  return world;
}

export function stageScene(name, seed) {
  if (name === 'title') return stageTitle(seed);
  if (name === 'play') return stagePlay(seed);
  if (name === 'surge') return stageSurge(seed);
  if (name === 'over') return stageGameOver(seed);
  return stageTitle(seed);
}
