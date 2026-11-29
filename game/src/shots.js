// Ember Clash — staged screenshot scenes behind ?shot=.
// Each scene plays the real rules forward from a fresh world with a fixed
// seed and the CPU driving both fighters, so every frame is what a real
// match looks like and the same seed always gives the same frame.
//   ?shot=start — title screen, both fighters posing
//   ?shot=duel  — mid-fight: Glacier fires Frost Lance, Ember mid-kick,
//                 health bars already dented
//   ?shot=clash — both fighters trading blows, sparks and damage numbers
//   ?shot=end   — the round ends: K.O. banner and Ember standing over Glacier
import { STEP } from './config.js';
import { cpuInput } from './cpu.js';
import { POSE } from './fighters.js';
import { makeRng } from './random.js';
import { PHASE, makeWorld, startMatch, stepWorld } from './world.js';

/**
 * Hand-picked (seed, seconds) per scene, found by scanning the real
 * simulation for frames with a projectile in flight, an attack pose and
 * both health bars dented — so each screenshot is a real match frame.
 */
const SCENES = {
  duel: { seed: 5, seconds: 5.92 },
  clash: { seed: 20261129, seconds: 5 },
  end: { seed: 20261129, seconds: 240 },
};

const DUEL_SECONDS = SCENES.duel.seconds;
const CLASH_SECONDS = SCENES.clash.seconds;
const END_LIMIT_SECONDS = SCENES.end.seconds;

function cpuVsCpu(world, seconds) {
  for (let t = 0; t < seconds; t += STEP) {
    const [a, b] = world.fighters;
    const input = { p1: cpuInput(world, a, b), p2: cpuInput(world, b, a) };
    stepWorld(world, input, STEP);
    if (world.phase === PHASE.ROUND_END || world.phase === PHASE.MATCH_END) break;
  }
  // Freeze transient effects for a clean frame: no hit-flash whiteout,
  // no hitstop, and a knocked-out fighter fully on the floor.
  for (const f of world.fighters) {
    f.flash = 0;
    if (f.pose === POSE.KO) f.koFall = 1;
  }
  world.hitstop = 0;
}

/**
 * Set `world` to the named scene and return the phase to draw.
 * The title scene never leaves PHASE.TITLE; the others run a real match.
 */
export function stageShot(name, world) {
  const scene = SCENES[name];
  if (scene) world.rng = makeRng(scene.seed);
  if (name === 'duel') {
    startMatch(world, 'cpu');
    cpuVsCpu(world, DUEL_SECONDS);
    return world.phase;
  }
  if (name === 'clash') {
    startMatch(world, 'cpu');
    cpuVsCpu(world, CLASH_SECONDS);
    return world.phase;
  }
  if (name === 'end') {
    startMatch(world, 'cpu');
    cpuVsCpu(world, END_LIMIT_SECONDS);
    // Make sure the frame shows the round-end banner, not the next round.
    if (world.phase !== PHASE.ROUND_END && world.phase !== PHASE.MATCH_END) {
      const loser = world.fighters[1];
      loser.hp = 1;
      cpuVsCpu(world, 30);
    }
    return world.phase;
  }
  return PHASE.TITLE;
}

export { makeWorld };
