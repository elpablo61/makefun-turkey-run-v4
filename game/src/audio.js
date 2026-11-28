// Tiny WebAudio synth: every sound is an oscillator, no audio files, no network.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, when = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur);
  }
  function jump() { tone(280, 0.14, 'triangle', 0.12); tone(430, 0.12, 'triangle', 0.08, 0.05); }
  function corn() { tone(660, 0.09, 'sine', 0.14); tone(880, 0.12, 'sine', 0.12, 0.07); }
  function gravy() { tone(520, 0.1, 'sine', 0.14); tone(660, 0.1, 'sine', 0.14, 0.08); tone(780, 0.16, 'sine', 0.14, 0.16); }
  function hit() { tone(140, 0.25, 'sawtooth', 0.18); tone(90, 0.3, 'square', 0.12, 0.05); }
  function spotted() { tone(980, 0.1, 'square', 0.1); tone(980, 0.1, 'square', 0.1, 0.14); }
  function hide() { tone(340, 0.16, 'sine', 0.1); }
  function win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.13)); }
  function caught() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'sawtooth', 0.12, i * 0.16)); }
  return { unlock: ensure, jump, corn, gravy, hit, spotted, hide, win, caught };
}
