// Eclipse Frontier — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The surface world is larger than the screen; the camera follows the rover. */
export const SURFACE = { width: 1760, height: 1080 };

export const ROVER = {
  radius: 16,
  thrust: 620,
  drag: 1.6,
  /** Stronger drag with no steering input, so the rover stops where the
   *  player leaves it instead of coasting past a gate while they wait. */
  brakeDrag: 5,
  maxSpeed: 300,
  scanRange: 110,
  collectRange: 34,
  gateRange: 90,
};

export const SHIP = {
  /** Seconds a travel hop takes on screen. */
  travelSeconds: 2.6,
};

/** The light cycle: each planet's phase comes from the global clock plus its own offset. */
export const CYCLE = {
  /** Holding T fast-forwards time this many times faster. */
  fastForward: 4,
};

/** Resource caps and starting values. */
export const START = {
  energy: 100,
  fuel: 100,
  minerals: 0,
  research: 0,
  hull: 100,
};
export const MAX = { energy: 100, fuel: 100, hull: 100 };

/** Energy per second on the map / surface, by light phase. Positive is regeneration. */
export const ENERGY_FLOW = {
  sunlit: 2.0,
  dusk: 0.5,
  eclipse: -1.0,
  dark: -2.0,
  total: -3.0,
};
/** With the Eclipse Shield, dark and total drain is halved. */
export const SHIELD_DARK_FACTOR = 0.5;
/** With the Solar Collector, sunlit regeneration doubles. */
export const COLLECTOR_FACTOR = 2;

export const COST = {
  scan: 5,
  gate: 20,
  gateWithCore: 10,
  refuelMinerals: 10,
  refuelFuel: 40,
  repairMinerals: 5,
  repairHull: 25,
};

/** Hull and energy lost by touching a hazard; halved with the Eclipse Shield. */
export const HAZARD = { hull: 5, energy: 3, cooldown: 1.0 };

/** The Lumen Archive's discovery categories. */
export const CATEGORIES = ['PLANET', 'LIFE', 'MINERAL', 'TECH', 'SIGNAL', 'ECLIPSE', 'HISTORY'];

export const PALETTE = {
  backdrop: '#05070f',
  deep: '#0a0e1d',
  panel: '#121829',
  panelEdge: '#2a3552',
  panelBright: '#1a2340',
  text: '#eef1f5',
  bright: '#ffffff',
  muted: '#8b93a3',
  dim: '#5a6376',
  gold: '#f2c94c',
  cyan: '#4fc3f7',
  teal: '#3ddc97',
  violet: '#b388ff',
  rose: '#ff6b81',
  orange: '#ff9f43',
  red: '#e5534b',
  green: '#7be495',
  energy: '#ffd94d',
  fuel: '#ff9f43',
  mineral: '#4fc3f7',
  research: '#b388ff',
  hull: '#7be495',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the expedition save and the completed count live (this browser only). */
export const SAVE_KEY = 'eclipse-frontier.save.v1';
export const BEST_KEY = 'eclipse-frontier.completed';
