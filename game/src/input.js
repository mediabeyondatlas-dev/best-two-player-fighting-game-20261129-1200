// Keyboard and mouse input. One job: turn raw DOM events into the per-frame
// intents each fighter reads (held keys, just-pressed edges, mouse clicks).

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];

  function keyName(event) {
    // Use e.code so layouts do not matter; normalise the few keys we read.
    return event.code;
  }

  function onKeyDown(event) {
    const code = keyName(event);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) event.preventDefault();
    if (!held.has(code)) pressed.add(code);
    held.add(code);
  }

  function onKeyUp(event) {
    held.delete(keyName(event));
  }

  function onMouseDown(event) {
    clicks.push({ x: event.clientX, y: event.clientY });
  }

  return {
    attach(canvas) {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      canvas.addEventListener('mousedown', onMouseDown);
    },
    isHeld(code) {
      return held.has(code);
    },
    wasPressed(code) {
      return pressed.has(code);
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    endFrame() {
      pressed.clear();
    },
    // Test / autopilot hook: pretend a key is held or freshly pressed.
    inject(code, down) {
      if (down) {
        if (!held.has(code)) pressed.add(code);
        held.add(code);
      } else {
        held.delete(code);
      }
    },
    clear() {
      held.clear();
      pressed.clear();
      clicks.length = 0;
    },
  };
}

// Control maps: which physical keys drive each fighter.
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'Comma',
  kick: 'Period',
  special: 'Slash',
};

// Read a fighter's intent from the input state for this frame.
export function readIntent(input, keys) {
  const left = input.isHeld(keys.left);
  const right = input.isHeld(keys.right);
  return {
    move: (right ? 1 : 0) - (left ? 1 : 0),
    jump: input.wasPressed(keys.jump),
    block: input.isHeld(keys.block),
    punch: input.wasPressed(keys.punch),
    kick: input.wasPressed(keys.kick),
    special: input.wasPressed(keys.special),
  };
}
