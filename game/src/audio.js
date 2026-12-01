// Sound, all synthesised with WebAudio: no audio files, nothing to download. The context
// starts on the first user gesture (browsers demand it) and every call before that is a
// no-op. A soft pentatonic music loop plucks under the game; each game event has its own
// short voice. Mute toggles everything off and on again.

const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let noteIndex = 0;

  function ensure() {
    if (context !== null) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.12;
      musicGain.connect(master);
      startMusic();
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (context === null) return;
    const t = context.currentTime + (when ?? 0);
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dur, vol, when, lowpass) {
    if (context === null) return;
    const t = context.currentTime + (when ?? 0);
    const len = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, len, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = context.createBufferSource();
    src.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
  }

  function startMusic() {
    if (musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (context === null || context.state !== 'running') return;
      const note = NOTES[noteIndex % NOTES.length];
      noteIndex += 1;
      const t = context.currentTime;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'sine';
      osc.frequency.value = note / 2;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.5, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start(t);
      osc.stop(t + 1.7);
    }, 620);
  }

  return {
    /** Call from any user gesture: unlocks the context and starts the music. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (master !== null) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() {
      return muted;
    },
    collect(combo) {
      if (!ensure()) return;
      const base = 660 + Math.min(combo, 5) * 60;
      tone(base, 0.14, 'sine', 0.35);
      tone(base * 1.5, 0.18, 'sine', 0.22, 0.05);
    },
    ember() {
      if (!ensure()) return;
      tone(784, 0.16, 'triangle', 0.35);
      tone(1046, 0.2, 'triangle', 0.3, 0.07);
      tone(1318, 0.3, 'sine', 0.25, 0.14);
    },
    dash() {
      if (!ensure()) return;
      noise(0.18, 0.25, 0, 2400);
      tone(300, 0.16, 'sine', 0.18, 0, 620);
    },
    scatter() {
      if (!ensure()) return;
      noise(0.22, 0.3, 0, 1400);
      tone(520, 0.2, 'triangle', 0.28, 0, 180);
    },
    nearMiss() {
      if (!ensure()) return;
      tone(1180, 0.08, 'sine', 0.2);
    },
    hit() {
      if (!ensure()) return;
      tone(160, 0.35, 'sawtooth', 0.4, 0, 55);
      noise(0.25, 0.35, 0, 700);
    },
    waveClear() {
      if (!ensure()) return;
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.3, i * 0.09));
    },
    gameOver() {
      if (!ensure()) return;
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.3, i * 0.16));
    },
  };
}
