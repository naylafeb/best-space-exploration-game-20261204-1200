// Eclipse Frontier — all sound is synthesized with Web Audio: no audio files, no network.
// The context is created on the first user gesture (browsers forbid sound before that).

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** Resume the context from a user gesture; safe to call on every click or key. */
  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(freq, dur, type, volume, when, slideTo) {
    if (!ensure() || muted) return;
    const t0 = context.currentTime + (when || 0);
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume || 0.2, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, volume, filterFreq) {
    if (!ensure() || muted) return;
    const t0 = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 800;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
    source.stop(t0 + dur);
  }

  return {
    unlock,
    get muted() { return muted; },
    setMuted(value) {
      muted = !!value;
      if (master) master.gain.value = muted ? 0 : 0.5;
      if (muted) this.stopHum();
    },
    click() { tone(660, 0.07, 'triangle', 0.12); },
    error() { tone(160, 0.18, 'square', 0.1, 0, 110); },
    scan() {
      tone(880, 0.12, 'sine', 0.16, 0, 1320);
      tone(1320, 0.16, 'sine', 0.12, 0.1, 1760);
    },
    collect() { tone(520, 0.09, 'triangle', 0.16, 0, 780); },
    discover() {
      tone(523, 0.18, 'sine', 0.18);
      tone(659, 0.18, 'sine', 0.18, 0.12);
      tone(784, 0.3, 'sine', 0.2, 0.24);
      tone(1047, 0.4, 'sine', 0.14, 0.36);
    },
    gate() {
      tone(220, 0.9, 'sine', 0.2, 0, 440);
      tone(330, 0.9, 'sine', 0.16, 0.08, 660);
      tone(440, 1.1, 'sine', 0.16, 0.16, 880);
      tone(880, 1.2, 'sine', 0.1, 0.3, 1320);
    },
    eclipse() {
      tone(196, 0.7, 'sine', 0.16, 0, 98);
      tone(147, 0.8, 'sine', 0.12, 0.15, 73);
    },
    storm() { noise(0.7, 0.2, 500); },
    travel() {
      tone(180, 0.5, 'sawtooth', 0.06, 0, 420);
      noise(0.5, 0.08, 1200);
    },
    land() {
      tone(320, 0.25, 'triangle', 0.16, 0, 160);
      noise(0.3, 0.1, 400);
    },
    startHum() {
      if (!ensure() || muted || hum) return;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 48;
      gain.gain.value = 0.035;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 220;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start();
      hum = { osc, gain };
    },
    stopHum() {
      if (!hum) return;
      try { hum.osc.stop(); } catch { /* already stopped */ }
      hum = null;
    },
    setHumPitch(speed01) {
      if (hum) hum.osc.frequency.setTargetAtTime(48 + speed01 * 60, context.currentTime, 0.1);
    },
  };
}
