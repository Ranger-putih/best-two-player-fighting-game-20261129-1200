// Ember Clash — the match simulation: movement, hitboxes, projectiles,
// rounds, timer, hitstop, particles and floating damage numbers.
// Pure step function: world.step(dt, input) advances one fixed tick.
import {
  ARENA, FLOOR_Y, GRAVITY, JUMP_SPEED, MOVES, ROUND_TIME, ROUNDS_TO_WIN, STEP, VIEW,
} from './config.js';
import { POSE, applyHit, makeFighter, moveIsActive, moveIsBusy, startMove, walkSpeed } from './fighters.js';
import { makeRng } from './random.js';

export const PHASE = {
  TITLE: 'title',
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'round_end',
  MATCH_END: 'match_end',
};

export function makeWorld(seed = 20261129) {
  const world = {
    rng: makeRng(seed),
    phase: PHASE.TITLE,
    phaseTime: 0,
    mode: 'cpu',
    round: 1,
    timer: ROUND_TIME,
    fighters: [makeFighter(0, 380, 1), makeFighter(1, 900, -1)],
    projectiles: [],
    particles: [],
    popups: [],
    callouts: [],
    hitstop: 0,
    shake: 0,
    winner: null,
    matchWinner: null,
    introText: '',
    slowmo: 1,
    events: [],
  };
  return world;
}

/** Put both fighters back at their marks for a new round. */
export function resetRound(world) {
  world.fighters[0] = makeFighter(0, 380, 1);
  world.fighters[1] = makeFighter(1, 900, -1);
  world.fighters[0].roundsWon = world.prevRounds ? world.prevRounds[0] : 0;
  world.fighters[1].roundsWon = world.prevRounds ? world.prevRounds[1] : 0;
  world.projectiles = [];
  world.particles = [];
  world.popups = [];
  world.callouts = [];
  world.timer = ROUND_TIME;
  world.hitstop = 0;
  world.shake = 0;
  world.slowmo = 1;
  world.winner = null;
}

export function startMatch(world, mode) {
  world.mode = mode;
  world.round = 1;
  world.prevRounds = [0, 0];
  world.matchWinner = null;
  resetRound(world);
  world.phase = PHASE.INTRO;
  world.phaseTime = 0;
  world.introText = 'ROUND 1';
}

function startNextRound(world) {
  world.prevRounds = [world.fighters[0].roundsWon, world.fighters[1].roundsWon];
  world.round += 1;
  resetRound(world);
  world.phase = PHASE.INTRO;
  world.phaseTime = 0;
  world.introText = `ROUND ${world.round}`;
}

function endRound(world, winnerIndex, reason) {
  world.winner = winnerIndex;
  world.phase = PHASE.ROUND_END;
  world.phaseTime = 0;
  world.events.push({ type: 'round_end', winner: winnerIndex, reason });
  const loser = world.fighters[1 - winnerIndex];
  if (reason === 'ko') {
    loser.pose = POSE.KO;
    loser.poseTime = 0;
  }
  const winner = world.fighters[winnerIndex];
  winner.pose = POSE.WIN;
  winner.poseTime = 0;
  winner.roundsWon += 1;
  world.prevRounds = [world.fighters[0].roundsWon, world.fighters[1].roundsWon];
  world.callouts.push({ text: reason === 'ko' ? 'K.O.!' : 'TIME UP!', x: VIEW.width / 2, y: 250, life: 1.6, big: true });
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    world.matchWinner = winnerIndex;
  }
}

function spawnHitSparks(world, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const sp = 120 + world.rng() * 420;
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
      life: 0.35 + world.rng() * 0.3, maxLife: 0.65, size: 3 + world.rng() * 6, color,
    });
  }
}

function spawnProjectile(world, attacker) {
  const def = attacker.def;
  const y = FLOOR_Y - attacker.def.height * 0.62;
  const x = attacker.x + attacker.facing * (attacker.def.width / 2 + 26);
  world.projectiles.push({
    x, y, vx: attacker.facing * 620, owner: attacker === world.fighters[0] ? 0 : 1,
    color: def.id === 'ember' ? '#ff7a1a' : '#59c8ff', radius: 22, life: 1.6,
    label: def.id === 'ember' ? 'FIREBALL' : 'FROST LANCE',
  });
  world.callouts.push({ text: def.id === 'ember' ? 'FIREBALL!' : 'FROST LANCE!', x: attacker.x, y: FLOOR_Y - attacker.def.height - 30, life: 0.9, big: false });
}

/** Resolve one attacker's active move against the other fighter. */
function resolveAttack(world, attacker, defender) {
  if (!attacker.move) return;
  const spec = MOVES[attacker.move];
  const gap = Math.abs(defender.x - attacker.x) - (attacker.def.width + defender.def.width) / 2;
  const inRange = gap <= spec.range;
  if (attacker.move === 'special') {
    if (attacker.moveTime >= spec.startup && !attacker.moveHitDone) {
      attacker.moveHitDone = true;
      spawnProjectile(world, attacker);
    }
    return;
  }
  if (!moveIsActive(attacker) || attacker.moveHitDone) return;
  if (!inRange) return;
  if (defender.pose === POSE.KO) return;
  attacker.moveHitDone = true;
  const blocked = defender.blocking && defender.onGround && defender.facing === -attacker.facing;
  const damage = applyHit(defender, spec, attacker, blocked);
  attacker.meter = Math.min(100, attacker.meter + spec.meterGain);
  if (!blocked) attacker.meter = Math.min(100, attacker.meter + 4);
  const hitX = defender.x - defender.facing * defender.def.width * 0.4;
  const hitY = FLOOR_Y - defender.def.height * 0.62;
  spawnHitSparks(world, hitX, hitY, blocked ? '#9fd8ff' : '#ffd23f', blocked ? 8 : 18);
  world.popups.push({ text: blocked ? 'BLOCK' : `-${damage}`, x: hitX, y: hitY - 30, life: 0.8, color: blocked ? '#9fd8ff' : '#ffffff' });
  world.hitstop = blocked ? 0.05 : 0.09;
  world.shake = blocked ? 3 : 7;
  if (defender.hp <= 0) {
    world.slowmo = 0.35;
    spawnHitSparks(world, hitX, hitY, '#ffffff', 30);
  }
}

/** Resolve projectiles against fighters. */
function resolveProjectiles(world, dt) {
  for (const p of world.projectiles) {
    p.x += p.vx * dt;
    p.life -= dt;
    for (let i = 0; i < 2; i += 1) {
      const f = world.fighters[i];
      if (i === p.owner || f.pose === POSE.KO) continue;
      const dx = Math.abs(f.x - p.x);
      const inY = p.y > FLOOR_Y - f.def.height - 10 && p.y < FLOOR_Y + 10;
      if (dx < f.def.width / 2 + p.radius && inY) {
        const blocked = f.blocking && f.onGround && f.facing === -Math.sign(p.vx);
        const damage = applyHit(f, MOVES.special, world.fighters[p.owner], blocked);
        world.popups.push({ text: blocked ? 'BLOCK' : `-${damage}`, x: f.x, y: p.y - 40, life: 0.8, color: blocked ? '#9fd8ff' : '#ffffff' });
        spawnHitSparks(world, f.x, p.y, blocked ? '#9fd8ff' : p.color, blocked ? 8 : 16);
        world.hitstop = 0.08;
        world.shake = 6;
        p.life = 0;
        if (f.hp <= 0) world.slowmo = 0.35;
      }
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0 && p.x > -60 && p.x < VIEW.width + 60);
}

/** One fixed simulation tick. `input` is { p1: {...}, p2: {...} } of held keys. */
export function stepWorld(world, input, dt = STEP) {
  world.events = [];
  world.phaseTime += dt;
  const slow = world.slowmo < 1 ? dt * world.slowmo : dt;
  if (world.slowmo < 1) {
    world.slowmo = Math.min(1, world.slowmo + dt * 0.6);
    if (world.slowmo >= 1) world.slowmo = 1;
  }
  if (world.hitstop > 0) {
    world.hitstop -= dt;
    return world.events;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);

  if (world.phase === PHASE.TITLE) return world.events;
  if (world.phase === PHASE.INTRO) {
    if (world.phaseTime > 1.5) {
      world.phase = PHASE.FIGHT;
      world.phaseTime = 0;
      world.callouts.push({ text: 'FIGHT!', x: VIEW.width / 2, y: 250, life: 0.9, big: true });
    }
    return world.events;
  }
  if (world.phase === PHASE.ROUND_END) {
    updateFx(world, slow);
    if (world.phaseTime > 2.2) {
      if (world.matchWinner !== null) {
        world.phase = PHASE.MATCH_END;
        world.phaseTime = 0;
      } else {
        startNextRound(world);
      }
    }
    return world.events;
  }
  if (world.phase === PHASE.MATCH_END) {
    updateFx(world, slow);
    return world.events;
  }

  // FIGHT phase
  world.timer -= slow;
  if (world.timer <= 0) {
    world.timer = 0;
    const [a, b] = world.fighters;
    const winner = a.hp === b.hp ? (a.x < b.x ? 0 : 1) : a.hp > b.hp ? 0 : 1;
    endRound(world, winner, 'time');
    return world.events;
  }

  const f0 = world.fighters[0];
  const f1 = world.fighters[1];
  moveFighter(world, f0, input.p1, slow);
  moveFighter(world, f1, input.p2, slow);
  faceEachOther(f0, f1);
  resolveAttack(world, f0, f1);
  resolveAttack(world, f1, f0);
  resolveProjectiles(world, slow);
  updateFx(world, slow);

  if (f0.hp <= 0 && world.phase === PHASE.FIGHT) endRound(world, 1, 'ko');
  else if (f1.hp <= 0 && world.phase === PHASE.FIGHT) endRound(world, 0, 'ko');
  return world.events;
}

function faceEachOther(a, b) {
  if (a.pose === POSE.KO || b.pose === POSE.KO) return;
  a.facing = a.x < b.x ? 1 : -1;
  b.facing = b.x < a.x ? 1 : -1;
}

function moveFighter(world, f, keys, dt) {
  f.poseTime += dt;
  f.moveTime += dt;
  if (f.flash > 0) f.flash -= dt;
  if (f.hitstun > 0) f.hitstun -= dt;
  if (f.blockstun > 0) f.blockstun -= dt;
  if (f.pose === POSE.KO) {
    f.koFall = Math.min(1, f.koFall + dt * 2.2);
    f.vx *= 0.9;
    f.x += f.vx * dt;
    return;
  }
  if (f.move && !moveIsBusy(f)) {
    f.move = null;
    f.pose = POSE.IDLE;
    f.poseTime = 0;
  }
  const busy = !!f.move || f.hitstun > 0 || f.blockstun > 0;
  let vx = 0;
  f.blocking = false;
  if (!busy) {
    if (keys.left) vx -= walkSpeed(f);
    if (keys.right) vx += walkSpeed(f);
    if (keys.block) {
      f.blocking = true;
      vx = 0;
      f.pose = POSE.BLOCK;
    } else if (keys.left || keys.right) {
      f.pose = POSE.WALK;
      f.walkPhase += dt * 12;
    } else {
      f.pose = POSE.IDLE;
    }
    if (keys.jump && f.onGround) {
      f.vy = -JUMP_SPEED;
      f.onGround = false;
      f.pose = POSE.JUMP;
    }
    if (keys.jab) startMove(f, 'jab');
    else if (keys.kick) startMove(f, 'kick');
    else if (keys.special) startMove(f, 'special');
  } else if (f.move) {
    f.pose = f.move === 'jab' ? POSE.JAB : f.move === 'kick' ? POSE.KICK : POSE.SPECIAL;
  } else if (f.hitstun > 0) {
    f.pose = POSE.HIT;
  } else if (f.blockstun > 0) {
    f.pose = POSE.BLOCK;
  }
  if (!f.onGround) f.pose = POSE.JUMP;
  f.vx = vx + (f.hitstun > 0 || f.blockstun > 0 ? f.vx * 0.92 : 0);
  if (f.hitstun <= 0 && f.blockstun <= 0) f.vx = vx;
  f.x += f.vx * dt;
  f.vy += GRAVITY * dt;
  f.y += f.vy * dt;
  if (f.y >= 0) {
    f.y = 0;
    f.vy = 0;
    f.onGround = true;
  }
  f.x = Math.max(ARENA.left + f.def.width / 2, Math.min(ARENA.right - f.def.width / 2, f.x));
  // Keep fighters from overlapping: push them apart.
  const other = world.fighters[0] === f ? world.fighters[1] : world.fighters[0];
  const minGap = (f.def.width + other.def.width) / 2 - 6;
  const gap = other.x - f.x;
  if (Math.abs(gap) < minGap && f.onGround && other.onGround) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    f.x -= dir * push;
    other.x += dir * push;
  }
}

function updateFx(world, dt) {
  // A knocked-out fighter keeps falling even after the round ends, and a
  // hit-flash fades even while the round-end banner is up.
  for (const f of world.fighters) {
    if (f.pose === POSE.KO) f.koFall = Math.min(1, f.koFall + dt * 2.2);
    if (f.flash > 0) f.flash -= dt;
  }
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0 && p.y < FLOOR_Y + 40);
  for (const p of world.popups) {
    p.y -= 46 * dt;
    p.life -= dt;
  }
  world.popups = world.popups.filter((p) => p.life > 0);
  for (const c of world.callouts) c.life -= dt;
  world.callouts = world.callouts.filter((c) => c.life > 0);
  // Idle ember / snowflake ambience around the fighters.
  if (world.phase === PHASE.FIGHT && world.rng() < 0.25) {
    const f = world.fighters[Math.floor(world.rng() * 2)];
    world.particles.push({
      x: f.x + (world.rng() - 0.5) * 90, y: FLOOR_Y - f.def.height * (0.3 + world.rng() * 0.7),
      vx: (world.rng() - 0.5) * 30, vy: -30 - world.rng() * 40,
      life: 0.7, maxLife: 0.7, size: 2 + world.rng() * 3,
      color: f.def.id === 'ember' ? '#ff9a3c' : '#aee6ff',
    });
  }
}
