// The loop, the screens, and the screenshot mode.
// Live play runs on requestAnimationFrame with a fixed-step accumulator.
// Screenshot mode (?shot=title|play|surge|over&seed=N) stages one scene
// synchronously, renders it once, and stops — headless Chromium then
// captures exactly that frame.
import { createWorld, startRun, stepWorld } from './world.js';
import { render } from './render.js';
import { createInput, syntheticFrame } from './input.js';
import { createAudio } from './audio.js';
import { stageScene } from './shots.js';
import { FIELD } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const audio = createAudio();
const input = createInput(canvas);

function bestFromStorage() {
  try {
    return Number(window.localStorage.getItem('lumen-drift-best') || 0) || 0;
  } catch (err) {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem('lumen-drift-best', String(score));
  } catch (err) {
    // Hosted pages may block storage; the score still shows this run.
  }
}

// --- Screenshot mode ---
const shotName = params.get('shot');
if (shotName) {
  const seed = Number(params.get('seed') || 7);
  const world = stageScene(shotName, seed);
  world.best = Math.max(world.best, 1250);
  render(ctx, world);
  document.title = `LUMEN DRIFT — ${shotName}`;
} else {
  runLive();
}

function runLive() {
  const world = createWorld((Date.now() % 2147483647) | 0);
  world.best = bestFromStorage();
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;

    const actions = input.takeActions();
    if (actions.mute) audio.toggleMute();
    if (world.state === 'title' && (actions.confirm || actions.anyKey)) {
      audio.unlock();
      startRun(world);
    } else if (world.state === 'playing' && actions.pause) {
      world.state = 'paused';
    } else if (world.state === 'paused' && (actions.pause || actions.confirm)) {
      world.state = 'playing';
    } else if (world.state === 'over' && actions.confirm) {
      startRun(world);
    }

    if (world.state === 'playing' || world.state === 'title') {
      while (acc >= STEP) {
        acc -= STEP;
        const frameInput = world.state === 'playing'
          ? input.steeringFrame(world.ship.x, world.ship.y)
          : syntheticFrame(0, 0, false);
        stepWorld(world, frameInput, STEP);
        for (const ev of world.events) playEvent(ev);
        if (world.state === 'over') saveBest(world.best);
      }
    } else {
      // Paused or game over: the world is frozen, but the clock keeps
      // twinkling stars and blinking prompts alive.
      world.time += dt;
      acc = 0;
    }
    render(ctx, world);
  }

  function playEvent(ev) {
    if (ev.type === 'shoot') audio.shoot();
    else if (ev.type === 'kill') audio.kill(ev.combo);
    else if (ev.type === 'ember') audio.ember(ev.combo);
    else if (ev.type === 'risky') audio.risky();
    else if (ev.type === 'hit') audio.hit();
    else if (ev.type === 'dash') audio.dash();
    else if (ev.type === 'wave') audio.waveHorn();
    else if (ev.type === 'over') audio.gameOver();
  }

  requestAnimationFrame(frame);
}
