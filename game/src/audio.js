// Ember Clash — tiny WebAudio synth: no audio files, every sound is
// generated. Created lazily on the first user gesture.
export function makeAudio() {
  const audio = { ctx: null, muted: false };
  audio.ensure = function ensure() {
    if (!audio.ctx) {
      try {
        audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        audio.ctx = null;
      }
    }
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  };
  audio.tone = function tone(freq, dur, type, gain, slideTo) {
    if (audio.muted) return;
    const ctx = audio.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain || 0.12, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  };
  audio.hit = function hit() { audio.tone(160, 0.12, 'square', 0.16, 60); };
  audio.block = function block() { audio.tone(420, 0.08, 'triangle', 0.1, 300); };
  audio.whoosh = function whoosh() { audio.tone(700, 0.16, 'sawtooth', 0.07, 180); };
  audio.special = function special() { audio.tone(220, 0.3, 'sawtooth', 0.12, 880); };
  audio.ko = function ko() { audio.tone(90, 0.6, 'sawtooth', 0.2, 30); };
  audio.round = function round() { audio.tone(523, 0.15, 'square', 0.1); audio.tone(784, 0.25, 'square', 0.1); };
  return audio;
}
