// Boot and the one loop: read input every frame, advance the game in fixed 1/60 s steps and paint.
// Title, play, pause, daybreak and lost screens. M toggles the synthesised sound.
//
// ?seed=N fixes the sky world. ?shot=start|play|build|end (&seed=N) stages that scene, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { ACTION_ANCHOR, ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const audio = createAudio();
const game = createGame(createRandom(seed), audio);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function runShot(name) {
  const best = stageShot(name, game);
  const mouse = game.shotMouse ?? { x: VIEW.width / 2 + 60, y: VIEW.height / 2 + 20 };
  let painted = 0;
  function paint() {
    renderer.draw(game, mouse, best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  let best = readBest();
  let muted = false;
  let accumulator = 0;
  let last = performance.now();

  function unlock() {
    audio.unlock();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  }
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM' && !event.repeat) muted = audio.toggleMute();
  });

  function finish() {
    if (game.run.mode === MODE_WON && (best === 0 || game.run.time < best)) {
      best = Math.floor(game.run.time);
      try {
        window.localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // Storage can be off: the best daybreak then lasts this visit only.
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const { run } = game;
    if (actions & ACTION_ANCHOR && run.mode === MODE_PLAY) game.anchor(input.mouse);
    if (actions & ACTION_CONFIRM && (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST)) {
      game.start();
    } else if (actions & ACTION_PAUSE && run.mode === MODE_PLAY) {
      run.mode = MODE_PAUSED;
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && run.mode === MODE_PAUSED) {
      run.mode = MODE_PLAY;
    }
    while (accumulator >= STEP) {
      const clicks = { mine: input.mouse.left, place: input.mouse.right };
      const before = run.mode;
      game.step(STEP, {
        move: input.move(),
        jump: input.jump(),
        slot: input.takeSlot(),
        mine: clicks.mine,
        place: clicks.place,
        mouse: input.mouse,
      });
      if (before === MODE_PLAY && run.mode !== MODE_PLAY && run.mode !== MODE_PAUSED) finish();
      accumulator -= STEP;
    }
    renderer.draw(game, input.mouse, best, muted);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// A small handle for play-testing from the console.
window.__dawnloop = game;
