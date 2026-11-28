// The wanderer: a small box that runs, jumps and falls through the block grid, stopped by solid
// cells on each axis in turn, with coyote time and a jump buffer so the controls answer at once.
import { PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1, walking: 0 };
  let coyote = 0;
  let buffer = 0;
  let jumpHeldBefore = false;

  function spawn(x) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = world.topAt(x) - PLAYER.height - 0.02;
    body.vx = 0;
    body.vy = 0;
    body.onGround = false;
    body.facing = 1;
    coyote = 0;
    buffer = 0;
  }

  /** Whether any solid cell overlaps the box at (x, y). */
  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) {
        if (world.solid(cx, cy)) return true;
      }
    }
    return false;
  }

  /**
   * Advance one step with `move` (-1..1) and whether jump is held. Returns what happened
   * this step: 'jump', 'land', 'fell' (dropped off a ledge this step) or ''.
   */
  function update(dt, move, jumpHeld) {
    let event = '';

    if (jumpHeld && !jumpHeldBefore) buffer = PLAYER.jumpBuffer;
    jumpHeldBefore = jumpHeld;
    buffer = Math.max(0, buffer - dt);

    const onGroundBefore = body.onGround;
    const accel = body.onGround ? PLAYER.groundAccel : PLAYER.airAccel;
    const target = move * PLAYER.runSpeed;
    if (move !== 0) {
      const delta = target - body.vx;
      const step = Math.sign(delta) * Math.min(Math.abs(delta), accel * dt);
      body.vx += step;
      body.facing = move;
    } else if (body.onGround) {
      const step = Math.min(Math.abs(body.vx), PLAYER.friction * dt);
      body.vx -= Math.sign(body.vx) * step;
    }

    if (buffer > 0 && (body.onGround || coyote > 0)) {
      body.vy = -PLAYER.jumpSpeed;
      body.onGround = false;
      coyote = 0;
      buffer = 0;
      event = 'jump';
    }

    // Releasing jump early cuts the rise: a tap hops, holding leaps.
    if (!jumpHeld && body.vy < -2) body.vy = Math.max(body.vy, -PLAYER.jumpSpeed * PLAYER.jumpCut);
    body.vy = Math.min(body.vy + PLAYER.gravity * dt, PLAYER.maxFall);

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else if (body.onGround && !blocked(nx, body.y - 1) && !blocked(body.x, body.y - 1)) {
      // A one-tile rise in the ground is walked up instead of stopping the wanderer dead.
      body.x = nx;
      body.y -= 1;
    } else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!blocked(body.x, ny)) body.y = ny;
    else if (body.vy > 0) {
      body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
      body.onGround = true;
      if (!onGroundBefore) event = 'land';
      body.vy = 0;
    } else {
      body.y = Math.ceil(ny);
      body.vy = 0;
    }

    // A block placed or dropped onto the wanderer: nudge up instead of sticking inside it.
    if (blocked(body.x, body.y)) body.y -= 0.25;

    coyote = body.onGround ? PLAYER.coyote : Math.max(0, coyote - dt);
    body.walking = body.onGround && Math.abs(body.vx) > 0.6 ? body.walking + Math.abs(body.vx) * dt : 0;
    return event;
  }

  /** Whether a cell is within reach of the wanderer's middle. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height * 0.55;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the body (no placing a block inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  /** A safe tile to come back to after a fall. */
  function standingTile() {
    return { x: Math.floor(body.x + PLAYER.width / 2), y: Math.floor(body.y + PLAYER.height + 0.5) };
  }

  return { body, spawn, update, blocked, reaches, overlaps, standingTile };
}
