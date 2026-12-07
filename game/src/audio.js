// Sound, synthesized live with WebAudio: no audio files, nothing to download.
// A thump for a kick, a rising cheer for a goal, a whistle for kickoff and full
// time. Silent until the player first interacts, as browsers require.
export function createAudio() {
  let context = null;
  let unlocked = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(frequency, duration, type, gainValue, when = 0) {
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function noise(duration, gainValue, when = 0) {
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      unlocked = true;
    },
    get unlocked() {
      return unlocked;
    },
    kick() {
      tone(140, 0.09, 'sine', 0.35);
      noise(0.05, 0.12);
    },
    pass() {
      tone(220, 0.07, 'triangle', 0.18);
    },
    whistle(blasts = 1) {
      for (let i = 0; i < blasts; i += 1) {
        tone(2350, 0.28, 'square', 0.08, i * 0.35);
      }
    },
    cheer() {
      noise(1.4, 0.5);
      tone(660, 0.5, 'sine', 0.06, 0.05);
      tone(880, 0.5, 'sine', 0.05, 0.15);
    },
    groan() {
      noise(0.8, 0.22);
      tone(220, 0.6, 'sine', 0.05, 0.1);
    },
  };
}
