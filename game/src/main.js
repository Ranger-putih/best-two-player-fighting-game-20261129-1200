// Ember Clash — entry point: canvas setup, game loop, screens, mode select
// and rematch. Supports ?shot=start|duel|clash|end&seed=N for staged
// screenshots (see shots.js); without it the game opens on the title screen.
import { VIEW } from './config.js';
import { attachKeyboard, consumePresses, makeInput } from './input.js';
import { cpuInput } from './cpu.js';
import { makeAudio } from './audio.js';
import { render } from './render.js';
import { PHASE, makeWorld, startMatch, stepWorld } from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '20261129') || 20261129;

const world = makeWorld(seed);
const input = makeInput();
const audio = makeAudio();
// Debug hook for play-testing (read-only state, no network, no secrets).
window.__emberClash = { world };
let time = 0;
let last = performance.now();
let staged = false;

if (shotName) {
  stageShot(shotName, world);
  staged = true;
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function handleKey(code) {
  audio.ensure();
  if (world.phase === PHASE.TITLE) {
    if (code === 'Digit1') {
      startMatch(world, 'cpu');
      announce('Mode lawan CPU. Ronde 1.');
      audio.round();
    } else if (code === 'Digit2') {
      startMatch(world, '2p');
      announce('Mode dua pemain. Ronde 1.');
      audio.round();
    }
    return;
  }
  if (world.phase === PHASE.MATCH_END && code === 'KeyR') {
    startMatch(world, world.mode);
    announce('Duel ulang. Ronde 1.');
    audio.round();
  }
  if (code === 'KeyM') audio.muted = !audio.muted;
}

attachKeyboard(input, handleKey);

canvas.addEventListener('click', (event) => {
  audio.ensure();
  if (world.phase !== PHASE.TITLE) return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * VIEW.width;
  const y = (event.clientY - rect.top) / rect.height * VIEW.height;
  if (y > 300 && y < 360) {
    startMatch(world, x < 640 ? 'cpu' : '2p');
    announce(x < 640 ? 'Mode lawan CPU. Ronde 1.' : 'Mode dua pemain. Ronde 1.');
    audio.round();
  }
});

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  if (!staged) {
    const pressed = consumePresses(input);
    const p1 = pressed.p1;
    let p2 = pressed.p2;
    if (world.mode === 'cpu' && world.phase === PHASE.FIGHT) {
      p2 = cpuInput(world, world.fighters[1], world.fighters[0]);
    }
    const before = world.fighters.map((f) => f.hp);
    stepWorld(world, { p1, p2 }, dt);
    const after = world.fighters.map((f) => f.hp);
    if (after[0] < before[0] || after[1] < before[1]) audio.hit();
    if (world.phase === PHASE.ROUND_END && world.phaseTime < dt * 2) audio.ko();
    if (world.phase === PHASE.MATCH_END) announce(`${world.fighters[world.matchWinner].def.name} menang! Tekan R untuk duel ulang.`);
  }
  render(ctx, world, time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
