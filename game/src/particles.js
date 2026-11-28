// Small pixel chips thrown by mined blocks, puffs from placed ones and sparks from dawn shards.
// Positions are in tiles, so the renderer only subtracts the camera; the array is capped so a long
// session cannot grow it without bound.
const MAX = 320;

export function createParticles() {
  const list = [];

  function add(particle) {
    if (list.length >= MAX) list.shift();
    list.push(particle);
  }

  function burst(cx, cy, colours, count, speed, life, gravity = 26) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.35 + Math.random() * 0.9);
      add({
        x: cx + 0.15 + Math.random() * 0.7,
        y: cy + 0.15 + Math.random() * 0.7,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - speed * 0.5,
        life: life * (0.6 + Math.random() * 0.6),
        max: life,
        size: 2 + Math.floor(Math.random() * 3),
        colour: colours[Math.floor(Math.random() * colours.length)],
        gravity,
      });
    }
  }

  return {
    list,
    blockBreak(cx, cy, block) {
      burst(cx, cy, [block.base, block.light, block.dark], 9, 5.4, 0.55);
    },
    place(cx, cy, block) {
      burst(cx, cy, [block.light, block.base], 5, 2.2, 0.32, 10);
    },
    shard(cx, cy) {
      burst(cx, cy, ['#8ff5dc', '#d6fff5', '#5ad9c0', '#ffe6a6'], 16, 4.6, 0.9, 4);
    },
    dust(cx, cy) {
      burst(cx, cy, ['#c9b9a0', '#e6d9c2'], 4, 1.6, 0.3, 8);
    },
    sparkle(cx, cy) {
      burst(cx, cy, ['#ffe6a6', '#fff6d8'], 2, 1.2, 0.5, -2);
    },
    /** A warm rune-flare rising off each cell of a structure that has just been anchored. */
    anchor(cells) {
      cells.slice(0, 14).forEach((cell, i) => {
        for (let k = 0; k < 2; k += 1) {
          add({
            x: cell.x + 0.2 + Math.random() * 0.6,
            y: cell.y + 0.3 + Math.random() * 0.5,
            vx: (Math.random() - 0.5) * 1.2,
            vy: -2.2 - Math.random() * 2.4,
            life: 0.7 + Math.random() * 0.6,
            max: 1.1,
            size: 2,
            colour: i % 2 === 0 ? '#ffd479' : '#ffeec2',
            gravity: -4,
          });
        }
      });
    },
    /** The dawn rewind: a wide curtain of rising light across the visible sky. */
    rewindBurst(cx, cy) {
      const colours = ['#ffeec2', '#ffcf6a', '#8ff5dc', '#d6fff5', '#ffb36a'];
      for (let i = 0; i < 90; i += 1) {
        add({
          x: cx + (Math.random() - 0.5) * 46,
          y: cy + (Math.random() - 0.5) * 30,
          vx: (Math.random() - 0.5) * 1.6,
          vy: -5 - Math.random() * 13,
          life: 1.1 + Math.random() * 1.3,
          max: 2.4,
          size: 2 + Math.floor(Math.random() * 3),
          colour: colours[Math.floor(Math.random() * colours.length)],
          gravity: -7,
        });
      }
    },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const p = list[i];
        p.life -= dt;
        if (p.life <= 0) {
          list.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    },
  };
}
