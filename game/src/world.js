// The simulation: state, waves, spawning, collisions, scoring, combo,
// lives. It knows nothing about the canvas or the DOM — it only takes a
// steering frame per step, so the same code drives live play and the
// staged screenshot scenes.
import { FIELD, SHIP, LIGHT, LIVES, COMBO_WINDOW, COMBO_MAX, RISKY_RADIUS, RISKY_MULTIPLIER, SHADES, EMBER, WAVES } from './config.js';
import { makeRng, range, pick } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      r: range(rng, 0.6, 2.1),
      depth: range(rng, 0.25, 1),
      phase: rng() * Math.PI * 2,
    });
  }
  return {
    rng,
    seed,
    time: 0,
    state: 'title',
    stars,
    ship: freshShip(),
    bullets: [],
    shades: [],
    embers: [],
    particles: [],
    floaters: [],
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    wave: 0,
    waveState: 'idle',
    spawnBudget: 0,
    spawnTimer: 0,
    breatherTimer: 0,
    lives: LIVES,
    light: LIGHT.start,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    shake: 0,
    flash: 0,
    kills: 0,
    embersTaken: 0,
    banner: '',
    bannerTimer: 0,
    events: [],
  };
}

function freshShip() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2 + 90,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    invuln: 0,
    dashing: 0,
  };
}

// Start a fresh run from the title screen.
export function startRun(world) {
  const keepStars = world.stars;
  const seed = world.seed;
  const fresh = createWorld(seed + Math.floor(world.rng() * 100000));
  fresh.stars = keepStars;
  fresh.best = world.best;
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  world.state = 'playing';
  beginWave(world, 1);
  return world;
}

function beginWave(world, n) {
  world.wave = n;
  world.waveState = 'spawning';
  world.spawnBudget = WAVES.baseBudget + WAVES.budgetPerWave * n;
  world.spawnTimer = 0.4;
  world.banner = n === 1 ? 'WAVE 1 — THE DARK STIRS' : `WAVE ${n}`;
  world.bannerTimer = 2.2;
  world.events.push({ type: 'wave', wave: n });
}

function waveInterval(world) {
  return Math.max(
    WAVES.spawnIntervalMin,
    WAVES.spawnIntervalStart - WAVES.spawnIntervalStep * (world.wave - 1),
  );
}

function kindsForWave(wave) {
  const kinds = ['wisp', 'shade'];
  if (wave >= WAVES.darterFromWave) kinds.push('darter');
  if (wave >= WAVES.bruteFromWave) kinds.push('brute');
  return kinds;
}

function spawnShade(world, kind, x, y) {
  const def = SHADES[kind];
  const px = x !== undefined ? x : range(world.rng, 40, FIELD.width - 40);
  const edge = world.rng();
  let py = y !== undefined ? y : -30;
  if (y === undefined) {
    if (edge < 0.5) py = -30;
    else if (edge < 0.75) { py = range(world.rng, 0, FIELD.height); }
    else py = FIELD.height + 30;
  }
  world.shades.push({
    kind,
    x: px,
    y: py,
    vx: 0,
    vy: 0,
    hp: def.hp,
    maxHp: def.hp,
    radius: def.radius,
    speed: def.speed * range(world.rng, 0.9, 1.15),
    phase: world.rng() * Math.PI * 2,
    mode: 'drift',
    modeTimer: range(world.rng, 1.2, 2.4),
    lx: 0,
    ly: 0,
    flash: 0,
  });
}

function spawnEmber(world, x, y, guaranteed) {
  if (!guaranteed && world.rng() > EMBER.dropChance) return;
  world.embers.push({
    x: x !== undefined ? x : range(world.rng, 50, FIELD.width - 50),
    y: y !== undefined ? y : range(world.rng, 60, 260),
    vx: range(world.rng, -12, 12),
    vy: EMBER.fallSpeed,
    age: 0,
    phase: world.rng() * Math.PI * 2,
  });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const s = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      age: 0,
      life: range(world.rng, 0.35, 0.8),
      radius: range(world.rng, 1.5, 3.6),
      color,
    });
  }
}

function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, age: 0, life: 1.1 });
}

function nearestShade(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const s of world.shades) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function nearestEmber(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const e of world.embers) {
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

function killShade(world, shade, index) {
  const def = SHADES[shade.kind];
  const mult = Math.max(1, world.combo);
  const gained = def.score * mult;
  world.score += gained;
  world.kills += 1;
  world.combo = Math.min(COMBO_MAX, world.combo + 1);
  world.comboTimer = COMBO_WINDOW;
  floater(world, shade.x, shade.y - shade.radius, `+${gained}`, '#ffe9a8');
  burst(world, shade.x, shade.y, def.rim, shade.kind === 'brute' ? 26 : 12, 220);
  world.events.push({ type: 'kill', kind: shade.kind, combo: world.combo });
  if (shade.kind === 'brute') {
    spawnShade(world, 'wisp', shade.x - 26, shade.y);
    spawnShade(world, 'wisp', shade.x + 26, shade.y);
    spawnEmber(world, shade.x - 18, shade.y, true);
    spawnEmber(world, shade.x + 18, shade.y, true);
  } else {
    spawnEmber(world, shade.x, shade.y, false);
  }
  world.shades.splice(index, 1);
}

function damageShip(world) {
  const ship = world.ship;
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.flash = 0.45;
  world.shake = 14;
  ship.invuln = SHIP.hitInvuln;
  for (const s of world.shades) {
    const dx = s.x - ship.x;
    const dy = s.y - ship.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 190) {
      s.x += (dx / d) * SHIP.knockback;
      s.y += (dy / d) * SHIP.knockback;
    }
  }
  burst(world, ship.x, ship.y, '#ffc94d', 22, 260);
  world.events.push({ type: 'hit', lives: world.lives });
  if (world.lives <= 0) {
    world.state = 'over';
    world.best = Math.max(world.best, world.score);
    world.events.push({ type: 'over', score: world.score, wave: world.wave });
  }
}

// One fixed step of the simulation.
export function stepWorld(world, frame, dt) {
  world.time += dt;
  world.events.length = 0;
  if (world.state === 'title') {
    driftAmbient(world, dt);
    return world;
  }
  if (world.state !== 'playing') return world;

  const ship = world.ship;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.flash > 0) world.flash -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (ship.invuln > 0) ship.invuln -= dt;
  if (world.dashCooldown > 0) world.dashCooldown -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  // --- Dash ---
  if (frame.dash && world.dashCooldown <= 0 && world.light >= SHIP.dashCost && ship.dashing <= 0) {
    world.light -= SHIP.dashCost;
    world.dashCooldown = SHIP.dashCooldown;
    ship.dashing = SHIP.dashTime;
    ship.invuln = Math.max(ship.invuln, SHIP.dashTime + 0.08);
    world.events.push({ type: 'dash' });
  }
  if (ship.dashing > 0) ship.dashing -= dt;

  // --- Steering ---
  const speed = ship.dashing > 0 ? SHIP.dashSpeed : SHIP.maxSpeed;
  ship.vx += frame.mx * SHIP.accel * dt;
  ship.vy += frame.my * SHIP.accel * dt;
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const v = Math.hypot(ship.vx, ship.vy);
  if (v > speed) {
    ship.vx = (ship.vx / v) * speed;
    ship.vy = (ship.vy / v) * speed;
  }
  ship.x = Math.max(SHIP.radius, Math.min(FIELD.width - SHIP.radius, ship.x + ship.vx * dt));
  ship.y = Math.max(SHIP.radius, Math.min(FIELD.height - SHIP.radius, ship.y + ship.vy * dt));
  if (v > 24) ship.angle = Math.atan2(ship.vy, ship.vx);
  world.light = Math.min(LIGHT.max, world.light + LIGHT.regenPerSecond * dt);

  // --- Auto-fire at the nearest shade in range ---
  world.fireTimer -= dt;
  const target = nearestShade(world, ship.x, ship.y, SHIP.fireRange);
  if (target && world.fireTimer <= 0) {
    world.fireTimer = SHIP.fireInterval;
    const dx = target.x - ship.x;
    const dy = target.y - ship.y;
    const d = Math.hypot(dx, dy) || 1;
    world.bullets.push({
      x: ship.x + (dx / d) * (SHIP.radius + 6),
      y: ship.y + (dy / d) * (SHIP.radius + 6),
      vx: (dx / d) * SHIP.boltSpeed,
      vy: (dy / d) * SHIP.boltSpeed,
      age: 0,
    });
    world.events.push({ type: 'shoot' });
  }

  // --- Spawning ---
  if (world.waveState === 'spawning') {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0 && world.spawnBudget > 0) {
      const kinds = kindsForWave(world.wave).filter((k) => SHADES[k].cost <= world.spawnBudget);
      const kind = pick(world.rng, kinds);
      spawnShade(world, kind);
      world.spawnBudget -= SHADES[kind].cost;
      world.spawnTimer = waveInterval(world);
    }
    if (world.spawnBudget <= 0 && world.shades.length === 0) {
      world.waveState = 'breather';
      world.breatherTimer = WAVES.breatherSeconds;
      for (let i = 0; i < WAVES.emberShower; i += 1) spawnEmber(world, undefined, undefined, true);
      world.events.push({ type: 'waveClear', wave: world.wave });
    }
  } else if (world.waveState === 'breather') {
    world.breatherTimer -= dt;
    if (world.breatherTimer <= 0) beginWave(world, world.wave + 1);
  }

  // --- Bullets ---
  for (let i = world.bullets.length - 1; i >= 0; i -= 1) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.age += dt;
    if (b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20 || b.age > 1.4) {
      world.bullets.splice(i, 1);
      continue;
    }
    for (let j = world.shades.length - 1; j >= 0; j -= 1) {
      const s = world.shades[j];
      const d = Math.hypot(s.x - b.x, s.y - b.y);
      if (d < s.radius + 6) {
        s.hp -= SHIP.boltDamage;
        s.flash = 0.12;
        burst(world, b.x, b.y, '#ffd76a', 4, 120);
        world.bullets.splice(i, 1);
        if (s.hp <= 0) killShade(world, s, j);
        break;
      }
    }
  }

  // --- Shades ---
  for (let j = world.shades.length - 1; j >= 0; j -= 1) {
    const s = world.shades[j];
    if (s.flash > 0) s.flash -= dt;
    const dx = ship.x - s.x;
    const dy = ship.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d;
    const uy = dy / d;
    if (s.kind === 'wisp') {
      s.x += ux * s.speed * dt;
      s.y += uy * s.speed * dt;
    } else if (s.kind === 'shade') {
      const wob = Math.sin(world.time * 2.4 + s.phase) * 0.7;
      s.x += (ux + -uy * wob) * s.speed * dt;
      s.y += (uy + ux * wob) * s.speed * dt;
    } else if (s.kind === 'darter') {
      s.modeTimer -= dt;
      if (s.mode === 'drift') {
        s.x += ux * s.speed * 0.55 * dt;
        s.y += uy * s.speed * 0.55 * dt;
        if (s.modeTimer <= 0 && d < 320) {
          s.mode = 'aim';
          s.modeTimer = 0.55;
          s.lx = ux;
          s.ly = uy;
        }
      } else if (s.mode === 'aim') {
        s.lx = ux;
        s.ly = uy;
        if (s.modeTimer <= 0) {
          s.mode = 'lunge';
          s.modeTimer = 0.42;
        }
      } else {
        s.x += s.lx * s.speed * 4.4 * dt;
        s.y += s.ly * s.speed * 4.4 * dt;
        if (s.modeTimer <= 0) {
          s.mode = 'drift';
          s.modeTimer = range(world.rng, 1.4, 2.6);
        }
      }
    } else {
      s.x += ux * s.speed * dt;
      s.y += uy * s.speed * dt;
    }
    s.x = Math.max(-60, Math.min(FIELD.width + 60, s.x));
    s.y = Math.max(-60, Math.min(FIELD.height + 60, s.y));

    // Touching the ship costs a lantern (unless invulnerable). A shade
    // that rams the ship burns out with no points — ramming is never
    // a way to score.
    if (ship.invuln <= 0 && d < s.radius + SHIP.radius - 6) {
      burst(world, s.x, s.y, SHADES[s.kind].rim, 10, 200);
      world.shades.splice(j, 1);
      damageShip(world);
      if (world.state !== 'playing') return world;
    }
  }

  // --- Embers ---
  for (let i = world.embers.length - 1; i >= 0; i -= 1) {
    const e = world.embers[i];
    e.age += dt;
    e.x += e.vx * dt + Math.sin(world.time * 1.8 + e.phase) * 12 * dt;
    e.y += e.vy * dt;
    if (e.age > EMBER.lifetime || e.y > FIELD.height + 20) {
      world.embers.splice(i, 1);
      continue;
    }
    const d = Math.hypot(e.x - ship.x, e.y - ship.y);
    if (d < EMBER.radius + SHIP.radius) {
      const near = nearestShade(world, e.x, e.y, RISKY_RADIUS);
      const risky = near !== null;
      const gained = EMBER.value * (risky ? RISKY_MULTIPLIER : 1);
      world.score += gained;
      world.embersTaken += 1;
      world.light = Math.min(LIGHT.max, world.light + LIGHT.emberRestore);
      floater(world, e.x, e.y - 14, risky ? `RISKY +${gained}` : `+${gained}`, risky ? '#ff9de2' : '#ffd76a');
      world.events.push({ type: risky ? 'risky' : 'ember', combo: world.combo });
      world.embers.splice(i, 1);
    }
  }

  // --- Particles and floaters ---
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-2.4 * dt);
    p.vy *= Math.exp(-2.4 * dt);
    if (p.age >= p.life) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i -= 1) {
    const f = world.floaters[i];
    f.age += dt;
    f.y -= 34 * dt;
    if (f.age >= f.life) world.floaters.splice(i, 1);
  }

  return world;
}

// The title screen's harmless drift: a few shades and embers wander.
function driftAmbient(world, dt) {
  world.time += dt;
  if (world.shades.length < 7 && world.rng() < dt * 1.5) {
    spawnShade(world, pick(world.rng, ['wisp', 'shade']));
  }
  if (world.embers.length < 5 && world.rng() < dt * 0.8) {
    spawnEmber(world, undefined, undefined, true);
  }
  for (const s of world.shades) {
    s.x += Math.sin(world.time * 0.5 + s.phase) * 22 * dt;
    s.y += 14 * dt;
    if (s.y > FIELD.height + 50) {
      s.y = -40;
      s.x = range(world.rng, 40, FIELD.width - 40);
    }
  }
  for (const e of world.embers) {
    e.y += 18 * dt;
    if (e.y > FIELD.height + 20) e.y = -20;
  }
}

// Helpers the staged scenes use to read the world.
export function shadeCount(world) {
  return world.shades.length;
}

export function nearestShadeTo(world, x, y, maxDist) {
  return nearestShade(world, x, y, maxDist);
}

export function nearestEmberTo(world, x, y) {
  return nearestEmber(world, x, y);
}
