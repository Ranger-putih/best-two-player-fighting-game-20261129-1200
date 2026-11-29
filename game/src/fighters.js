// Ember Clash — one fighter: body, health, meter, current move and pose.
// A fighter is a plain state object; world.js moves it, render.js draws it.
import { FIGHTER_DEFS, MOVES, WALK_SPEED } from './config.js';

export const POSE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  CROUCH: 'crouch',
  BLOCK: 'block',
  JAB: 'jab',
  KICK: 'kick',
  SPECIAL: 'special',
  HIT: 'hit',
  KO: 'ko',
  WIN: 'win',
};

export function makeFighter(defIndex, x, facing) {
  const def = FIGHTER_DEFS[defIndex];
  return {
    def,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    maxHp: 100,
    meter: 0,
    maxMeter: 100,
    roundsWon: 0,
    pose: POSE.IDLE,
    poseTime: 0,
    move: null,
    moveTime: 0,
    moveHitDone: false,
    hitstun: 0,
    blockstun: 0,
    blocking: false,
    onGround: true,
    walkPhase: 0,
    flash: 0,
    koFall: 0,
  };
}

/** Start a move if the fighter is free to act; returns true when it started. */
export function startMove(fighter, moveKey) {
  if (fighter.pose === POSE.KO || fighter.hitstun > 0 || fighter.blockstun > 0) return false;
  if (fighter.move) return false;
  const spec = MOVES[moveKey];
  if (moveKey === 'special' && fighter.meter < spec.meterCost) return false;
  if (moveKey === 'special') fighter.meter -= spec.meterCost;
  fighter.move = moveKey;
  fighter.moveTime = 0;
  fighter.moveHitDone = false;
  fighter.pose = moveKey === 'jab' ? POSE.JAB : moveKey === 'kick' ? POSE.KICK : POSE.SPECIAL;
  fighter.poseTime = 0;
  return true;
}

/** Is this move in its active (can-hit) window right now? */
export function moveIsActive(fighter) {
  if (!fighter.move) return false;
  const spec = MOVES[fighter.move];
  return fighter.moveTime >= spec.startup && fighter.moveTime < spec.startup + spec.active;
}

/** Is the fighter busy in a move's recovery (cannot act yet)? */
export function moveIsBusy(fighter) {
  if (!fighter.move) return false;
  const spec = MOVES[fighter.move];
  return fighter.moveTime < spec.startup + spec.active + spec.recover;
}

/** Apply damage to a fighter; returns the damage actually dealt. */
export function applyHit(defender, spec, attacker, blocked) {
  let damage = spec.damage;
  if (blocked) damage = Math.max(1, Math.floor(damage / 4));
  defender.hp = Math.max(0, defender.hp - damage);
  defender.flash = 0.14;
  if (blocked) {
    defender.blockstun = 0.22;
    defender.vx = attacker.facing * spec.knockback * 0.4;
  } else {
    defender.hitstun = spec.hitstun;
    defender.pose = POSE.HIT;
    defender.poseTime = 0;
    defender.vx = attacker.facing * spec.knockback;
    if (defender.hp <= 0) {
      defender.pose = POSE.KO;
      defender.poseTime = 0;
    }
  }
  return damage;
}

/** Walk speed in pixels per second, from the fighter's build. */
export function walkSpeed(fighter) {
  return fighter.def.build === 'bulky' ? WALK_SPEED * 0.94 : WALK_SPEED * 1.06;
}
