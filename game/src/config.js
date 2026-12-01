// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Lumen is a little lantern-firefly in a night garden: it gathers dew, dodges gloom wisps,
// and risks the ember blooms that only open near a wisp.

export const FIELD = { width: 1280, height: 720, margin: 36 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 340,
  damping: 5.5,
  dashSpeed: 980,
  dashTime: 0.18,
  dashCooldown: 1.1,
  invulnerable: 1.6,
};

export const LIVES = 3;

/** Dew drops: the steady food of the game. */
export const DEW = {
  radius: 9,
  points: 10,
  maxOnField: 6,
  spawnInterval: 0.8,
};

/** Ember blooms: big points, but they only open beside a wisp and fade fast. */
export const EMBER = {
  radius: 15,
  points: 50,
  maxOnField: 2,
  spawnInterval: 9,
  spawnJitter: 3,
  lifetime: 6,
  nearWisp: 120,
};

/** Gloom wisps: the hunters. One more joins every wave, and they quicken. */
export const WISP = {
  radius: 20,
  baseSpeed: 58,
  speedPerWave: 7,
  maxSpeed: 185,
  countBase: 2,
  countPerWave: 1,
  maxCount: 9,
  respawnDelay: 2.5,
  nearMissBand: 30,
  nearMissReset: 90,
  nearMissPoints: 25,
  scatterPoints: 30,
};

/** The Gloom King: a huge wisp that arrives every third wave. */
export const KING = {
  radius: 46,
  speed: 42,
  scatterPoints: 100,
  everyWave: 3,
};

/** Combo: collecting again within the window raises the multiplier, to x5. */
export const COMBO = { window: 4, max: 5 };

/** Dew to gather before the wave clears and the garden darkens further. */
export const WAVE = { quotaBase: 8, quotaPerWave: 2, clearBonusBase: 50, clearBonusPerWave: 25, bannerTime: 2.2 };

export const POOL = { dew: 8, ember: 2, wisp: 12, particle: 160, floater: 16, star: 90 };

export const PALETTE = {
  backdropTop: '#0b1026',
  backdropBottom: '#131a33',
  grass: '#0e2418',
  grassEdge: '#1d4a2c',
  star: '#cdd8ff',
  text: '#f2f0e4',
  muted: '#9aa3c0',
  gold: '#ffc94d',
  dew: '#7fe3ff',
  ember: '#ff9a3d',
  wisp: '#241a33',
  wispEdge: '#4a3566',
  wispEye: '#ff4d5e',
  king: '#2e1a44',
  kingEdge: '#7a4fd0',
  playerGlow: '#ffe9a3',
  playerBody: '#fff3c4',
  playerFlame: '#ff8a3d',
  panel: 'rgba(12, 16, 34, 0.92)',
  panelEdge: '#3a4470',
  danger: '#ff4d5e',
  heal: '#7fe3a8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lumen.best';
