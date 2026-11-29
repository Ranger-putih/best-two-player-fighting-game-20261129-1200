// Ember Clash — keyboard input for two players on one keyboard.
// P1: A/D move, W jump, S block, F jab, G kick, H special.
// P2: arrows move/jump/block, K jab, L kick, ; special (also , . / as alternates).
const P1_KEYS = {
  KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'block',
  KeyF: 'jab', KeyG: 'kick', KeyH: 'special',
};
const P2_KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'block',
  KeyK: 'jab', KeyL: 'kick', Semicolon: 'special',
  Comma: 'jab', Period: 'kick', Slash: 'special',
};

function emptyInput() {
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
}

export function makeInput() {
  return {
    p1: emptyInput(),
    p2: emptyInput(),
    // Edge-triggered presses: a quick tap (down + up inside one frame)
    // must still fire once, so keydown queues the press and keyup never
    // clears it — consumePresses() reads and clears the queue.
    queued: new Set(),
    anyKey: false,
  };
}

/** Attach keyboard listeners; returns a detach function. */
export function attachKeyboard(input, onAction) {
  function down(event) {
    if (event.repeat) return;
    const p1 = P1_KEYS[event.code];
    const p2 = P2_KEYS[event.code];
    if (p1) {
      input.p1[p1] = true;
      input.queued.add(`p1:${p1}`);
      event.preventDefault();
    }
    if (p2) {
      input.p2[p2] = true;
      input.queued.add(`p2:${p2}`);
      event.preventDefault();
    }
    input.anyKey = true;
    if (onAction) onAction(event.code);
  }
  function up(event) {
    const p1 = P1_KEYS[event.code];
    const p2 = P2_KEYS[event.code];
    if (p1) input.p1[p1] = false;
    if (p2) input.p2[p2] = false;
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

/**
 * Edge-triggered attacks: turn queued key presses into one-shot inputs, so
 * holding an attack button does not auto-repeat the move every frame, and a
 * tap shorter than one frame still fires once.
 */
export function consumePresses(input) {
  const out = { p1: { ...input.p1 }, p2: { ...input.p2 } };
  for (const key of ['jab', 'kick', 'special', 'jump']) {
    out.p1[key] = input.queued.has(`p1:${key}`);
    out.p2[key] = input.queued.has(`p2:${key}`);
  }
  input.queued.clear();
  return out;
}
