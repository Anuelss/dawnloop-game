// All the drawing: the dawn sky with its sun, clouds and far islands, the block tiles with their
// pixel art, the wanderer and their lantern, mining cracks, particles, and the HUD and screens.
import {
  AIR, BLOCKS, CLOUDSTONE, DAWN_LENGTH, DAWN_WARNING, DAWNSTONE, DAWNSOD, DUSKWOOD, HOTBAR, PALESLATE, PLAYER, ROOTSTONE,
  SHARDSTONE, SHARDS, TILE, UMBER, VEILLEAF, VIEW,
} from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_REWIND, MODE_TITLE, MODE_WON } from './game.js';
import { hash2 } from './random.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const NUM_FONT = 'ui-monospace, "Cascadia Mono", Consolas, monospace';

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  const sprites = new Map();

  // ---------------------------------------------------------------- world tile sprites (baked once)

  function buildSprite(id, exposed, variant) {
    const s = TILE;
    const block = BLOCKS[id];
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const t = c.getContext('2d');
    const h = (a, b) => hash2(id * 977 + variant * 131 + a, b * 241 + variant * 7);
    t.fillStyle = block.base;
    t.fillRect(0, 0, s, s);

    if (id === DAWNSOD) {
      t.fillStyle = block.light;
      t.fillRect(0, 0, s, 8);
      for (let i = 0; i < 7; i += 1) {
        const x = Math.floor(h(i, 1) * (s - 4));
        t.fillRect(x, 7 + Math.floor(h(i, 2) * 4), 2, 3 + Math.floor(h(i, 3) * 5));
      }
      t.fillStyle = block.dark;
      for (let i = 0; i < 5; i += 1) t.fillRect(2 + Math.floor(h(i, 5) * (s - 8)), 15 + Math.floor(h(i, 6) * 12), 2, 2);
    } else if (id === UMBER) {
      for (let i = 0; i < 9; i += 1) {
        t.fillStyle = h(i, 1) > 0.5 ? block.light : block.dark;
        t.globalAlpha = 0.55;
        t.fillRect(2 + Math.floor(h(i, 2) * (s - 6)), 3 + Math.floor(h(i, 3) * (s - 7)), 2 + Math.floor(h(i, 4) * 3), 2);
        t.globalAlpha = 1;
      }
      t.fillStyle = block.dark;
      t.fillRect(0, s - 3, s, 3);
    } else if (id === PALESLATE) {
      t.strokeStyle = block.dark;
      t.globalAlpha = 0.65;
      t.lineWidth = 2;
      for (let i = 0; i < 2; i += 1) {
        t.beginPath();
        const x = 4 + h(i, 8) * (s - 8);
        t.moveTo(x, 0);
        t.lineTo(x - 4 + h(i, 9) * 8, s);
        t.stroke();
      }
      t.globalAlpha = 1;
      for (let i = 0; i < 4; i += 1) {
        t.fillStyle = i % 2 ? block.light : block.dark;
        t.globalAlpha = 0.5;
        t.fillRect(3 + Math.floor(h(i, 11) * (s - 8)), 4 + Math.floor(h(i, 12) * (s - 9)), 3, 2);
        t.globalAlpha = 1;
      }
    } else if (id === DUSKWOOD) {
      t.fillStyle = block.dark;
      for (let i = 1; i < 5; i += 1) t.fillRect(i * 7, 0, 1, s);
      t.fillStyle = block.light;
      t.fillRect(0, 0, 2, s);
      t.fillStyle = block.dark;
      t.fillRect(0, 6, s, 2);
      t.fillRect(0, 22, s, 2);
    } else if (id === VEILLEAF) {
      t.fillStyle = block.dark;
      for (let i = 0; i < 6; i += 1) {
        t.beginPath();
        t.arc(4 + h(i, 1) * (s - 8), 4 + h(i, 2) * (s - 8), 3 + h(i, 3) * 3, 0, Math.PI * 2);
        t.fill();
      }
      t.fillStyle = block.light;
      for (let i = 0; i < 9; i += 1) {
        t.globalAlpha = 0.85;
        t.fillRect(2 + h(i, 4) * (s - 6), 2 + h(i, 5) * (s - 6), 2, 2);
        t.globalAlpha = 1;
      }
    } else if (id === CLOUDSTONE) {
      t.fillStyle = block.light;
      t.fillRect(2, 0, s - 4, 3);
      t.fillRect(0, 3, s, 3);
      t.fillStyle = block.dark;
      t.fillRect(0, s - 4, s, 4);
      for (let i = 0; i < 4; i += 1) t.fillRect(3 + h(i, 2) * (s - 10), 10 + h(i, 3) * 12, 6, 3);
    } else if (id === SHARDSTONE) {
      t.fillStyle = '#3d4a61';
      t.fillRect(0, 0, s, s);
      t.strokeStyle = block.dark;
      t.lineWidth = 2;
      t.strokeRect(1, 1, s - 2, s - 2);
      for (let i = 0; i < 3; i += 1) {
        const cx = 6 + h(i, 1) * (s - 12);
        const cy = 6 + h(i, 2) * (s - 12);
        const size = 4 + h(i, 3) * 4;
        t.fillStyle = i === 0 ? block.light : '#5fc9b8';
        t.beginPath();
        t.moveTo(cx, cy - size);
        t.lineTo(cx + size * 0.7, cy);
        t.lineTo(cx, cy + size);
        t.lineTo(cx - size * 0.7, cy);
        t.closePath();
        t.fill();
        t.fillStyle = '#eafffa';
        t.fillRect(cx - 1, cy - 1, 2, 2);
      }
    } else if (id === DAWNSTONE) {
      t.fillStyle = '#4a4234';
      t.fillRect(0, 0, s, s);
      t.fillStyle = '#2e2922';
      t.fillRect(0, 0, s, 2);
      for (let i = 0; i < 3; i += 1) {
        const cx = 8 + h(i, 1) * (s - 16);
        const cy = 8 + h(i, 2) * (s - 16);
        const size = 5 + h(i, 3) * 4;
        t.fillStyle = '#ffcf6a';
        t.beginPath();
        t.moveTo(cx, cy - size);
        t.lineTo(cx + size * 0.6, cy);
        t.lineTo(cx, cy + size);
        t.lineTo(cx - size * 0.6, cy);
        t.closePath();
        t.fill();
        t.fillStyle = '#fff0c4';
        t.fillRect(cx - 1, cy - 2, 3, 3);
      }
      t.strokeStyle = 'rgba(255, 207, 106, 0.5)';
      t.lineWidth = 1;
      t.strokeRect(1.5, 1.5, s - 3, s - 3);
    } else if (id === ROOTSTONE) {
      t.fillStyle = block.base;
      t.fillRect(0, 0, s, s);
      t.strokeStyle = block.light;
      t.globalAlpha = 0.7;
      t.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        t.beginPath();
        t.moveTo(h(i, 1) * s, 0);
        t.lineTo(h(i, 2) * s, s);
        t.stroke();
      }
      t.globalAlpha = 1;
    }

    if (exposed) {
      t.fillStyle = 'rgba(255, 232, 190, 0.28)';
      t.fillRect(0, 0, s, 2);
    }
    t.fillStyle = block.dark;
    t.globalAlpha = 0.75;
    t.fillRect(0, s - 3, s, 3);
    t.fillRect(s - 2, 0, 2, s);
    t.globalAlpha = 1;
    t.strokeStyle = 'rgba(24, 16, 36, 0.35)';
    t.lineWidth = 1;
    t.strokeRect(0.5, 0.5, s - 1, s - 1);
    return c;
  }

  function spriteFor(id, exposed, wx, wy) {
    const variant = Math.floor(hash2(wx, wy) * 4);
    const key = `${id}:${exposed ? 1 : 0}:${variant}`;
    let sprite = sprites.get(key);
    if (!sprite) {
      sprite = buildSprite(id, exposed, variant);
      sprites.set(key, sprite);
    }
    return sprite;
  }

  // ---------------------------------------------------------------- the backdrop

  const stars = Array.from({ length: 70 }, (_, i) => ({
    x: hash2(i, 3) * VIEW.width,
    y: hash2(i, 7) * VIEW.height * 0.52,
    r: hash2(i, 11) > 0.82 ? 2 : 1,
    twinkle: hash2(i, 13) * 6.3,
  }));

  const clouds = Array.from({ length: 11 }, (_, i) => ({
    x: hash2(i, 21) * (VIEW.width + 500),
    y: 190 + hash2(i, 23) * 300,
    w: 120 + hash2(i, 27) * 260,
    speed: 2 + hash2(i, 31) * 6,
    depth: 0.05 + hash2(i, 33) * 0.12,
  }));

  const farIslands = Array.from({ length: 9 }, (_, i) => ({
    x: (i * 247 + hash2(i, 41) * 180) % (VIEW.width + 500),
    y: 300 + hash2(i, 43) * 250,
    w: 90 + hash2(i, 47) * 190,
    depth: 40 + hash2(i, 53) * 120,
    depthFactor: 0.06 + hash2(i, 59) * 0.12,
    layer: i % 3,
  }));

  function drawBackdrop(game, now) {
    const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, '#221838');
    sky.addColorStop(0.3, '#4b3360');
    sky.addColorStop(0.56, '#96556c');
    sky.addColorStop(0.76, '#d97f63');
    sky.addColorStop(0.92, '#f4b46f');
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    stars.forEach((star) => {
      const alpha = 0.35 + Math.sin(now * 0.8 + star.twinkle) * 0.2;
      g.fillStyle = `rgba(255, 238, 205, ${Math.max(0, alpha * (1 - star.y / (VIEW.height * 0.62)))})`;
      g.fillRect(star.x, star.y, star.r, star.r);
    });

    // The sun, low and fat on the horizon, with its band of light.
    const sunX = VIEW.width * 0.72;
    const sunY = VIEW.height * 0.68;
    const halo = g.createRadialGradient(sunX, sunY, 20, sunX, sunY, 300);
    halo.addColorStop(0, 'rgba(255, 228, 160, 0.55)');
    halo.addColorStop(0.4, 'rgba(255, 190, 120, 0.18)');
    halo.addColorStop(1, 'rgba(255, 170, 110, 0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const disc = g.createRadialGradient(sunX, sunY - 10, 10, sunX, sunY, 92);
    disc.addColorStop(0, '#fff3c9');
    disc.addColorStop(0.65, '#ffd98f');
    disc.addColorStop(1, '#ffb36a');
    g.fillStyle = disc;
    g.beginPath();
    g.arc(sunX, sunY, 92, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 6; i += 1) {
      g.fillStyle = `rgba(255, 208, 150, ${0.1 - i * 0.012})`;
      g.fillRect(0, sunY + 70 + i * 22, VIEW.width, 8 + i * 4);
    }

    const camX = game.camera.x;
    const camY = game.camera.y;

    // Far islands: flat silhouettes that only drift a little with the camera.
    farIslands.forEach((island) => {
      const factor = island.layer === 0 ? 0.05 : island.layer === 1 ? 0.1 : 0.17;
      const x = ((island.x - camX * factor) % (VIEW.width + 500) + VIEW.width + 500) % (VIEW.width + 500) - 250;
      const y = island.y - camY * 0.07;
      const colour = island.layer === 0 ? 'rgba(58, 40, 78, 0.55)' : island.layer === 1 ? 'rgba(72, 48, 86, 0.6)' : 'rgba(92, 58, 92, 0.5)';
      g.fillStyle = colour;
      const cols = Math.max(8, Math.floor(island.w / 14));
      for (let i = 0; i < cols; i += 1) {
        const t = i / (cols - 1);
        const edge = 1 - Math.abs(t * 2 - 1);
        const colH = (island.depth + 26) * (0.15 + 0.85 * edge) * 0.5;
        g.fillRect(x + i * 14, y + (island.depth - colH) * 0.4, 14, colH + island.depth * 0.4);
      }
      g.fillStyle = island.layer === 2 ? 'rgba(120, 78, 100, 0.3)' : 'rgba(255, 190, 150, 0.14)';
      g.fillRect(x, y, island.w, 2);
    });

    // Drifting cloud bands.
    clouds.forEach((cloud) => {
      const x = ((cloud.x - now * cloud.speed - camX * cloud.depth) % (VIEW.width + 500) + VIEW.width + 500) % (VIEW.width + 500) - 250;
      const y = cloud.y - camY * cloud.depth * 0.5;
      const alpha = 0.16 + cloud.depth;
      g.fillStyle = `rgba(255, 206, 170, ${alpha})`;
      const puffs = Math.max(3, Math.floor(cloud.w / 42));
      for (let i = 0; i < puffs; i += 1) {
        const w = 30 + hash2(i, cloud.y) * 34;
        const px = x + (i / puffs) * cloud.w;
        const py = y + (i % 2 === 0 ? 0 : -8);
        g.fillRect(px, py + 8, w, 10);
        g.fillRect(px + 8, py, w - 18, 10);
      }
    });

    // The last seconds of the day warm the whole sky toward the dawn.
    const { run } = game;
    if ((run.mode === MODE_PLAY || run.mode === MODE_PAUSED) && run.dawnTimer <= DAWN_WARNING + 8) {
      const warmth = Math.min(1, (DAWN_WARNING + 8 - run.dawnTimer) / (DAWN_WARNING + 8));
      const warm = g.createLinearGradient(0, VIEW.height * 0.3, 0, VIEW.height);
      warm.addColorStop(0, 'rgba(255, 170, 110, 0)');
      warm.addColorStop(1, `rgba(255, 146, 88, ${0.26 * warmth})`);
      g.fillStyle = warm;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  // ---------------------------------------------------------------- world tiles

  function drawTiles(game) {
    const { world, camera } = game;
    const x0 = Math.floor(camera.x / TILE) - 1;
    const y0 = Math.floor(camera.y / TILE) - 1;
    const x1 = x0 + VIEW.width / TILE + 2;
    const y1 = y0 + VIEW.height / TILE + 2;
    const glows = [];
    const anchoredCells = [];
    const rewind = game.run.mode === MODE_REWIND ? game.run.rewindProgress : 0;
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        // While time is pulled back, the grid tears a little sideways and finds its old shape.
        const tear = rewind > 0 ? Math.sin(x * 1.7 + y * 0.9 + rewind * 42) * 6 * Math.sin(Math.min(1, rewind) * Math.PI) : 0;
        const sx = Math.round(x * TILE - camera.x + tear);
        const sy = Math.round(y * TILE - camera.y);
        g.drawImage(spriteFor(id, world.get(x, y - 1) === AIR, x, y), sx, sy);
        if (game.isAnchored(x, y)) anchoredCells.push([sx, sy, x, y]);
        if (id === SHARDSTONE) glows.push([sx + TILE / 2, sy + TILE / 2]);
        if (id === DAWNSOD && world.get(x, y - 1) === AIR) {
          g.fillStyle = 'rgba(255, 236, 180, 0.16)';
          g.fillRect(sx, sy, TILE, 3);
        }
      }
    }
    // The shardstone's light, blended over its neighbours.
    g.save();
    g.globalCompositeOperation = 'lighter';
    const pulse = 0.1 + Math.sin(game.run.time * 2.1) * 0.03;
    glows.forEach(([cx, cy]) => {
      const glow = g.createRadialGradient(cx, cy, 2, cx, cy, 92);
      glow.addColorStop(0, `rgba(120, 245, 220, ${pulse + 0.12})`);
      glow.addColorStop(0.5, `rgba(80, 200, 200, ${pulse})`);
      glow.addColorStop(1, 'rgba(80, 200, 200, 0)');
      g.fillStyle = glow;
      g.fillRect(cx - 92, cy - 92, 184, 184);
    });
    // Dawnstone anchors: a warm rune-frame on every cell that will outlive the dawn.
    const runePulse = 0.4 + Math.sin(game.run.time * 3) * 0.12;
    anchoredCells.forEach(([sx, sy, x, y]) => {
      const glow = g.createRadialGradient(sx + TILE / 2, sy + TILE / 2, 4, sx + TILE / 2, sy + TILE / 2, 46);
      glow.addColorStop(0, `rgba(255, 207, 106, ${runePulse * 0.35})`);
      glow.addColorStop(1, 'rgba(255, 207, 106, 0)');
      g.fillStyle = glow;
      g.fillRect(sx - 46, sy - 46, TILE + 92, TILE + 92);
    });
    g.restore();
    anchoredCells.forEach(([sx, sy, x, y]) => {
      g.strokeStyle = `rgba(255, 220, 146, ${0.6 + runePulse * 0.3})`;
      g.lineWidth = 2;
      const inset = 3;
      const len = 8;
      [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]].forEach(([ex, ey, dx, dy]) => {
        g.beginPath();
        g.moveTo(sx + ex * TILE + (ex === 0 ? inset : -inset) + dx * 2, sy + ey * TILE + (ey === 0 ? inset : -inset) + dy * len);
        g.lineTo(sx + ex * TILE + (ex === 0 ? inset : -inset) + dx * 2, sy + ey * TILE + (ey === 0 ? inset : -inset) + dy * 2);
        g.lineTo(sx + ex * TILE + (ex === 0 ? inset : -inset) + dx * len, sy + ey * TILE + (ey === 0 ? inset : -inset) + dy * 2);
        g.stroke();
      });
      // A small amber rune in the middle of every anchored cell.
      g.fillStyle = 'rgba(255, 214, 130, 0.9)';
      const mx = sx + TILE / 2;
      const my = sy + TILE / 2;
      g.beginPath();
      g.moveTo(mx, my - 4);
      g.lineTo(mx + 3, my);
      g.lineTo(mx, my + 4);
      g.lineTo(mx - 3, my);
      g.closePath();
      g.fill();
    });
  }

  // ---------------------------------------------------------------- the wanderer

  function drawWanderer(game) {
    const b = game.player.body;
    const scale = 2;
    const pw = PLAYER.width * TILE;
    const ph = PLAYER.height * TILE;
    const left = Math.round(b.x * TILE - game.camera.x);
    const top = Math.round(b.y * TILE - game.camera.y);
    const swing = b.onGround ? Math.sin(b.walking * 7.5) * 3 : 2;

    g.save();
    g.translate(left + pw / 2, top + ph);
    g.scale(b.facing >= 0 ? 1 : -1, 1);
    const u = scale;

    // Lantern glow first, behind the body.
    const glowX = 7 * u;
    const glowY = -11 * u;
    const glow = g.createRadialGradient(glowX, glowY, 2, glowX, glowY, 26 * u);
    glow.addColorStop(0, 'rgba(255, 221, 150, 0.5)');
    glow.addColorStop(0.5, 'rgba(255, 180, 100, 0.16)');
    glow.addColorStop(1, 'rgba(255, 160, 90, 0)');
    g.fillStyle = glow;
    g.fillRect(glowX - 30 * u, glowY - 30 * u, 60 * u, 60 * u);

    // Legs (behind the cloak), swinging as they walk.
    g.fillStyle = '#2c2438';
    g.fillRect(-5 * u, -8 * u + swing, 4 * u, 8 * u - swing);
    g.fillRect(1 * u, -8 * u - swing, 4 * u, 8 * u + swing);
    g.fillStyle = '#43364f';
    g.fillRect(-5 * u, -2 * u + swing, 4 * u, 2 * u);
    g.fillRect(1 * u, -2 * u - swing, 4 * u, 2 * u);

    // The cloak.
    g.fillStyle = '#4c3659';
    g.beginPath();
    g.moveTo(-6 * u, -21 * u);
    g.lineTo(6 * u, -21 * u);
    g.lineTo(8 * u, -7 * u);
    g.lineTo(-8 * u, -7 * u);
    g.closePath();
    g.fill();
    g.fillStyle = '#6a4b79';
    g.fillRect(-6 * u, -21 * u, 3 * u, 14 * u);
    g.fillStyle = '#382845';
    g.fillRect(-8 * u, -8 * u, 16 * u, 2 * u);

    // The scarf, a bright dawn-orange against the plum.
    g.fillStyle = '#e8894f';
    g.fillRect(-6 * u, -23 * u, 12 * u, 3 * u);
    g.fillStyle = '#f6a96b';
    g.fillRect(3 * u, -23 * u, 4 * u, 2 * u);
    g.fillRect(5 * u, -20 * u, 2 * u, 5 * u);

    // The hood and face.
    g.fillStyle = '#5b4169';
    g.fillRect(-5 * u, -28 * u, 10 * u, 6 * u);
    g.fillStyle = '#3a2b46';
    g.fillRect(-4 * u, -26 * u, 8 * u, 2 * u);
    g.fillStyle = '#f2c79c';
    g.fillRect(-3 * u, -25 * u, 6 * u, 3 * u);
    g.fillStyle = '#241b30';
    g.fillRect(0, -24 * u, 2 * u, 2 * u);
    g.fillRect(3 * u, -24 * u, 2 * u, 2 * u);
    g.fillStyle = '#8c6a48';
    g.fillRect(-4 * u, -28 * u, 8 * u, 1 * u);

    // The arm and the little lantern it carries.
    g.fillStyle = '#4c3659';
    g.fillRect(5 * u, -19 * u, 2 * u, 9 * u);
    g.fillStyle = '#2c2438';
    g.fillRect(5 * u, -11 * u, 4 * u, 1 * u);
    g.fillStyle = '#ffe7a8';
    g.fillRect(5 * u, -10 * u, 4 * u, 4 * u);
    g.fillStyle = '#ffbf6a';
    g.fillRect(5 * u, -9 * u, 4 * u, 2 * u);
    g.fillStyle = '#d99a52';
    g.fillRect(4 * u, -11 * u, 6 * u, 1 * u);

    g.restore();
  }

  // ---------------------------------------------------------------- aiming, cracks, particles

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    const inside = cell.x >= 0 && cell.y >= 0 && cell.x < game.world.width && cell.y < game.world.height;
    if (!inside) return;
    const sx = Math.round(cell.x * TILE - game.camera.x);
    const sy = Math.round(cell.y * TILE - game.camera.y);
    const reachable = game.player.reaches(cell.x, cell.y);
    const id = game.world.get(cell.x, cell.y);
    const canMine = id !== AIR && game.hardness(id) !== null;
    const carried = game.run.carried[HOTBAR[game.run.slot]] ?? 0;
    const canPlace = id === AIR && carried > 0;
    const placed = id !== AIR && id !== game.world.originalAt(cell.x, cell.y);
    const anchored = game.isAnchored(cell.x, cell.y);
    const stone = game.run.carried[DAWNSTONE] ?? 0;

    g.save();

    // A ghost of the block that a right click would place.
    if (canPlace && reachable) {
      g.globalAlpha = 0.4;
      g.drawImage(spriteFor(HOTBAR[game.run.slot], true, cell.x, cell.y), sx, sy);
      g.globalAlpha = 1;
    }

    g.lineWidth = 2;
    if (placed && !anchored && reachable) g.strokeStyle = 'rgba(255, 214, 130, 0.95)';
    else g.strokeStyle = reachable && (canMine || canPlace) ? 'rgba(255, 240, 210, 0.9)' : 'rgba(255, 240, 210, 0.25)';
    const len = 7;
    [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]].forEach(([cx, cy, dx, dy]) => {
      g.beginPath();
      g.moveTo(sx + cx * TILE + dx * 2, sy + cy * TILE + dy * len);
      g.lineTo(sx + cx * TILE + dx * 2, sy + cy * TILE + dy * 2);
      g.lineTo(sx + cx * TILE + dx * len, sy + cy * TILE + dy * 2);
      g.stroke();
    });

    const fraction = game.mineFraction();
    if (fraction > 0) {
      const target = game.run.mineTarget;
      if (target && target.x === cell.x && target.y === cell.y) {
        g.fillStyle = `rgba(255, 246, 214, ${0.05 + fraction * 0.12})`;
        g.fillRect(sx, sy, TILE, TILE);
        const stages = Math.min(4, Math.floor(fraction * 4) + 1);
        g.strokeStyle = 'rgba(20, 12, 30, 0.8)';
        g.lineWidth = 2;
        for (let i = 0; i < stages; i += 1) {
          const ox = sx + 6 + hash2(cell.x * 5 + i, cell.y) * 18;
          const oy = sy + 6 + hash2(cell.x, cell.y * 7 + i) * 18;
          g.beginPath();
          g.moveTo(ox, oy);
          g.lineTo(ox + 5 + hash2(i, cell.y) * 6, oy + 3);
          g.lineTo(ox + 2, oy + 9);
          g.stroke();
        }

        // A clock of progress just above the block: how much longer to hold.
        const arcX = sx + TILE / 2;
        const arcY = sy - 15;
        g.lineWidth = 4;
        g.strokeStyle = 'rgba(20, 12, 30, 0.6)';
        g.beginPath();
        g.arc(arcX, arcY, 9, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = '#ffd479';
        g.beginPath();
        g.arc(arcX, arcY, 9, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2);
        g.stroke();
      }
    }

    // The anchor prompt: one Dawnstone keeps this whole structure past the dawn.
    if (placed && reachable && !anchored && stone > 0) {
      const pulse = 0.75 + Math.sin(performance.now() / 220) * 0.2;
      g.fillStyle = 'rgba(26, 18, 38, 0.86)';
      g.strokeStyle = `rgba(255, 207, 106, ${pulse})`;
      g.lineWidth = 1.5;
      g.beginPath();
      if (g.roundRect) g.roundRect(sx + TILE / 2 - 39, sy - 24, 78, 21, 6);
      else g.rect(sx + TILE / 2 - 39, sy - 24, 78, 21);
      g.fill();
      g.stroke();
      g.fillStyle = '#ffd479';
      g.font = `bold 11px ${NUM_FONT}`;
      g.textAlign = 'center';
      g.fillText('F  ANCHOR', sx + TILE / 2, sy - 9);
    }
    g.restore();
  }

  function drawParticles(game) {
    const { list } = game.particles;
    list.forEach((p) => {
      const alpha = Math.max(0, Math.min(1, (p.life / p.max) * 1.4));
      g.globalAlpha = alpha;
      g.fillStyle = p.colour;
      g.fillRect(Math.round(p.x * TILE - game.camera.x), Math.round(p.y * TILE - game.camera.y), p.size, p.size);
    });
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- HUD and screens

  function panel(x, y, w, h, radius = 10, fill = 'rgba(26, 18, 38, 0.78)', border = 'rgba(255, 210, 160, 0.28)') {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, radius);
    else g.rect(x, y, w, h);
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = border;
    g.lineWidth = 1.5;
    g.stroke();
  }

  function drawShardIcon(x, y, size, pulse) {
    g.save();
    const glow = g.createRadialGradient(x, y, 1, x, y, size * 1.7);
    glow.addColorStop(0, `rgba(120, 245, 220, ${0.25 + pulse})`);
    glow.addColorStop(1, 'rgba(120, 245, 220, 0)');
    g.fillStyle = glow;
    g.fillRect(x - size * 2, y - size * 2, size * 4, size * 4);
    g.fillStyle = '#8ff5dc';
    g.beginPath();
    g.moveTo(x, y - size);
    g.lineTo(x + size * 0.72, y);
    g.lineTo(x, y + size);
    g.lineTo(x - size * 0.72, y);
    g.closePath();
    g.fill();
    g.fillStyle = '#eafffa';
    g.fillRect(x - 1, y - size * 0.5, 2, size);
    g.fillStyle = '#ffe6a6';
    g.fillRect(x + 1, y - size * 0.4, 2, 2);
    g.restore();
  }

  function drawLanternPip(x, y, lit) {
    g.fillStyle = lit ? '#ffd479' : 'rgba(255, 212, 121, 0.18)';
    if (lit) {
      const glow = g.createRadialGradient(x, y, 1, x, y, 16);
      glow.addColorStop(0, 'rgba(255, 212, 121, 0.4)');
      glow.addColorStop(1, 'rgba(255, 212, 121, 0)');
      g.fillStyle = glow;
      g.fillRect(x - 16, y - 16, 32, 32);
      g.fillStyle = '#ffe7a8';
    }
    g.fillRect(x - 4, y - 6, 8, 10);
    g.fillStyle = 'rgba(26, 18, 38, 0.9)';
    g.fillRect(x - 5, y - 7, 10, 2);
    g.fillRect(x - 5, y + 4, 10, 2);
  }

  function drawBlockIcon(id, x, y, size) {
    g.drawImage(spriteFor(id, true, id * 13 + 1, id * 7 + 3), x, y, size, size);
  }

  function drawMessage(game) {
    if (!game.run.message) return;
    const alpha = Math.min(1, game.run.messageTime * 2);
    g.save();
    g.globalAlpha = alpha;
    g.font = `bold 20px ${FONT}`;
    g.textAlign = 'center';
    const text = game.run.message;
    const w = g.measureText(text).width + 44;
    panel(VIEW.width / 2 - w / 2, 150, w, 42, 21, 'rgba(26, 18, 38, 0.78)');
    g.fillStyle = '#ffe9c8';
    g.fillText(text, VIEW.width / 2, 178);
    g.restore();
  }

  function drawDawnstoneIcon(x, y, size) {
    const glow = g.createRadialGradient(x, y, 1, x, y, size * 2);
    glow.addColorStop(0, 'rgba(255, 207, 106, 0.4)');
    glow.addColorStop(1, 'rgba(255, 207, 106, 0)');
    g.fillStyle = glow;
    g.fillRect(x - size * 2, y - size * 2, size * 4, size * 4);
    g.fillStyle = '#ffcf6a';
    g.beginPath();
    g.moveTo(x, y - size);
    g.lineTo(x + size * 0.7, y);
    g.lineTo(x, y + size);
    g.lineTo(x - size * 0.7, y);
    g.closePath();
    g.fill();
    g.fillStyle = '#fff0c4';
    g.fillRect(x - 1, y - size * 0.5, 2, size);
  }

  function drawDawnClock(game) {
    const { run } = game;
    const warning = run.dawnTimer <= DAWN_WARNING;
    const urgent = run.dawnTimer <= 5;
    const pulse = warning ? 0.6 + 0.4 * Math.abs(Math.sin(performance.now() / 170)) : 1;
    const left = VIEW.width / 2 - 150;
    panel(left, 12, 300, 82, 12, 'rgba(26, 18, 38, 0.85)', warning ? `rgba(255, 130, 100, ${0.4 + pulse * 0.4})` : 'rgba(255, 210, 160, 0.32)');
    const sunX = left + 31;
    const sunY = 42;
    g.fillStyle = urgent ? `rgba(255, 120, 86, ${pulse})` : warning ? `rgba(255, 150, 104, ${pulse})` : '#ffd479';
    g.beginPath();
    g.arc(sunX, sunY, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255, 246, 214, 0.95)';
    g.beginPath();
    g.arc(sunX, sunY, 4, 0, Math.PI * 2);
    g.fill();
    g.textAlign = 'left';
    g.fillStyle = warning ? '#ffb08a' : 'rgba(255, 233, 200, 0.72)';
    g.font = `bold 12px ${NUM_FONT}`;
    g.fillText('DAWN IN', left + 50, 32);
    g.fillStyle = warning ? '#ffb08a' : '#ffe9c8';
    g.font = `bold 30px ${NUM_FONT}`;
    g.fillText(formatTime(Math.ceil(run.dawnTimer)), left + 50, 62);
    g.fillStyle = 'rgba(255, 233, 200, 0.9)';
    g.font = `bold 15px ${NUM_FONT}`;
    g.textAlign = 'right';
    g.fillText(`DAY ${run.day}`, left + 280, 32);
    const barW = 224;
    g.fillStyle = 'rgba(255, 233, 200, 0.14)';
    g.fillRect(left + 50, 68, barW, 5);
    const bar = g.createLinearGradient(left + 50, 0, left + 50 + barW, 0);
    bar.addColorStop(0, warning ? '#ff9a7a' : '#ffd479');
    bar.addColorStop(1, warning ? '#ff7a6a' : '#ffb36a');
    g.fillStyle = bar;
    g.fillRect(left + 50, 68, barW * Math.max(0, Math.min(1, run.dawnTimer / DAWN_LENGTH)), 5);
    g.textAlign = 'left';
    g.fillStyle = 'rgba(255, 214, 130, 0.75)';
    g.font = `10px ${NUM_FONT}`;
    g.fillText(`${SHARDS} SHARDS → DAYBREAK`, left + 50, 86);
  }

  function drawHud(game, muted) {
    const { run } = game;
    // Top-left: shards and the goal, lanterns, Dawnstone, anchors, the day's clock.
    panel(18, 16, 320, 124, 12);
    drawShardIcon(50, 44, 11, Math.sin(run.time * 2) * 0.03);
    g.textAlign = 'left';
    g.fillStyle = '#eafffa';
    g.font = `bold 26px ${NUM_FONT}`;
    g.fillText(`${run.shards}`, 72, 52);
    g.fillStyle = 'rgba(234, 255, 250, 0.6)';
    g.font = `15px ${NUM_FONT}`;
    g.fillText(`/ ${SHARDS} shards`, 92, 51);
    for (let i = 0; i < 3; i += 1) drawLanternPip(256 + i * 21, 44, i < run.lanterns);
    drawDawnstoneIcon(50, 82, 8);
    g.fillStyle = '#ffd479';
    g.font = `bold 18px ${NUM_FONT}`;
    g.fillText(`${run.carried[DAWNSTONE] ?? 0}`, 68, 88);
    g.fillStyle = 'rgba(255, 233, 200, 0.6)';
    g.font = `14px ${NUM_FONT}`;
    g.fillText('Dawnstone', 88, 88);
    g.textAlign = 'right';
    g.fillStyle = 'rgba(143, 245, 220, 0.8)';
    g.font = `13px ${NUM_FONT}`;
    g.fillText(`${game.anchoredCount()} anchored`, 318, 88);
    g.textAlign = 'left';
    g.fillStyle = 'rgba(255, 233, 200, 0.65)';
    g.font = `13px ${NUM_FONT}`;
    g.fillText(`DAY ${run.day}  ${formatTime(run.time)}`, 34, 118);
    g.textAlign = 'right';
    g.fillText(muted ? 'SOUND OFF (M)' : 'M: SOUND', 318, 118);

    drawDawnClock(game);

    // Top-right: the controls, quietly.
    const hints = ['A D / arrows  move', 'W / Space  jump', 'hold LMB  mine', 'hold RMB  place', 'F  anchor  (1 stone)', '1-6 / wheel  block', 'P pause   M sound'];
    panel(VIEW.width - 206, 16, 188, 140, 12, 'rgba(26, 18, 38, 0.5)', 'rgba(255, 210, 160, 0.16)');
    g.textAlign = 'left';
    g.fillStyle = 'rgba(255, 233, 200, 0.62)';
    g.font = `13px ${NUM_FONT}`;
    hints.forEach((hint, i) => g.fillText(hint, VIEW.width - 190, 40 + i * 16));

    // The hotbar.
    const slots = HOTBAR.length;
    const slot = 54;
    const gap = 6;
    const total = slots * slot + (slots - 1) * gap;
    const x0 = (VIEW.width - total) / 2;
    const y = VIEW.height - 78;
    panel(x0 - 12, y - 10, total + 24, slot + 30, 14);
    HOTBAR.forEach((id, i) => {
      const x = x0 + i * (slot + gap);
      const selected = i === run.slot;
      const block = BLOCKS[id];
      g.fillStyle = selected ? 'rgba(255, 212, 121, 0.16)' : 'rgba(10, 7, 16, 0.42)';
      g.fillRect(x, y, slot, slot);
      drawBlockIcon(id, x + 10, y + 9, 34);
      if (selected) {
        g.strokeStyle = '#ffd479';
        g.lineWidth = 2.5;
        g.strokeRect(x - 1.5, y - 1.5, slot + 3, slot + 3);
      } else {
        g.strokeStyle = 'rgba(255, 233, 200, 0.18)';
        g.lineWidth = 1.5;
        g.strokeRect(x + 0.5, y + 0.5, slot - 1, slot - 1);
      }
      g.fillStyle = 'rgba(255, 233, 200, 0.55)';
      g.font = `11px ${NUM_FONT}`;
      g.textAlign = 'left';
      g.fillText(String(i + 1), x + 5, y + 14);
      const count = run.carried[id] ?? 0;
      g.fillStyle = count > 0 ? '#ffe9c8' : 'rgba(255, 233, 200, 0.3)';
      g.font = `bold 14px ${NUM_FONT}`;
      g.textAlign = 'right';
      g.fillText(String(count), x + slot - 5, y + slot - 5);
      if (selected) {
        g.fillStyle = 'rgba(255, 233, 200, 0.6)';
        g.font = `12px ${FONT}`;
        g.textAlign = 'center';
        g.fillText(block.name, x + slot / 2, y + slot + 15);
      }
    });

    // Near the dawn, a warm pulse at the screen's edge to pull the eye to the clock.
    if (run.dawnTimer <= DAWN_WARNING) {
      const alpha = 0.07 + 0.06 * Math.abs(Math.sin(performance.now() / 190));
      const pulseEdge = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.45, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.92);
      pulseEdge.addColorStop(0, 'rgba(255, 150, 90, 0)');
      pulseEdge.addColorStop(1, `rgba(255, 138, 78, ${alpha})`);
      g.fillStyle = pulseEdge;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    drawMessage(game);
  }

  /** A small keycap chip, drawn like a physical key, returning its width for the label beside it. */
  function keycap(text, x, baseline, accent = false) {
    g.font = `bold 12px ${NUM_FONT}`;
    g.textAlign = 'center';
    const w = Math.max(30, g.measureText(text).width + 18);
    g.fillStyle = accent ? 'rgba(255, 207, 106, 0.2)' : 'rgba(255, 233, 200, 0.1)';
    g.strokeStyle = accent ? 'rgba(255, 207, 106, 0.85)' : 'rgba(255, 233, 200, 0.35)';
    g.lineWidth = 1.5;
    g.beginPath();
    if (g.roundRect) g.roundRect(x, baseline - 14, w, 24, 6);
    else g.rect(x, baseline - 14, w, 24);
    g.fill();
    g.stroke();
    g.fillStyle = accent ? '#ffd479' : '#ffe9c8';
    g.fillText(text, x + w / 2, baseline + 3);
    g.textAlign = 'left';
    return w;
  }

  function drawTitle(game, best) {
    g.fillStyle = 'rgba(18, 12, 30, 0.22)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const gradient = g.createLinearGradient(0, 90, 0, 230);
    gradient.addColorStop(0, '#fff6da');
    gradient.addColorStop(0.55, '#ffc98a');
    gradient.addColorStop(1, '#f58f6a');
    g.save();
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255, 236, 208, 0.6)';
    g.font = `600 13px ${NUM_FONT}`;
    if ('letterSpacing' in g) g.letterSpacing = '7px';
    g.fillText('A FLOATING-ISLE SANDBOX', VIEW.width / 2, 76);
    g.font = `bold 104px ${FONT}`;
    if ('letterSpacing' in g) g.letterSpacing = '6px';
    g.shadowColor = 'rgba(255, 170, 100, 0.55)';
    g.shadowBlur = 34;
    g.fillStyle = gradient;
    g.fillText('DAWNLOOP', VIEW.width / 2, 174);
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(255, 236, 208, 0.82)';
    g.font = `600 19px ${NUM_FONT}`;
    if ('letterSpacing' in g) g.letterSpacing = '8px';
    g.fillText('ISLES OF THE LAST MORNING', VIEW.width / 2, 216);
    g.restore();

    panel(48, 330, 736, 340, 18);
    g.textAlign = 'left';

    // The one sentence that says what the game is for.
    g.fillStyle = 'rgba(255, 207, 106, 0.18)';
    g.strokeStyle = 'rgba(255, 207, 106, 0.5)';
    g.lineWidth = 1.5;
    g.beginPath();
    if (g.roundRect) g.roundRect(72, 352, 56, 24, 12);
    else g.rect(72, 352, 56, 24);
    g.fill();
    g.stroke();
    g.fillStyle = '#ffd479';
    g.font = `bold 11px ${NUM_FONT}`;
    g.fillText('GOAL', 87, 368);
    g.fillStyle = '#ffe9c8';
    g.font = `bold 20px ${FONT}`;
    g.fillText(`Gather ${SHARDS} dawn shards and reach DAYBREAK.`, 140, 371);
    g.fillStyle = 'rgba(255, 233, 200, 0.8)';
    g.font = `14px ${FONT}`;
    g.fillText('At dawn the isle rewinds. Blocks you place vanish unless you anchor them.', 74, 402);
    g.strokeStyle = 'rgba(255, 210, 160, 0.16)';
    g.beginPath();
    g.moveTo(74, 424);
    g.lineTo(758, 424);
    g.stroke();

    // Movement and the whole toolkit, in two readable columns.
    const rows = [
      [['A / D', 'move'], ['W / Space', 'jump']],
      [['hold LMB', 'mine a block'], ['hold RMB', 'place a block']],
      [['F', 'anchor a structure (1 Dawnstone)'], ['1-6 / wheel', 'choose block']],
      [['P', 'pause'], ['M', 'sound on / off']],
    ];
    rows.forEach((row, i) => {
      const y = 456 + i * 33;
      row.forEach(([keys, label], col) => {
        const x = 74 + col * 352;
        const w = keycap(keys, x, y, keys === 'F');
        g.fillStyle = col === 1 && i === 2 ? '#ffd479' : 'rgba(255, 233, 200, 0.78)';
        g.font = `14px ${FONT}`;
        g.fillText(label, x + w + 10, y + 4);
      });
    });

    g.fillStyle = 'rgba(143, 245, 220, 0.8)';
    g.font = `13px ${NUM_FONT}`;
    g.fillText('Dawnstone drops from amber ore and from every shard you bring home.', 74, 592);
    g.fillStyle = 'rgba(255, 233, 200, 0.72)';
    g.font = `13px ${FONT}`;
    g.fillText('Every fall costs one of your three lanterns.', 74, 614);
    const pulse = 0.72 + Math.sin(performance.now() / 380) * 0.22;
    g.fillStyle = `rgba(255, 212, 121, ${pulse})`;
    g.font = `bold 24px ${FONT}`;
    g.fillText('Press Space or click to wake', 74, 650);
    if (best > 0) {
      g.textAlign = 'right';
      g.fillStyle = 'rgba(234, 255, 250, 0.55)';
      g.font = `13px ${NUM_FONT}`;
      g.fillText(`best daybreak  ${formatTime(best)}`, 758, 650);
    }
  }

  function drawPause(game) {
    const { run } = game;
    g.fillStyle = 'rgba(18, 12, 30, 0.66)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(VIEW.width / 2 - 290, 250, 580, 220, 18);
    g.textAlign = 'center';
    g.fillStyle = '#ffe9c8';
    g.font = `bold 48px ${FONT}`;
    g.fillText('PAUSED', VIEW.width / 2, 312);
    g.fillStyle = 'rgba(255, 233, 200, 0.7)';
    g.font = `16px ${FONT}`;
    g.fillText('The sky holds its breath. Your build is safe until the dawn.', VIEW.width / 2, 348);
    g.fillStyle = 'rgba(255, 233, 200, 0.88)';
    g.font = `15px ${NUM_FONT}`;
    g.fillText(`DAY ${run.day}   ·   DAWN IN ${formatTime(Math.ceil(run.dawnTimer))}   ·   ${run.shards}/${SHARDS} SHARDS`, VIEW.width / 2, 392);
    g.fillStyle = '#ffd479';
    g.fillText(`${game.anchoredCount()} ANCHORED BLOCKS`, VIEW.width / 2, 418);
    g.fillStyle = 'rgba(255, 212, 121, 0.85)';
    g.font = `bold 17px ${FONT}`;
    g.fillText('P or Space to go on      ·      M for sound', VIEW.width / 2, 452);
  }

  function drawRewind(game) {
    const p = Math.max(0, Math.min(1, game.run.rewindProgress));
    const burst = Math.sin(p * Math.PI);

    // Daylight floods back from the sun.
    const flash = g.createRadialGradient(VIEW.width * 0.72, VIEW.height * 0.68, 10, VIEW.width * 0.72, VIEW.height * 0.68, VIEW.height * 1.2);
    flash.addColorStop(0, `rgba(255, 246, 214, ${0.45 * burst})`);
    flash.addColorStop(0.45, `rgba(255, 206, 150, ${0.22 * burst})`);
    flash.addColorStop(1, 'rgba(255, 180, 120, 0)');
    g.fillStyle = flash;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // Rings of the day starting over.
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i += 1) {
      const r = 60 + ((p * 1.2 + i * 0.18) % 1) * 760;
      g.strokeStyle = `rgba(255, 236, 190, ${0.16 * burst})`;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(VIEW.width * 0.72, VIEW.height * 0.68, r, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();

    // Horizontal slices of time sliding past.
    for (let i = 0; i < 16; i += 1) {
      const y = ((i / 16) * VIEW.height + p * 60) % VIEW.height;
      g.fillStyle = `rgba(255, 240, 210, ${0.04 + (i % 3) * 0.012})`;
      g.fillRect(0, y, VIEW.width, 2 + (i % 4));
    }

    g.save();
    g.globalAlpha = Math.min(1, burst * 1.4);
    g.fillStyle = 'rgba(26, 18, 38, 0.3)';
    g.fillRect(0, 148, VIEW.width, 248);
    g.textAlign = 'center';
    const title = g.createLinearGradient(0, 240, 0, 360);
    title.addColorStop(0, '#fff8e2');
    title.addColorStop(0.6, '#ffd479');
    title.addColorStop(1, '#ff9a6a');
    g.fillStyle = title;
    g.font = `bold 96px ${FONT}`;
    if ('letterSpacing' in g) g.letterSpacing = '8px';
    g.shadowColor = 'rgba(255, 200, 130, 0.8)';
    g.shadowBlur = 30;
    g.fillText('DAWN', VIEW.width / 2, 262);
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(255, 246, 226, 0.9)';
    g.font = `bold 20px ${NUM_FONT}`;
    if ('letterSpacing' in g) g.letterSpacing = '6px';
    g.fillText('THE ISLE REMEMBERS', VIEW.width / 2, 306);
    g.fillStyle = 'rgba(255, 233, 200, 0.8)';
    g.font = `16px ${NUM_FONT}`;
    if ('letterSpacing' in g) g.letterSpacing = '2px';
    g.fillText(`DAY ${game.run.day + 1} BEGINS`, VIEW.width / 2, 338);
    if (game.anchoredCount() > 0) {
      g.fillStyle = '#ffd479';
      g.fillText(`${game.anchoredCount()} ANCHORED BLOCKS HELD`, VIEW.width / 2, 366);
    }
    g.restore();
  }

  function drawWon(game, best) {
    const { run } = game;
    g.fillStyle = 'rgba(28, 16, 34, 0.66)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const glow = g.createRadialGradient(VIEW.width / 2, 250, 20, VIEW.width / 2, 250, 450);
    glow.addColorStop(0, 'rgba(255, 210, 140, 0.28)');
    glow.addColorStop(1, 'rgba(255, 180, 120, 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(VIEW.width / 2 - 320, 196, 640, 340, 18);
    g.textAlign = 'center';
    g.fillStyle = '#ffe6a6';
    g.font = `bold 64px ${FONT}`;
    g.fillText('DAYBREAK', VIEW.width / 2, 278);
    g.fillStyle = '#eafffa';
    g.font = `bold 21px ${FONT}`;
    g.fillText('The loop breaks. Every shard is home.', VIEW.width / 2, 320);
    g.fillStyle = 'rgba(255, 233, 200, 0.85)';
    g.font = `16px ${NUM_FONT}`;
    g.fillText(`DAY ${run.day}   ·   ${formatTime(run.time)}   ·   ${run.shards}/${SHARDS} SHARDS`, VIEW.width / 2, 360);
    g.fillStyle = 'rgba(143, 245, 220, 0.75)';
    g.fillText(`${run.dug} MINED   ·   ${run.placed} PLACED   ·   ${game.anchoredCount()} ANCHORED`, VIEW.width / 2, 388);
    g.fillStyle = 'rgba(255, 233, 200, 0.62)';
    g.font = `14px ${NUM_FONT}`;
    g.fillText(`falls ${run.falls}   ·   lanterns ${run.lanterns}`, VIEW.width / 2, 416);
    if (best > 0) {
      g.fillStyle = 'rgba(234, 255, 250, 0.62)';
      g.fillText(`best daybreak  ${formatTime(best)}`, VIEW.width / 2, 446);
    }
    g.fillStyle = '#ffd479';
    g.font = `bold 22px ${FONT}`;
    g.fillText('Press Space to wake in a new sky', VIEW.width / 2, 494);
  }

  function drawLost(game) {
    const { run } = game;
    g.fillStyle = 'rgba(14, 8, 22, 0.76)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(VIEW.width / 2 - 310, 210, 620, 322, 18, 'rgba(36, 20, 32, 0.9)', 'rgba(255, 160, 120, 0.32)');
    g.textAlign = 'center';
    g.fillStyle = '#ffb08a';
    g.font = `bold 46px ${FONT}`;
    g.fillText('THE DAWN SLIPS AWAY', VIEW.width / 2, 280);
    g.fillStyle = 'rgba(255, 233, 200, 0.8)';
    g.font = `17px ${FONT}`;
    g.fillText('Your three lanterns are out. The isle keeps the rest.', VIEW.width / 2, 320);
    g.fillStyle = 'rgba(255, 233, 200, 0.85)';
    g.font = `16px ${NUM_FONT}`;
    g.fillText(`DAY ${run.day}   ·   ${run.shards}/${SHARDS} SHARDS   ·   ${formatTime(run.time)}`, VIEW.width / 2, 360);
    g.fillStyle = 'rgba(143, 245, 220, 0.7)';
    g.fillText(`${run.dug} MINED   ·   ${run.placed} PLACED   ·   ${game.anchoredCount()} ANCHORED`, VIEW.width / 2, 388);
    g.fillStyle = '#ffd479';
    g.font = `15px ${FONT}`;
    g.fillText('Spend Dawnstone (F) on a bridge or tower: anchors outlive the dawn.', VIEW.width / 2, 428);
    g.fillStyle = '#ffd479';
    g.font = `bold 21px ${FONT}`;
    g.fillText('Press Space to try a new sky', VIEW.width / 2, 482);
  }

  /** Paint one whole frame of `game` in its current mode. */
  function draw(game, mouse, best, muted = false) {
    const now = performance.now() / 1000;
    drawBackdrop(game, now);
    drawTiles(game);
    drawWanderer(game);
    drawParticles(game);
    const { run } = game;

    // A warm flare when a structure is anchored, so the F press lands.
    if (run.anchorFlash > 0) {
      const b = game.player.body;
      const px = (b.x + PLAYER.width / 2) * TILE - game.camera.x;
      const py = (b.y + PLAYER.height / 2) * TILE - game.camera.y;
      const flare = g.createRadialGradient(px, py, 8, px, py, 220);
      flare.addColorStop(0, `rgba(255, 220, 150, ${(run.anchorFlash / 0.45) * 0.3})`);
      flare.addColorStop(1, 'rgba(255, 200, 120, 0)');
      g.fillStyle = flare;
      g.fillRect(px - 220, py - 220, 440, 440);
    }

    if (run.mode === MODE_PLAY) {
      drawAim(game, mouse);
      drawHud(game, muted);
    } else if (run.mode === MODE_TITLE) {
      drawTitle(game, best);
    } else if (run.mode === MODE_PAUSED) {
      drawHud(game, muted);
      drawPause(game);
    } else if (run.mode === MODE_REWIND) {
      drawRewind(game);
    } else if (run.mode === MODE_WON) {
      drawWon(game, best);
    } else if (run.mode === MODE_LOST) {
      drawLost(game);
    }

    // A light vignette to sit the world in the frame.
    const vignette = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.35, VIEW.width / 2, VIEW.height / 2, VIEW.height * 1.05);
    vignette.addColorStop(0, 'rgba(10, 6, 18, 0)');
    vignette.addColorStop(1, 'rgba(10, 6, 18, 0.45)');
    g.fillStyle = vignette;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  return { draw };
}
