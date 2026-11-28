// The rules of a run: the sky world, the wanderer, the inventory, the dawn shards, the lanterns,
// the dawn countdown and its rewind. At dawn the isle returns to the shape generation gave it,
// except the cells the player anchored with Dawnstone; the inventory crosses the dawn intact.
import {
  AIR, ANCHOR_MAX, BLOCKS, DAWNSTONE, DAWNSOD, DAWN_LENGTH, DAWN_URGENT, DAWN_WARNING, HOTBAR, LANTERNS, PLACE_REPEAT, PLAYER,
  REWIND_TIME, SHARDS, SHARDSTONE, SHARD_DAWNSTONE, STARTING, STEP, TILE, UMBER, VIEW, WORLD,
} from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createParticles } from './particles.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_REWIND = 'rewind';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random, audio) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const particles = createParticles();
  const anchored = new Set();
  const run = {
    mode: MODE_TITLE,
    time: 0,
    day: 1,
    dawnTimer: DAWN_LENGTH,
    rewindProgress: 0,
    rewindApplied: false,
    dawnWarnStage: 0,
    anchorFlash: 0,
    shards: 0,
    slot: 0,
    carried: {},
    lanterns: LANTERNS,
    dug: 0,
    placed: 0,
    message: '',
    messageTime: 0,
    mineTarget: null,
    mineProgress: 0,
    placeCooldown: 0,
    tickTime: 0,
    falls: 0,
  };
  const camera = { x: 0, y: 0 };
  const spawn = { x: Math.floor(WORLD.width * 0.28), y: 0 };

  function say(text, seconds = 2.6) {
    run.message = text;
    run.messageTime = seconds;
  }

  function reset() {
    world.generate();
    anchored.clear();
    spawn.x = 46;
    spawn.y = world.topAt(spawn.x);
    player.spawn(spawn.x);
    Object.assign(run, {
      time: 0,
      day: 1,
      dawnTimer: DAWN_LENGTH,
      rewindProgress: 0,
      rewindApplied: false,
      dawnWarnStage: 0,
      anchorFlash: 0,
      shards: 0,
      slot: 0,
      carried: { ...STARTING },
      lanterns: LANTERNS,
      dug: 0,
      placed: 0,
      message: '',
      messageTime: 0,
      mineTarget: null,
      mineProgress: 0,
      placeCooldown: 0,
      tickTime: 0,
      falls: 0,
    });
    particles.list.length = 0;
    snapCamera();
  }

  function snapCamera() {
    const b = player.body;
    camera.x = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
    camera.y = (b.y + PLAYER.height / 2) * TILE - VIEW.height / 2;
    clampCamera();
  }

  function clampCamera() {
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  /** Ease the camera toward the wanderer, a little ahead of where the face points. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2 + b.facing * 46;
    const ty = (b.y + PLAYER.height / 2) * TILE - VIEW.height / 2 + Math.max(-40, Math.min(40, b.vy * 5));
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    clampCamera();
  }

  /** The cell under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function blockName(id) {
    return BLOCKS[id]?.name ?? 'Sky';
  }

  function isAnchored(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= world.width || cy >= world.height) return false;
    return anchored.has(cy * world.width + cx);
  }

  function anchoredCount() {
    return anchored.size;
  }

  /** Dig a cell and book what it leaves; true when a block was removed. */
  function digAt(cx, cy) {
    if (!player.reaches(cx, cy)) return false;
    const id = world.dig(cx, cy);
    if (id === AIR) return false;
    run.dug += 1;
    anchored.delete(cy * world.width + cx);
    const block = BLOCKS[id];
    particles.blockBreak(cx, cy, block);
    if (id === SHARDSTONE) {
      run.shards += 1;
      run.carried[SHARDSTONE] = (run.carried[SHARDSTONE] ?? 0) + 1;
      run.carried[DAWNSTONE] = (run.carried[DAWNSTONE] ?? 0) + SHARD_DAWNSTONE;
      particles.shard(cx, cy);
      audio.shard();
      say(run.shards === SHARDS ? 'The last shard! DAYBREAK is here.' : `Dawn shard ${run.shards} of ${SHARDS}  ·  +1 Dawnstone`);
      if (run.shards >= SHARDS) {
        run.mode = MODE_WON;
        audio.win();
      }
    } else {
      const drop = id === DAWNSOD ? UMBER : block.drops;
      if (drop !== null) run.carried[drop] = (run.carried[drop] ?? 0) + 1;
      audio.digBreak();
    }
    return true;
  }

  function placeAt(cx, cy) {
    const id = HOTBAR[run.slot];
    if ((run.carried[id] ?? 0) <= 0) return false;
    if (!player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    particles.place(cx, cy, BLOCKS[id]);
    audio.place();
    return true;
  }

  /**
   * Spend one Dawnstone to anchor the connected run of player-placed blocks at (cx, cy), up to
   * ANCHOR_MAX of them. Anchored cells keep their blocks through the dawn rewind.
   */
  function anchorAt(cx, cy) {
    const id = world.get(cx, cy);
    if (id === AIR) {
      say('Aim at a block you placed.');
      return false;
    }
    if (id === world.originalAt(cx, cy)) {
      say('Only blocks you placed can be anchored.');
      return false;
    }
    if (!player.reaches(cx, cy)) {
      say('Too far to anchor.');
      return false;
    }
    if ((run.carried[DAWNSTONE] ?? 0) <= 0) {
      say('No Dawnstone left to anchor with.');
      return false;
    }

    const cells = [];
    const seen = new Set([cy * world.width + cx]);
    const stack = [{ x: cx, y: cy }];
    while (stack.length > 0 && cells.length < ANCHOR_MAX) {
      const cell = stack.pop();
      const cellId = world.get(cell.x, cell.y);
      if (cellId === AIR || cellId === world.originalAt(cell.x, cell.y)) continue;
      cells.push(cell);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const nx = cell.x + dx;
        const ny = cell.y + dy;
        const key = ny * world.width + nx;
        if (!seen.has(key) && nx >= 0 && ny >= 0 && nx < world.width && ny < world.height) {
          seen.add(key);
          stack.push({ x: nx, y: ny });
        }
      });
    }

    let added = 0;
    cells.forEach((cell) => {
      const key = cell.y * world.width + cell.x;
      if (!anchored.has(key)) {
        anchored.add(key);
        added += 1;
      }
    });
    if (added === 0) {
      say('This structure is already anchored.');
      return false;
    }
    run.carried[DAWNSTONE] -= 1;
    run.anchorFlash = 0.45;
    particles.anchor(cells);
    audio.anchor();
    say(`Anchored ${added} block${added === 1 ? '' : 's'}  ·  they outlive the dawn`, 3.2);
    return true;
  }

  /** Anchor the structure under a point of the screen (what pressing F does). */
  function anchor(mouse) {
    const cell = cellAt(mouse.x, mouse.y);
    return anchorAt(cell.x, cell.y);
  }

  /** The mining progress at a cell, 0 to 1, for the crack overlay. */
  function mineFraction() {
    const target = run.mineTarget;
    if (!target) return 0;
    const hardness = BLOCKS[world.get(target.x, target.y)]?.hardness;
    if (!hardness) return 0;
    return Math.min(1, run.mineProgress / hardness);
  }

  function fall() {
    run.falls += 1;
    run.lanterns -= 1;
    run.mineTarget = null;
    run.mineProgress = 0;
    audio.hurt();
    if (run.lanterns <= 0) {
      run.mode = MODE_LOST;
      say('The dawn slips away.');
      return;
    }
    player.spawn(spawn.x);
    particles.dust(spawn.x, spawn.y);
    snapCamera();
    say(`A lantern went out. ${run.lanterns} left.`, 3);
  }

  /** The rewind itself: put the isle back and stand the wanderer at the day's start. */
  function applyRewind() {
    world.rewind(anchored);
    run.mineTarget = null;
    run.mineProgress = 0;
    player.spawn(spawn.x);
    snapCamera();
    particles.rewindBurst(player.body.x, player.body.y);
  }

  function beginRewind() {
    run.mode = MODE_REWIND;
    run.rewindProgress = 0;
    run.rewindApplied = false;
    run.mineTarget = null;
    run.mineProgress = 0;
    particles.rewindBurst(camera.x / TILE + VIEW.width / TILE / 2, camera.y / TILE + VIEW.height / TILE / 2);
    audio.rewind();
  }

  function stepRewind(dt) {
    run.rewindProgress += dt / REWIND_TIME;
    if (!run.rewindApplied && run.rewindProgress >= 0.42) {
      applyRewind();
      run.rewindApplied = true;
    }
    particles.update(dt);
    if (run.rewindProgress >= 1) {
      run.rewindProgress = 0;
      run.rewindApplied = false;
      run.mode = MODE_PLAY;
      run.day += 1;
      run.dawnTimer = DAWN_LENGTH;
      run.dawnWarnStage = 0;
      audio.renew();
      const held = anchoredCount();
      say(held > 0 ? `Day ${run.day}. ${held} anchored block${held === 1 ? '' : 's'} held the isle.` : `Day ${run.day}. The isle remembers its first shape.`, 4);
    }
  }

  /** One step of play (or of the dawn rewind). */
  function step(dt, controls) {
    if (run.mode === MODE_REWIND) {
      stepRewind(dt);
      return;
    }
    if (run.mode !== MODE_PLAY) return;

    run.time += dt;
    run.anchorFlash = Math.max(0, run.anchorFlash - dt);
    run.dawnTimer = Math.max(0, run.dawnTimer - dt);
    if (run.dawnTimer === 0) {
      beginRewind();
      return;
    }
    if (run.dawnWarnStage === 0 && run.dawnTimer <= DAWN_WARNING) {
      run.dawnWarnStage = 1;
      say(`Dawn in ${Math.ceil(run.dawnTimer)}s  ·  anchor what must last`, 3.2);
      audio.warn();
    } else if (run.dawnWarnStage === 1 && run.dawnTimer <= DAWN_URGENT) {
      run.dawnWarnStage = 2;
      say('Dawn in 5s — the isle is about to rewind!', 2.6);
      audio.warn();
    }
    run.messageTime = Math.max(0, run.messageTime - dt);
    if (run.messageTime === 0) run.message = '';
    run.placeCooldown = Math.max(0, run.placeCooldown - dt);
    run.tickTime = Math.max(0, run.tickTime - dt);

    const event = player.update(dt, controls.move, controls.jump);
    if (event === 'jump') audio.jump();
    if (event === 'land') {
      audio.land();
      const b = player.body;
      particles.dust(b.x + PLAYER.width / 2, b.y + PLAYER.height);
    }

    if (controls.slot >= 0) {
      run.slot = Math.max(0, Math.min(HOTBAR.length - 1, controls.slot));
      audio.click();
    }

    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    const id = world.get(cell.x, cell.y);
    const hardness = BLOCKS[id]?.hardness ?? null;

    if (controls.mine && hardness !== null) {
      if (!player.reaches(cell.x, cell.y)) {
        run.mineTarget = null;
        run.mineProgress = 0;
      } else {
        if (!run.mineTarget || run.mineTarget.x !== cell.x || run.mineTarget.y !== cell.y) {
          run.mineTarget = { x: cell.x, y: cell.y };
          run.mineProgress = 0;
        }
        run.mineProgress += dt;
        if (run.tickTime === 0) {
          run.tickTime = 0.13;
          audio.digTick();
        }
        if (run.mineProgress >= hardness) {
          digAt(cell.x, cell.y);
          run.mineProgress = 0;
        }
      }
    } else {
      run.mineTarget = null;
      run.mineProgress = 0;
    }

    const wantsPlace = controls.place && run.placeCooldown === 0;
    if (wantsPlace) {
      if (placeAt(cell.x, cell.y)) run.placeCooldown = PLACE_REPEAT;
    }

    particles.update(dt);
    if (player.body.y > world.height + 1) fall();
    if (run.mode === MODE_PLAY) follow(0.16);
  }

  function start() {
    reset();
    run.mode = MODE_PLAY;
    say('Gather 8 dawn shards and reach DAYBREAK. Anchor a build before the dawn.', 5);
  }

  reset();
  return {
    world,
    player,
    run,
    camera,
    particles,
    spawn,
    reset,
    start,
    step,
    follow,
    snapCamera,
    cellAt,
    digAt,
    placeAt,
    anchor,
    anchorAt,
    applyRewind,
    isAnchored,
    anchoredCount,
    blockName,
    mineFraction,
    block: (id) => BLOCKS[id],
    hardness: (id) => BLOCKS[id]?.hardness ?? null,
    stepOnce: STEP,
  };
}
