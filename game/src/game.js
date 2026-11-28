// The rules of a run: the sky world, the wanderer, what the inventory carries, the dawn shards
// found, the clock and the lanterns left. One step advances the body, the reach of the pointer's
// mine or placement, the particles and the camera.
import {
  AIR, BLOCKS, DAWNSOD, HOTBAR, LANTERNS, PLACE_REPEAT, PLAYER, SHARDS, SHARDSTONE, STARTING, STEP, TILE, UMBER, VIEW, WORLD,
} from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createParticles } from './particles.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random, audio) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const particles = createParticles();
  const run = {
    mode: MODE_TITLE,
    time: 0,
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
    spawn.x = 46;
    spawn.y = world.topAt(spawn.x);
    player.spawn(spawn.x);
    Object.assign(run, {
      time: 0,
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

  /** Dig a cell and book what it leaves; true when a block was removed. */
  function digAt(cx, cy) {
    if (!player.reaches(cx, cy)) return false;
    const id = world.dig(cx, cy);
    if (id === AIR) return false;
    run.dug += 1;
    const block = BLOCKS[id];
    particles.blockBreak(cx, cy, block);
    if (id === SHARDSTONE) {
      run.shards += 1;
      run.carried[SHARDSTONE] = (run.carried[SHARDSTONE] ?? 0) + 1;
      particles.shard(cx, cy);
      audio.shard();
      say(run.shards === SHARDS ? 'The last shard! Daybreak is near.' : `Dawn shard ${run.shards} of ${SHARDS}`);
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

  /** One step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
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
    if (run.mode === MODE_PLAY) follow(run.mode === MODE_PLAY ? 0.16 : 0.06);
  }

  function start() {
    reset();
    run.mode = MODE_PLAY;
    say('Find the dawn shards. Build your way across the sky.', 4);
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
    blockName,
    mineFraction,
    block: (id) => BLOCKS[id],
    hardness: (id) => BLOCKS[id]?.hardness ?? null,
    stepOnce: STEP,
  };
}
