// Ember Clash — all canvas drawing: the dusk arena, two procedurally drawn
// fighters (Ember bulky with flame hair, Glacier tall and slim with an ice
// crown), HUD (health bars, timer, round pips, meters), projectiles,
// particles, popups and every screen (title, intro, round end, match end).
import { ARENA, FLOOR_Y, ROUND_TIME, VIEW } from './config.js';
import { POSE } from './fighters.js';
import { PHASE } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(10,6,20,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#5b2350');
  sky.addColorStop(0.8, '#c65a2e');
  sky.addColorStop(1, '#e88a3c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, FLOOR_Y + 4);
  // Low sun.
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 180);
  sun.addColorStop(0, 'rgba(255,214,120,0.95)');
  sun.addColorStop(0.4, 'rgba(255,150,60,0.55)');
  sun.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(380, 220, 520, 500);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(640, 470, 52, 0, Math.PI * 2);
  ctx.fill();
  // Volcano (Ember's side) and glacier peak (Glacier's side).
  ctx.fillStyle = '#3a1c40';
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(0, 430);
  ctx.lineTo(120, 300);
  ctx.lineTo(240, 430);
  ctx.lineTo(330, FLOOR_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5a1f';
  ctx.beginPath();
  ctx.moveTo(102, 330);
  ctx.lineTo(120, 300);
  ctx.lineTo(138, 330);
  ctx.lineTo(128, 322);
  ctx.lineTo(120, 336);
  ctx.lineTo(112, 322);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c4a72';
  ctx.beginPath();
  ctx.moveTo(950, FLOOR_Y);
  ctx.lineTo(1090, 270);
  ctx.lineTo(1280, 470);
  ctx.lineTo(1280, FLOOR_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#cfeaff';
  ctx.beginPath();
  ctx.moveTo(1062, 312);
  ctx.lineTo(1090, 270);
  ctx.lineTo(1118, 312);
  ctx.lineTo(1102, 300);
  ctx.lineTo(1090, 318);
  ctx.lineTo(1078, 300);
  ctx.closePath();
  ctx.fill();
  // Arena floor.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
  floor.addColorStop(0, '#4a2c4e');
  floor.addColorStop(0.12, '#33203e');
  floor.addColorStop(1, '#1c1226');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.fillStyle = 'rgba(255,190,90,0.16)';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, 3);
  ctx.strokeStyle = 'rgba(255,210,120,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(640, FLOOR_Y + 6);
  ctx.lineTo(640, VIEW.height);
  ctx.stroke();
  // Torches at both ends, flames flickering.
  for (const tx of [90, 1190]) {
    ctx.fillStyle = '#2a1608';
    ctx.fillRect(tx - 4, FLOOR_Y - 66, 8, 66);
    const flick = Math.sin(time * 9 + tx) * 4;
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath();
    ctx.moveTo(tx, FLOOR_Y - 108 + flick);
    ctx.quadraticCurveTo(tx + 16, FLOOR_Y - 82, tx, FLOOR_Y - 62);
    ctx.quadraticCurveTo(tx - 16, FLOOR_Y - 82, tx, FLOOR_Y - 108 + flick);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(tx, FLOOR_Y - 78, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Banners removed: the HUD health bars sit at the top, so stage text
  // there would hide behind them.
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** Draw one fighter at its feet position, facing `facing` (1 right, -1 left). */
function drawFighter(ctx, f, time) {
  const def = f.def;
  const h = def.height;
  const w = def.width;
  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : def.body;
  const dark = flash ? '#eeeeee' : def.dark;
  const light = flash ? '#ffffff' : def.light;
  ctx.save();
  ctx.translate(f.x, FLOOR_Y + f.y);
  ctx.scale(f.facing, 1);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, w * 0.62, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.pose === POSE.KO) {
    // Fallen flat: body horizontal, head on the floor.
    const fall = f.koFall;
    ctx.rotate(-Math.PI / 2 * fall * 0.94);
    ctx.translate(0, -h * 0.06);
    ctx.fillStyle = body;
    rr(ctx, -w * 0.32, -h * 0.62, w * 0.64, h * 0.6, 18);
    ctx.fill();
    ctx.fillStyle = dark;
    rr(ctx, -w * 0.32, -h * 0.2, w * 0.64, h * 0.2, 8);
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(w * 0.42, -h * 0.5, h * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const bob = f.pose === POSE.IDLE ? Math.sin(time * 3.2 + f.x) * 3 : 0;
  const crouch = f.pose === POSE.BLOCK || f.pose === POSE.CROUCH ? 16 : 0;
  const hipY = -h * 0.52 + crouch - bob * 0.4;
  const shoulderY = hipY - h * 0.3 + bob * 0.3;
  const headY = shoulderY - h * 0.13;
  const lean = f.pose === POSE.HIT ? -0.22 : f.pose === POSE.WIN ? -0.08 : f.pose === POSE.JAB || f.pose === POSE.KICK ? 0.14 : 0.05;
  const airLift = f.onGround ? 0 : 26;
  ctx.translate(0, -airLift);

  // Legs.
  const walkSwing = f.pose === POSE.WALK ? Math.sin(f.walkPhase) * 26 : 0;
  const legLen = h * 0.5 - crouch;
  if (f.pose === POSE.KICK) {
    // Front leg extended straight forward (the long-range kick).
    limb(ctx, 0, hipY, w * 0.1, -legLen * 0.4, w * 0.2, dark);
    limb(ctx, 0, hipY, w * 0.78, hipY + 6, w * 0.2, body);
    ctx.fillStyle = light;
    rr(ctx, w * 0.72, hipY - 4, 26, 20, 6);
    ctx.fill();
  } else if (f.pose === POSE.JUMP) {
    limb(ctx, 0, hipY, -w * 0.16, -legLen * 0.45, w * 0.2, dark);
    limb(ctx, 0, hipY, w * 0.2, -legLen * 0.35, w * 0.2, body);
  } else {
    limb(ctx, 0, hipY, -w * 0.14 + walkSwing * 0.4, 0, w * 0.2, dark);
    limb(ctx, 0, hipY, w * 0.18 - walkSwing * 0.4, 0, w * 0.2, body);
  }

  // Torso (leaning slightly toward the foe).
  ctx.save();
  ctx.translate(0, (hipY + shoulderY) / 2);
  ctx.rotate(lean);
  const torsoH = shoulderY - hipY;
  const torsoW = w * (def.build === 'bulky' ? 0.78 : 0.6);
  ctx.fillStyle = body;
  rr(ctx, -torsoW / 2, -torsoH / 2 - 4, torsoW, torsoH + 8, 14);
  ctx.fill();
  ctx.fillStyle = dark;
  rr(ctx, -torsoW / 2, torsoH / 2 - 12, torsoW, 12, 6);
  ctx.fill();
  // Chest emblem: flame for Ember, snowflake for Glacier.
  ctx.fillStyle = light;
  if (def.id === 'ember') {
    ctx.beginPath();
    ctx.moveTo(0, -torsoH / 2 + 12);
    ctx.quadraticCurveTo(12, 0, 0, 12);
    ctx.quadraticCurveTo(-12, 0, 0, -torsoH / 2 + 12);
    ctx.fill();
  } else {
    ctx.fillRect(-2, -torsoH / 2 + 10, 4, 22);
    ctx.fillRect(-11, -torsoH / 2 + 18, 22, 4);
  }
  ctx.restore();

  // Head.
  const headR = h * 0.115;
  const hx = 6;
  ctx.fillStyle = flash ? '#ffffff' : '#f2c89b';
  ctx.beginPath();
  ctx.arc(hx, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  // Eyes: angry, looking at the foe.
  ctx.fillStyle = '#1a0c08';
  ctx.fillRect(hx + headR * 0.2, headY - 3, 7, 4);
  ctx.fillRect(hx + headR * 0.55, headY - 3, 7, 4);
  if (def.id === 'ember') {
    // Flame hair.
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(hx - headR, headY - headR * 0.4);
    ctx.lineTo(hx - headR * 1.2, headY - headR * 1.9);
    ctx.lineTo(hx - headR * 0.2, headY - headR * 1.1);
    ctx.lineTo(hx + headR * 0.4, headY - headR * 2.1);
    ctx.lineTo(hx + headR * 0.9, headY - headR * 0.9);
    ctx.lineTo(hx + headR * 0.9, headY - headR * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(hx - headR * 0.5, headY - headR * 0.5);
    ctx.lineTo(hx, headY - headR * 1.5);
    ctx.lineTo(hx + headR * 0.5, headY - headR * 0.5);
    ctx.closePath();
    ctx.fill();
  } else {
    // Ice crown.
    ctx.fillStyle = '#bfe9ff';
    for (const [cx, ch] of [[-0.6, 1.7], [0, 2.2], [0.6, 1.7]]) {
      ctx.beginPath();
      ctx.moveTo(hx + cx * headR - 6, headY - headR * 0.7);
      ctx.lineTo(hx + cx * headR, headY - headR * ch);
      ctx.lineTo(hx + cx * headR + 6, headY - headR * 0.7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#5aa8e8';
    ctx.beginPath();
    ctx.arc(hx, headY - headR * 0.4, headR * 1.02, Math.PI, 0);
    ctx.fill();
  }

  // Arms.
  const armY = shoulderY + 6;
  const armLen = h * 0.3;
  if (f.pose === POSE.JAB) {
    // Front fist punched straight out (short range).
    limb(ctx, 0, armY, w * 0.1, armY + 14, w * 0.15, dark);
    limb(ctx, 0, armY, w * 0.85, armY + 2, w * 0.17, body);
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(w * 0.9, armY + 2, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.pose === POSE.SPECIAL) {
    // Both palms forward, charging the projectile.
    limb(ctx, 0, armY, w * 0.55, armY - 6, w * 0.16, body);
    limb(ctx, 0, armY + 10, w * 0.55, armY + 16, w * 0.16, dark);
    const glow = ctx.createRadialGradient(w * 0.7, armY + 4, 2, w * 0.7, armY + 4, 34);
    glow.addColorStop(0, def.id === 'ember' ? 'rgba(255,180,60,0.95)' : 'rgba(140,220,255,0.95)');
    glow.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(w * 0.7, armY + 4, 34, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.pose === POSE.BLOCK) {
    // Forearms crossed in front.
    limb(ctx, 0, armY, w * 0.42, armY + 6, w * 0.17, body);
    limb(ctx, 0, armY + 12, w * 0.42, armY + 16, w * 0.17, dark);
    ctx.strokeStyle = light;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.42, armY + 10, 30, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  } else if (f.pose === POSE.WIN) {
    // Victorious fist raised.
    limb(ctx, 0, armY, -w * 0.2, armY + 20, w * 0.15, dark);
    limb(ctx, 0, armY, w * 0.25, armY - armLen, w * 0.16, body);
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(w * 0.25, armY - armLen - 4, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.pose === POSE.HIT) {
    limb(ctx, 0, armY, -w * 0.4, armY - 14, w * 0.15, body);
    limb(ctx, 0, armY + 10, -w * 0.3, armY + 26, w * 0.15, dark);
  } else {
    // Guard: fists up.
    const guardBob = Math.sin(time * 3.2 + f.x) * 2;
    limb(ctx, 0, armY, w * 0.38, armY - 8 + guardBob, w * 0.16, body);
    limb(ctx, 0, armY + 12, w * 0.3, armY + 2 + guardBob, w * 0.16, dark);
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(w * 0.4, armY - 10 + guardBob, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawProjectile(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
  glow.addColorStop(0, 'rgba(255,255,255,0.95)');
  glow.addColorStop(0.35, p.color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-4, -4, 8, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, p.label, 0, -34, 15, '#ffffff');
  ctx.restore();
}

function drawHealthBar(ctx, f, x, y, w, alignLeft) {
  const pct = Math.max(0, f.hp / f.maxHp);
  ctx.save();
  ctx.fillStyle = 'rgba(8,4,18,0.8)';
  rr(ctx, x - 4, y - 4, w + 8, 30, 6);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  if (alignLeft) {
    grad.addColorStop(0, '#ffe27a');
    grad.addColorStop(1, '#ff5a1f');
  } else {
    grad.addColorStop(0, '#ff5a1f');
    grad.addColorStop(1, '#ffe27a');
  }
  const barW = w * pct;
  ctx.fillStyle = '#3a0d12';
  rr(ctx, x, y, w, 22, 4);
  ctx.fill();
  ctx.fillStyle = grad;
  if (alignLeft) {
    rr(ctx, x, y, barW, 22, 4);
  } else {
    rr(ctx, x + w - barW, y, barW, 22, 4);
  }
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, w, 6);
  ctx.restore();
}

function drawMeter(ctx, f, x, y, w, alignLeft) {
  const pct = Math.max(0, f.meter / f.maxMeter);
  const ready = f.meter >= 50;
  ctx.save();
  ctx.fillStyle = 'rgba(8,4,18,0.8)';
  rr(ctx, x - 4, y - 4, w + 8, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#12283e';
  rr(ctx, x, y, w, 10, 3);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, f.def.id === 'ember' ? '#ff7a1a' : '#2f9be8');
  grad.addColorStop(1, f.def.id === 'ember' ? '#ffd23f' : '#8fd8ff');
  ctx.fillStyle = grad;
  if (alignLeft) rr(ctx, x, y, w * pct, 10, 3);
  else rr(ctx, x + w - w * pct, y, w * pct, 10, 3);
  ctx.fill();
  text(ctx, ready ? 'SPECIAL READY' : 'METER', x + w / 2, y + 24, 12, ready ? '#ffe27a' : '#c9b8d8', 'center', 700);
  ctx.restore();
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  drawHealthBar(ctx, a, 40, 26, 480, true);
  drawHealthBar(ctx, b, 760, 26, 480, false);
  text(ctx, a.def.name, 44, 66, 22, a.def.light, 'left');
  text(ctx, b.def.name, 1236, 66, 22, b.def.light, 'right');
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(56 + i * 26, 88, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1224 - i * 26, 88, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(8,4,18,0.85)';
  ctx.beginPath();
  ctx.arc(640, 46, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 46, 34, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, String(Math.ceil(world.timer)), 640, 48, 30, '#ffffff');
  text(ctx, `ROUND ${world.round}`, 640, 96, 15, '#e8d8f0', 'center', 700);
  drawMeter(ctx, a, 40, 668, 220, true);
  drawMeter(ctx, b, 1020, 668, 220, false);
  text(ctx, 'P1: A/D gerak · W lompat · S blok · F pukul · G tendang · H spesial', 640, 700, 14, 'rgba(232,216,240,0.75)', 'center', 600);
}

function drawCallouts(ctx, world) {
  for (const c of world.callouts) {
    const alpha = Math.min(1, c.life * 2);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (c.big) text(ctx, c.text, c.x, c.y, 84, c.text === 'K.O.!' ? '#ff3b2f' : '#ffd23f');
    else text(ctx, c.text, c.x, c.y, 26, '#ffffff');
    ctx.restore();
  }
  for (const p of world.popups) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life * 2.2);
    text(ctx, p.text, p.x, p.y, 26, p.color);
    ctx.restore();
  }
}

function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(10,5,22,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'EMBER CLASH', 640, 150, 96, '#ffb347');
  text(ctx, 'API  vs  ES  —  Duel Dua Petarung', 640, 216, 30, '#e8d8f0');
  text(ctx, 'Game fighting 2 pemain di satu layar', 640, 252, 20, '#c9b8d8', 'center', 600);
  const pulse = 0.65 + Math.sin(time * 3) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, '1 — LAWAN CPU      2 — DUA PEMAIN', 640, 330, 30, '#ffffff');
  ctx.restore();
  text(ctx, 'P1  A/D gerak · W lompat · S blok · F pukul · G tendang · H spesial', 640, 410, 19, '#ffd9a0', 'center', 600);
  text(ctx, 'P2  ←/→ gerak · ↑ lompat · ↓ blok · K pukul · L tendang · ; spesial', 640, 442, 19, '#aee6ff', 'center', 600);
  text(ctx, '3 jurus tiap petarung · meter penuh = jurus spesial · best of 3 ronde', 640, 500, 18, '#c9b8d8', 'center', 600);
  text(ctx, 'Tekan 1 atau 2 untuk mulai — klik juga bisa', 640, 560, 18, '#ffffff', 'center', 600);
  // Show both fighters posing on the title screen, at the sides so they
  // never cover the control text in the middle.
  const [a, b] = world.fighters;
  const savedA = { ...a, pose: POSE.WIN, x: 170, facing: 1 };
  const savedB = { ...b, pose: POSE.WIN, x: 1110, facing: -1 };
  drawFighter(ctx, savedA, time);
  drawFighter(ctx, savedB, time);
}

function drawMatchEnd(ctx, world) {
  const winner = world.fighters[world.matchWinner];
  ctx.fillStyle = 'rgba(10,5,22,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, `${winner.def.name} WINS!`, 640, 250, 84, winner.def.light);
  text(ctx, `${winner.def.title} — juara duel ${world.fighters[0].roundsWon} : ${world.fighters[1].roundsWon}`, 640, 320, 24, '#ffffff');
  text(ctx, 'Tekan R untuk duel ulang', 640, 390, 22, '#e8d8f0', 'center', 600);
}

export function render(ctx, world, time) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawStage(ctx, time);
  // The title screen draws its own posed fighters; the match fighters
  // stay hidden until a mode is picked.
  if (world.phase !== PHASE.TITLE) {
    for (const f of world.fighters) drawFighter(ctx, f, time);
  }
  for (const p of world.projectiles) drawProjectile(ctx, p);
  for (const pt of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (world.phase !== PHASE.TITLE) drawHud(ctx, world);
  drawCallouts(ctx, world);
  if (world.phase === PHASE.INTRO) {
    text(ctx, world.introText, 640, 250, 64, '#ffffff');
  }
  if (world.phase === PHASE.TITLE) drawTitle(ctx, world, time);
  if (world.phase === PHASE.MATCH_END) drawMatchEnd(ctx, world);
  ctx.restore();
}
