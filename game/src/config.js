// LUMEN DRIFT — every tunable number lives here, so balancing the game
// never means hunting through the simulation or the renderer.
export const FIELD = { width: 1280, height: 720 };

export const SHIP = {
  radius: 26,
  accel: 2600,
  maxSpeed: 340,
  drag: 3.2,
  fireInterval: 0.26,
  fireRange: 430,
  boltSpeed: 760,
  boltDamage: 1,
  dashSpeed: 950,
  dashTime: 0.16,
  dashCost: 24,
  dashCooldown: 0.55,
  hitInvuln: 2.0,
  knockback: 170,
};

export const LIGHT = {
  max: 100,
  regenPerSecond: 5,
  emberRestore: 9,
  start: 100,
};

export const LIVES = 3;
export const COMBO_WINDOW = 2.5;
export const COMBO_MAX = 8;
export const RISKY_RADIUS = 95;
export const RISKY_MULTIPLIER = 3;

// One entry per shade kind: how big, how tough, how fast, what it pays.
export const SHADES = {
  wisp: { radius: 15, hp: 1, speed: 118, score: 50, cost: 1, rim: '#7fe7ff', eye: '#dffaff' },
  shade: { radius: 23, hp: 2, speed: 66, score: 100, cost: 2, rim: '#b78cff', eye: '#efe6ff' },
  darter: { radius: 19, hp: 2, speed: 82, score: 150, cost: 3, rim: '#ff9de2', eye: '#ffe9f7' },
  brute: { radius: 40, hp: 5, speed: 36, score: 300, cost: 5, rim: '#ff6b5e', eye: '#ffe1dc' },
};

export const EMBER = {
  radius: 10,
  value: 25,
  fallSpeed: 26,
  lifetime: 12,
  dropChance: 0.55,
};

export const WAVES = {
  baseBudget: 7,
  budgetPerWave: 4,
  spawnIntervalStart: 1.15,
  spawnIntervalMin: 0.34,
  spawnIntervalStep: 0.055,
  breatherSeconds: 2.6,
  emberShower: 6,
  darterFromWave: 2,
  bruteFromWave: 3,
};

export const COLORS = {
  voidTop: '#070a1e',
  voidBottom: '#120a33',
  nebulaA: 'rgba(88, 60, 180, 0.20)',
  nebulaB: 'rgba(24, 120, 140, 0.16)',
  nebulaC: 'rgba(190, 90, 120, 0.12)',
  gold: '#ffc94d',
  goldBright: '#ffe9a8',
  goldDeep: '#e89b1c',
  ink: '#0b0b18',
  hudText: '#ffe9a8',
  hudDim: '#b9a8d8',
  danger: '#ff5a4e',
};

export const SCREENS = {
  title: 'LUMEN DRIFT',
  tagline: 'The last lantern-ship in the dark. Keep the light burning.',
  gameOver: 'THE LIGHT FADES',
};
