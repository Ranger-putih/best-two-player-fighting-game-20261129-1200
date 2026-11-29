// Ember Clash — shared constants for the two-player fighting game.
// One screen, two fighters, 60-second rounds, best of three.
export const VIEW = { width: 1280, height: 720 };
export const FLOOR_Y = 620;
export const ARENA = { left: 60, right: 1220 };
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 2400;
export const WALK_SPEED = 300;
export const JUMP_SPEED = 900;
export const STEP = 1 / 60;

/** Move table shared by both fighters; each move has its own reach and recovery. */
export const MOVES = {
  jab: { name: 'Jab', damage: 6, range: 78, startup: 0.07, active: 0.08, recover: 0.14, hitstun: 0.32, knockback: 120, meterGain: 8 },
  kick: { name: 'Kick', damage: 10, range: 118, startup: 0.12, active: 0.1, recover: 0.24, hitstun: 0.42, knockback: 220, meterGain: 12 },
  special: { name: 'Special', damage: 14, range: 9999, startup: 0.18, active: 0.1, recover: 0.34, hitstun: 0.5, knockback: 320, meterGain: 0, meterCost: 50 },
};

export const FIGHTER_DEFS = [
  {
    id: 'ember',
    name: 'EMBER',
    title: 'The Living Flame',
    body: '#e2481f',
    dark: '#8f1d0b',
    light: '#ffb347',
    accent: '#ffdd55',
    width: 86,
    height: 218,
    build: 'bulky',
  },
  {
    id: 'glacier',
    name: 'GLACIER',
    title: 'The Frozen Peak',
    body: '#2f7fd0',
    dark: '#123a6e',
    light: '#8fd8ff',
    accent: '#d8f6ff',
    width: 70,
    height: 238,
    build: 'slim',
  },
];
