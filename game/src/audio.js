// Sound without a single sound file: every cue is synthesised with the Web Audio API when it plays
// (soft clicks for mining, a knock for placing, a chime for a dawn shard). The context is created on
// the first click or key press, as browsers require, and stays silent if the browser refuses it.
export function createAudio() {
  let context = null;
  let master = null;
  let noise = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return context;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      context = new Ctx();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
      noise = context.createBuffer(1, Math.floor(context.sampleRate * 0.3), context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      return context;
    } catch {
      context = null;
      return null;
    }
  }

  function tone(freq, duration, type, volume, delay = 0) {
    if (muted || !ensure()) return;
    const t = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function thump(duration, volume, cutoff) {
    if (muted || !ensure()) return;
    const t = context.currentTime;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(t);
    source.stop(t + duration);
  }

  function sweep(from, to, duration, type, volume, delay = 0) {
    if (muted || !ensure()) return;
    const t = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  return {
    unlock: ensure,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted: () => muted,
    digTick() {
      thump(0.05, 0.18, 800);
      tone(180 + Math.random() * 60, 0.05, 'square', 0.05);
    },
    digBreak() {
      thump(0.18, 0.3, 1200);
      tone(120, 0.12, 'triangle', 0.12);
    },
    place() {
      thump(0.07, 0.24, 500);
      tone(150, 0.07, 'square', 0.07);
    },
    jump() {
      tone(320, 0.09, 'square', 0.05);
      tone(480, 0.07, 'square', 0.03, 0.03);
    },
    land() {
      thump(0.06, 0.12, 300);
    },
    shard() {
      [660, 880, 1320].forEach((freq, i) => tone(freq, 0.24, 'triangle', 0.1, i * 0.07));
    },
    hurt() {
      tone(220, 0.2, 'sawtooth', 0.1);
      tone(110, 0.3, 'sawtooth', 0.08, 0.05);
    },
    win() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.5, 'triangle', 0.1, i * 0.13));
    },
    anchor() {
      tone(520, 0.16, 'triangle', 0.09);
      tone(780, 0.3, 'triangle', 0.08, 0.09);
      tone(1040, 0.34, 'sine', 0.05, 0.18);
    },
    /** Two soft pulses when the dawn countdown reaches a warning. */
    warn() {
      tone(760, 0.12, 'square', 0.05);
      tone(560, 0.18, 'square', 0.045, 0.16);
    },
    /** A falling then rising sweep: time being pulled backwards and the day starting again. */
    rewind() {
      sweep(1500, 80, 1.2, 'sawtooth', 0.055);
      sweep(90, 1200, 0.8, 'sine', 0.06, 1.1);
      thump(1.1, 0.14, 2400);
    },
    renew() {
      [392, 523, 659].forEach((freq, i) => tone(freq, 0.9, 'sine', 0.06, i * 0.1));
    },
    click() {
      tone(540, 0.05, 'square', 0.04);
    },
  };
}
