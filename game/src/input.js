// Keyboard and mouse: A/D or the arrows run, W/Space jumps, the pointer aims at a cell, holding the
// left button mines and holding the right button places. Keys 1 to 5 and the wheel pick a hotbar
// slot; Space, Enter, P and Escape are one-shot presses queued for the loop.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_ANCHOR = 4;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, left: false, right: false };
  let actions = 0;
  let slot = -1;
  let wheel = 0;

  function aim(event) {
    const box = canvas.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  }

  window.addEventListener('keydown', (event) => {
    if (!event.repeat) {
      if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
      if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
      if (event.code === 'KeyF') actions |= ACTION_ANCHOR;
      if (/^Digit[1-6]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    }
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space' || event.code === 'Tab') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.left = false;
    mouse.right = false;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', aim);
  canvas.addEventListener('pointerdown', (event) => {
    aim(event);
    if (event.button === 0) {
      mouse.left = true;
      actions |= ACTION_CONFIRM;
    }
    if (event.button === 2) mouse.right = true;
  });
  window.addEventListener('pointerup', (event) => {
    if (event.button === 0) mouse.left = false;
    if (event.button === 2) mouse.right = false;
  });
  canvas.addEventListener('wheel', (event) => {
    wheel += event.deltaY > 0 ? 1 : -1;
    event.preventDefault();
  }, { passive: false });

  return {
    mouse,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    takeSlot() {
      let taken = slot;
      slot = -1;
      if (wheel !== 0) taken = (Math.max(0, taken) + wheel + 6) % 6;
      wheel = 0;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
