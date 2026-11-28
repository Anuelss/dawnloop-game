// The screenshot scenes behind ?shot=start|play|build|end&seed=N. Each starts from the seed's own
// world and sets the scene through the game's real state (walking, mining, placing, particles), so
// the same seed always paints the same frame.
import { CLOUDSTONE, DAWNSTONE, DUSKWOOD, HOTBAR, PALESLATE, PLAYER, SHARDS, STEP, UMBER, VEILLEAF } from './config.js';
import { MODE_PLAY, MODE_REWIND, MODE_TITLE, MODE_WON } from './game.js';

/** Let the real rules run for `seconds`, optionally holding controls. */
function play(game, seconds, controls = {}) {
  const input = { move: 0, jump: false, slot: -1, mine: false, place: false, mouse: { x: 0, y: 0 }, ...controls };
  for (let t = 0; t < seconds; t += STEP) game.step(STEP, input);
}

/** The right rim of the starting island, and the row its ground surface sits on. */
function mainIslandEdge(game) {
  let edge = 58;
  while (edge < 80 && game.world.state.surface[edge] < 70) edge += 1;
  return { edge, row: game.world.state.surface[edge - 1] };
}

/** Lay a bridge of blocks out from the starting island, the way a player would build one. */
function buildBridge(game) {
  const { edge, row } = mainIslandEdge(game);
  const plan = [UMBER, UMBER, PALESLATE, DUSKWOOD, UMBER, PALESLATE, UMBER, CLOUDSTONE, UMBER, UMBER, PALESLATE, UMBER];
  plan.forEach((id, i) => {
    const x = edge - 1 + i;
    if (game.world.place(x, row, id)) {
      game.run.placed += 1;
      game.run.carried[id] = Math.max(0, (game.run.carried[id] ?? 0) - 1);
    }
  });
  // A few railing posts give the bridge a silhouette.
  for (let i = 2; i < plan.length; i += 5) {
    if (game.world.place(edge - 1 + i, row - 1, DUSKWOOD)) {
      game.run.placed += 1;
      game.run.carried[DUSKWOOD] = Math.max(0, (game.run.carried[DUSKWOOD] ?? 0) - 1);
    }
  }
  const body = game.player.body;
  body.x = edge + 3.2;
  body.y = row - PLAYER.height - 0.02;
  body.vx = 0;
  body.vy = 0;
  body.onGround = true;
  game.snapCamera();
  return { edge, row };
}

/** A stepped lookout of paleslate and duskwood on the starting island. */
function buildLookout(game) {
  const baseX = 50;
  const baseRow = game.world.topAt(baseX);
  let y = baseRow - 1;
  let x = baseX;
  for (let step = 0; step < 5; step += 1) {
    for (let i = 0; i < 3; i += 1) {
      const id = step === 4 ? DUSKWOOD : step % 2 === 0 ? PALESLATE : UMBER;
      if (game.world.place(x + i, y, id)) {
        game.run.placed += 1;
        game.run.carried[id] = Math.max(0, (game.run.carried[id] ?? 0) - 1);
      }
    }
    if (step === 4) {
      if (game.world.place(x, y - 1, VEILLEAF)) game.run.placed += 1;
      if (game.world.place(x + 2, y - 1, VEILLEAF)) game.run.placed += 1;
    }
    y -= 1;
    if (step % 2 === 1) x += 1;
  }
  const body = game.player.body;
  body.x = x + 0.6;
  body.y = y + 1 - PLAYER.height - 0.02;
  body.vx = 0;
  body.vy = 0;
  body.onGround = true;
  game.snapCamera();
}

/** Anchor the structure directly under the wanderer's feet. */
function anchorHere(game) {
  const body = game.player.body;
  return game.anchorAt(Math.floor(body.x + PLAYER.width / 2), Math.floor(body.y + PLAYER.height + 0.6));
}

/**
 * Set `game` to the named screenshot scene (start, play, build or end; anything else is start) and
 * return the best time the screen shows.
 */
export function stageShot(name, game) {
  game.reset();
  if (name === 'play') {
    game.run.mode = MODE_PLAY;
    play(game, 0.4);
    const { edge, row } = buildBridge(game);
    anchorHere(game);
    game.run.shards = 2;
    game.run.time = 76;
    game.run.dawnTimer = 8.4;
    game.run.slot = HOTBAR.indexOf(UMBER);
    game.run.message = 'Bridge anchored. It will outlast the dawn.';
    game.run.messageTime = 6;
    game.particles.sparkle(66, 37);
    game.particles.sparkle(80, 34);
    // Hold a mine halfway through a bridge block so the frame shows the crack and its progress clock.
    const tx = edge + 5;
    const ty = row;
    const hardness = game.hardness(game.world.get(tx, ty));
    if (hardness) {
      game.run.mineTarget = { x: tx, y: ty };
      game.run.mineProgress = hardness * 0.62;
      game.shotMouse = { x: (tx + 0.5) * 32 - game.camera.x, y: (ty + 0.5) * 32 - game.camera.y };
    }
    return 0;
  }
  if (name === 'build') {
    game.run.mode = MODE_PLAY;
    play(game, 0.4);
    buildLookout(game);
    anchorHere(game);
    buildBridge(game);
    game.run.shards = 4;
    game.run.time = 149;
    game.run.dug = 38;
    game.run.dawnTimer = 0;
    game.run.slot = HOTBAR.indexOf(PALESLATE);
    game.run.carried[VEILLEAF] = 6;
    // Pull the day back for the frame: the bridge is gone, the anchored lookout remains.
    game.applyRewind();
    game.camera.x -= 130;
    game.run.mode = MODE_REWIND;
    game.run.rewindProgress = 0.47;
    game.run.rewindApplied = true;
    game.particles.rewindBurst(game.player.body.x + 12, game.player.body.y - 8);
    game.run.message = '';
    return 0;
  }
  if (name === 'end') {
    game.run.mode = MODE_PLAY;
    play(game, 0.4);
    buildBridge(game);
    anchorHere(game);
    game.run.day = 3;
    game.run.shards = SHARDS;
    game.run.time = 232;
    game.run.dug = 74;
    game.run.placed = 41;
    game.run.falls = 1;
    game.run.lanterns = 2;
    game.run.dawnTimer = 61;
    game.run.mode = MODE_WON;
    return 0;
  }
  // The title screen: the wanderer out on a fresh bridge, the sun coming up behind.
  play(game, 0.3);
  const { edge, row } = buildBridge(game);
  anchorHere(game);
  const body = game.player.body;
  body.x = edge + 8;
  body.y = row - PLAYER.height - 0.02;
  body.onGround = true;
  game.snapCamera();
  game.camera.x -= 250;
  game.run.carried[DAWNSTONE] = 2;
  game.run.mode = MODE_TITLE;
  return 0;
}
