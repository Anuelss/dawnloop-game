// Every number that shapes DAWNLOOP lives here: the frame the game is drawn on, the size of a tile
// and of the sky world, the player's body and movement, and each block kind's colours, hardness and
// what it leaves in the inventory. Tiles are the unit of length, seconds the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface in pixels; the canvas is letterboxed into the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 32;
/** The sky world, in tiles: wide enough for several islands, deep enough for a long fall. */
export const WORLD = { width: 168, height: 94, skyTop: 10 };
/** How many dawn shards a world hides. */
export const SHARDS = 8;
/** The three lanterns a wanderer carries: each fall into the void costs one. */
export const LANTERNS = 3;
/** Seconds of play before the dawn rewinds the isle: long enough to explore, mine and anchor. */
export const DAWN_LENGTH = 110;
/** How long the rewind transition runs, in seconds. */
export const REWIND_TIME = 2.4;
/** The last seconds of the cycle, when the HUD and the sky warn. */
export const DAWN_WARNING = 12;
/** The last seconds, when the warning turns urgent. */
export const DAWN_URGENT = 5;
/** Dawnstone earned for each dawn shard brought home. */
export const SHARD_DAWNSTONE = 1;
/** The most connected blocks one Dawnstone can anchor at once. */
export const ANCHOR_MAX = 72;

export const AIR = 0;
export const DAWNSOD = 1;
export const UMBER = 2;
export const PALESLATE = 3;
export const DUSKWOOD = 4;
export const VEILLEAF = 5;
export const CLOUDSTONE = 6;
export const SHARDSTONE = 7;
export const ROOTSTONE = 8;
export const DAWNSTONE = 9;

/**
 * Each block kind: its name, its three shading colours, whether it is solid ground, how many seconds
 * it takes to mine, what it leaves behind (another id, or itself), and whether it lights its corner of
 * the sky. `null` hardness means it can never be mined.
 */
export const BLOCKS = [
  { name: 'Sky', solid: false, hardness: null, base: null, light: null, dark: null, drops: null, glow: false },
  { name: 'Dawnsod', solid: true, hardness: 0.22, base: '#6f9a4c', light: '#a8d06a', dark: '#4f7136', drops: UMBER, glow: false },
  { name: 'Umber', solid: true, hardness: 0.32, base: '#96603f', light: '#bd7c50', dark: '#6b4029', drops: UMBER, glow: false },
  { name: 'Paleslate', solid: true, hardness: 0.55, base: '#767b8e', light: '#9ea3b6', dark: '#555969', drops: PALESLATE, glow: false },
  { name: 'Duskwood', solid: true, hardness: 0.48, base: '#6a4152', light: '#956075', dark: '#452838', drops: DUSKWOOD, glow: false },
  { name: 'Veilleaf', solid: true, hardness: 0.14, base: '#4b8f6b', light: '#7cc79a', dark: '#356b4d', drops: VEILLEAF, glow: false },
  { name: 'Cloudstone', solid: true, hardness: 0.3, base: '#c8dcea', light: '#eef7ff', dark: '#9ab8cd', drops: CLOUDSTONE, glow: false },
  { name: 'Shardstone', solid: true, hardness: 0.8, base: '#46556f', light: '#8ff5dc', dark: '#2c3748', drops: SHARDSTONE, glow: true },
  { name: 'Rootstone', solid: true, hardness: null, base: '#3a2c4e', light: '#5a4870', dark: '#241a33', drops: null, glow: false },
  { name: 'Dawnstone', solid: true, hardness: 0.9, base: '#4a4234', light: '#ffcf6a', dark: '#2e2922', drops: DAWNSTONE, glow: true },
];

/** The blocks the hotbar offers, in slot order (keys 1 to 6, or the mouse wheel). */
export const HOTBAR = [UMBER, PALESLATE, DUSKWOOD, VEILLEAF, CLOUDSTONE, SHARDSTONE];

/** What a wanderer sets out with: enough to bridge a gap, not enough to forget the mines. */
export const STARTING = { [UMBER]: 24, [PALESLATE]: 12, [DUSKWOOD]: 6, [VEILLEAF]: 0, [CLOUDSTONE]: 6, [SHARDSTONE]: 0, [DAWNSTONE]: 2 };

export const PLAYER = {
  width: 0.78,
  height: 1.7,
  runSpeed: 7.4,
  groundAccel: 78,
  airAccel: 52,
  friction: 84,
  gravity: 42,
  jumpSpeed: 13.4,
  jumpCut: 0.45,
  maxFall: 31,
  coyote: 0.1,
  jumpBuffer: 0.12,
  reach: 5.2,
};

/** Mining and placing rhythm: one placement while the button is held every this many seconds. */
export const PLACE_REPEAT = 0.14;
export const BEST_KEY = 'dawnloop-best';
