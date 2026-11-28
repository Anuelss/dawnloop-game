// The sky world: a grid of blocks generated from one seed into floating islands that taper to a
// keel underneath, each with dawnsod on top, umber and paleslate below, duskwood trees, cloudstone
// pockets and buried dawn shards. Also the grid's read, write, dig and place operations.
import { AIR, CLOUDSTONE, DAWNSTONE, DAWNSOD, DUSKWOOD, PALESLATE, ROOTSTONE, SHARDSTONE, SHARDS, UMBER, VEILLEAF, WORLD } from './config.js';

/** The large islands, left to right, and the little stepping islets between them. */
const ISLANDS = [
  { cx: 46, half: 18, top: 38, depth: 17, trees: 3 },
  { cx: 86, half: 11, top: 35, depth: 12, trees: 2 },
  { cx: 108, half: 3, top: 36, depth: 5, trees: 0 },
  { cx: 130, half: 15, top: 38, depth: 16, trees: 3 },
  { cx: 155, half: 7, top: 34, depth: 10, trees: 1 },
];

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  // The dawn snapshot: the isle exactly as generation left it, and the shard cells already mined.
  const state = {
    shards: [],
    shardCells: [],
    shardsTaken: new Set(),
    surface: new Int16Array(w),
    islands: ISLANDS,
    original: new Uint8Array(w * h),
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  // Out-of-bounds across is a wall; above and below is open sky, so a fall is a real fall.
  const solidAt = (x, y) => (x < 0 || x >= w ? true : BLOCK_SOLID[get(x, y)]);

  function column(island, x, phase) {
    const n = (x - island.cx) / island.half;
    const edge = Math.max(0, 1 - n * n);
    const wobble = Math.round(Math.sin(n * 3.1 + phase) * 1.2);
    const top = Math.round(island.top + wobble - (1 - edge) * 2);
    const depth = Math.max(2, Math.round(island.depth * (0.2 + 0.8 * edge * edge)));
    return { top, bottom: top + depth };
  }

  function tree(x, groundY) {
    const trunk = 3 + Math.floor(random() * 3);
    for (let i = 1; i <= trunk; i += 1) set(x, groundY - i, DUSKWOOD);
    const crownY = groundY - trunk;
    for (let dy = -2; dy <= 0; dy += 1) {
      const reach = dy === -2 ? 1 : 2;
      for (let dx = -reach; dx <= reach; dx += 1) {
        if (Math.abs(dx) === reach && dy === -2) continue;
        if (get(x + dx, crownY + dy) === AIR) set(x + dx, crownY + dy, VEILLEAF);
      }
    }
    set(x, crownY - 1, VEILLEAF);
  }

  function generate() {
    cells.fill(AIR);
    state.shards.length = 0;
    state.shardCells.length = 0;
    state.shardsTaken.clear();
    state.surface.fill(WORLD.height);

    ISLANDS.forEach((island) => {
      const phase = random() * Math.PI * 2;
      for (let x = Math.max(1, island.cx - island.half); x <= Math.min(w - 2, island.cx + island.half); x += 1) {
        const { top, bottom } = column(island, x, phase);
        state.surface[x] = Math.min(state.surface[x], top);
        for (let y = top; y < Math.min(h - 1, bottom); y += 1) {
          const depth = y - top;
          let id = PALESLATE;
          if (depth === 0) id = DAWNSOD;
          else if (depth < 3) id = UMBER;
          if (y === Math.min(h - 1, bottom) - 1 && depth > 4) id = ROOTSTONE;
          set(x, y, id);
        }
      }
      // Cloudstone pockets hanging in the paleslate: light to look at, light to carry.
      for (let pocket = 0; pocket < 2; pocket += 1) {
        const px = island.cx + Math.round((random() - 0.5) * island.half * 1.2);
        const py = island.top + 5 + Math.floor(random() * Math.max(2, island.depth - 8));
        for (let dy = 0; dy < 2; dy += 1) for (let dx = 0; dx < 2; dx += 1) {
          if (get(px + dx, py + dy) === PALESLATE) set(px + dx, py + dy, CLOUDSTONE);
        }
      }
      // Trees along the crown, kept off the very rim.
      for (let t = 0; t < island.trees; t += 1) {
        const x = island.cx + Math.round((random() - 0.5) * island.half * 1.3);
        const { top } = column(island, x, phase);
        if (get(x, top) === DAWNSOD && get(x, top - 4) === AIR) tree(x, top);
      }
    });

    // Little cloud platforms in the gaps, to aim a jump at.
    for (let i = 0; i < 3; i += 1) {
      const x = 62 + i * 30 + Math.floor(random() * 5);
      const y = 34 + Math.floor(random() * 8);
      for (let dx = 0; dx < 3 + Math.floor(random() * 3); dx += 1) set(x + dx, y, CLOUDSTONE);
    }

    // Dawnstone: warm amber pockets in the paleslate, the only thing that can hold a build
    // across a dawn. Nine of them are buried across the big islands.
    const stoneHosts = ISLANDS.filter((island) => island.half >= 7);
    for (let i = 0; i < 9; i += 1) {
      const island = stoneHosts[i % stoneHosts.length];
      for (let attempt = 0; attempt < 30; attempt += 1) {
        const x = island.cx + Math.round((random() - 0.5) * island.half * 1.4);
        const y = state.surface[x] + 4 + Math.floor(random() * Math.max(3, island.depth - 7));
        if (get(x, y) === PALESLATE) {
          set(x, y, DAWNSTONE);
          break;
        }
      }
    }

    // The dawn shards, buried inside the big islands, spread across the sky.
    const hosts = ISLANDS.filter((island) => island.half >= 7);
    for (let i = 0; i < SHARDS; i += 1) {
      const island = hosts[i % hosts.length];
      let sx = 0;
      let sy = 0;
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const x = Math.max(island.cx - island.half + 2, Math.min(island.cx + island.half - 2, island.cx + Math.round((random() - 0.5) * island.half * 1.5)));
        const topY = state.surface[x];
        const y = topY + 5 + Math.floor(random() * Math.max(3, island.depth - 8));
        if (get(x, y) === PALESLATE) {
          sx = x;
          sy = y;
          break;
        }
      }
      if (sx === 0 && sy === 0) {
        sx = island.cx;
        sy = state.surface[island.cx] + 5;
      }
      set(sx, sy, SHARDSTONE);
      state.shards.push({ x: sx, y: sy });
    }

    state.original.set(cells);
    state.shardCells = state.shards.map((shard) => ({ x: shard.x, y: shard.y }));
  }

  /** Dig a cell; returns the block that was there, or AIR when nothing could be dug. */
  function dig(x, y) {
    const id = get(x, y);
    if (id === AIR || id === ROOTSTONE || !inside(x, y) || BLOCKS_HARDNESS[id] === null) return AIR;
    set(x, y, AIR);
    if (id === SHARDSTONE) {
      state.shards = state.shards.filter((shard) => shard.x !== x || shard.y !== y);
      state.shardsTaken.add(index(x, y));
    }
    return id;
  }

  /** The block this cell held when the day began (the dawn snapshot). */
  function originalAt(x, y) {
    return inside(x, y) ? state.original[index(x, y)] : AIR;
  }

  /**
   * The dawn rewind: every cell returns to its dawn snapshot, except the cells in `anchored`
   * (kept as they are) and shards already mined (they stay gone, so a shard cannot be farmed).
   */
  function rewind(anchored) {
    for (let i = 0; i < cells.length; i += 1) {
      if (anchored.has(i)) continue;
      const before = state.original[i];
      if (before === SHARDSTONE && state.shardsTaken.has(i)) {
        cells[i] = AIR;
        continue;
      }
      cells[i] = before;
    }
    state.shards = state.shardCells.filter((shard) => !state.shardsTaken.has(index(shard.x, shard.y)) && get(shard.x, shard.y) === SHARDSTONE);
  }

  /** Put block `id` into an empty cell; false when the cell is taken or out of the world. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /** The top solid cell of column x, or the deepest row when the column is open sky. */
  function topAt(x) {
    for (let y = 0; y < h; y += 1) if (solidAt(x, y)) return y;
    return h - 1;
  }

  generate();
  return { state, get, set, solid: solidAt, dig, place, topAt, generate, rewind, originalAt, width: w, height: h };
}

// Lookup tables kept beside the grid so the hot loops avoid an object walk.
const BLOCK_SOLID = [false, true, true, true, true, true, true, true, true, true];
const BLOCKS_HARDNESS = [null, 0.22, 0.32, 0.55, 0.48, 0.14, 0.3, 0.8, null, 0.9];
