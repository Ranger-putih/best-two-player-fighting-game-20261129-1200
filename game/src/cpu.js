// Ember Clash — CPU autopilot: approaches, attacks in range, blocks
// sometimes, jumps occasionally, fires its special when the meter is full.
// Also drives both fighters for the staged screenshot scenes.
import { MOVES } from './config.js';
import { POSE } from './fighters.js';

export function cpuInput(world, me, foe) {
  const input = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
  const rng = world.rng;
  if (me.pose === POSE.KO || me.hitstun > 0 || me.blockstun > 0 || me.move) return input;
  const gap = Math.abs(foe.x - me.x) - (me.def.width + foe.def.width) / 2;
  const dir = foe.x > me.x ? 1 : -1;
  const foeAttacking = !!foe.move && foe.moveTime < MOVES[foe.move].startup + MOVES[foe.move].active;

  // Block a telegraphed attack sometimes instead of trading.
  if (foeAttacking && gap < 150 && rng() < 0.35) {
    input.block = true;
    return input;
  }
  // Fire the special from mid-range when the meter is full.
  if (me.meter >= MOVES.special.meterCost && gap > 160 && gap < 520 && rng() < 0.5) {
    input.special = true;
    return input;
  }
  if (gap > MOVES.kick.range) {
    if (dir > 0) input.right = true;
    else input.left = true;
    if (rng() < 0.01) input.jump = true;
    return input;
  }
  if (gap <= MOVES.jab.range) {
    if (rng() < 0.55) input.jab = true;
    else if (rng() < 0.4) input.kick = true;
    return input;
  }
  if (rng() < 0.7) input.kick = true;
  else input.jab = true;
  return input;
}
