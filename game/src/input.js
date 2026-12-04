// Keyboard and pointer input. Held keys give a steering vector; one-shot presses
// (confirm, pause, scan, mute, journal, upgrades) are queued as bit flags and taken once
// by the loop, so a press between two frames is never lost and never counted twice.
// Pointer clicks are reported with their position, so the loop can hit-test buttons.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_MUTE = 8;
export const ACTION_JOURNAL = 16;
export const ACTION_UPGRADES = 32;
export const ACTION_FAST = 64;
export const ACTION_HELP = 128;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SCAN = new Set(['KeyE']);
const MUTE = new Set(['KeyM']);
const JOURNAL = new Set(['KeyJ']);
const UPGRADES = new Set(['KeyU']);
const FAST = new Set(['KeyT']);
const HELP = new Set(['KeyH']);

export function createInput(target) {
  const keys = { up: false, down: false, left: false, right: false, fast: false };
  let actions = 0;
  let click = null;
  let mouse = { x: 0, y: 0 };

  function press(set, code) {
    return set.has(code);
  }

  window.addEventListener('keydown', (event) => {
    if (press(UP, event.code)) keys.up = true;
    else if (press(DOWN, event.code)) keys.down = true;
    else if (press(LEFT, event.code)) keys.left = true;
    else if (press(RIGHT, event.code)) keys.right = true;
    else if (press(CONFIRM, event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (press(PAUSE, event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (press(SCAN, event.code)) { if (!event.repeat) actions |= ACTION_SCAN; }
    else if (press(MUTE, event.code)) { if (!event.repeat) actions |= ACTION_MUTE; }
    else if (press(JOURNAL, event.code)) { if (!event.repeat) actions |= ACTION_JOURNAL; }
    else if (press(UPGRADES, event.code)) { if (!event.repeat) actions |= ACTION_UPGRADES; }
    else if (press(FAST, event.code)) { keys.fast = true; actions |= ACTION_FAST; }
    else if (press(HELP, event.code)) { if (!event.repeat) actions |= ACTION_HELP; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (press(UP, event.code)) keys.up = false;
    else if (press(DOWN, event.code)) keys.down = false;
    else if (press(LEFT, event.code)) keys.left = false;
    else if (press(RIGHT, event.code)) keys.right = false;
    else if (press(FAST, event.code)) keys.fast = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    keys.up = false; keys.down = false; keys.left = false; keys.right = false; keys.fast = false;
  });
  target.addEventListener('pointermove', (event) => {
    mouse = { x: event.clientX, y: event.clientY };
  });
  target.addEventListener('pointerdown', (event) => {
    click = { x: event.clientX, y: event.clientY };
    mouse = { x: event.clientX, y: event.clientY };
  });
  target.addEventListener('wheel', (event) => {
    event.preventDefault();
  }, { passive: false });

  return {
    /** Steering vector, each component -1, 0 or 1. */
    steer() {
      return {
        x: (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
        y: (keys.down ? 1 : 0) - (keys.up ? 1 : 0),
      };
    },
    get fast() { return keys.fast; },
    get mouse() { return mouse; },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last pointer click since the last call, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
