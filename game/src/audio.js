// Every sound is synthesised with WebAudio — no audio files, no network.
// Each effect is one short oscillator (or a pair) with an envelope.
export function createAudio() {
  let ctx = null;
  let muted = false;
  try {
    muted = window.localStorage.getItem('lumen-drift-muted') === '1';
  } catch (err) {
    muted = false;
  }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, endFreq, seconds, type, volume, delay) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function shoot() {
    tone(880, 320, 0.09, 'square', 0.045);
  }

  function kill(combo) {
    const base = 300 + Math.min(combo, 8) * 55;
    tone(base, base * 0.4, 0.16, 'sawtooth', 0.09);
    tone(base * 2, base, 0.1, 'triangle', 0.05);
  }

  function ember(combo) {
    const base = 620 + Math.min(combo, 8) * 45;
    tone(base, base * 1.5, 0.12, 'sine', 0.1);
  }

  function risky() {
    tone(980, 1560, 0.14, 'sine', 0.12);
    tone(1560, 1960, 0.12, 'sine', 0.08, 0.07);
  }

  function hit() {
    tone(140, 42, 0.32, 'sawtooth', 0.16);
    tone(70, 30, 0.3, 'sine', 0.18);
  }

  function dash() {
    tone(240, 720, 0.14, 'sine', 0.08);
  }

  function waveHorn() {
    tone(196, 196, 0.22, 'triangle', 0.12);
    tone(294, 294, 0.26, 'triangle', 0.12, 0.2);
  }

  function gameOver() {
    tone(392, 392, 0.3, 'triangle', 0.12);
    tone(311, 311, 0.3, 'triangle', 0.12, 0.28);
    tone(233, 175, 0.7, 'triangle', 0.12, 0.56);
  }

  function toggleMute() {
    muted = !muted;
    try {
      window.localStorage.setItem('lumen-drift-muted', muted ? '1' : '0');
    } catch (err) {
      // Storage may be unavailable on a hosted page; mute still applies.
    }
    return muted;
  }

  return {
    shoot, kill, ember, risky, hit, dash, waveHorn, gameOver,
    toggleMute,
    isMuted: () => muted,
    unlock: ensure,
  };
}
