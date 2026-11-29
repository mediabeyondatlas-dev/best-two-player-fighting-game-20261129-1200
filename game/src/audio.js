// Synthesised sound effects with the Web Audio API. One job: every thud, clink,
// whoosh and bell, generated at run time — no audio files, no network.
// Everything is guarded: with no audio context (headless screenshots) it is silent.

function makeContext() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    return new Ctx();
  } catch {
    return null;
  }
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    ctx = makeContext();
    if (!ctx) return null;
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(c.currentTime + dur + 0.02);
    } catch {
      /* silent */
    }
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buffer = c.createBuffer(1, len, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buffer;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
    } catch {
      /* silent */
    }
  }

  return {
    unlock() {
      ensure();
    },
    punch() {
      noise(0.09, 0.9, 900);
      tone(140, 0.1, 'sine', 0.8, 55);
    },
    kick() {
      noise(0.12, 1.0, 600);
      tone(100, 0.14, 'sine', 0.9, 40);
    },
    block() {
      tone(1250, 0.06, 'square', 0.25, 900);
      noise(0.04, 0.3, 4000);
    },
    special() {
      noise(0.35, 0.5, 2400);
      tone(320, 0.3, 'sawtooth', 0.22, 980);
    },
    jump() {
      tone(280, 0.12, 'sine', 0.18, 520);
    },
    ko() {
      noise(0.5, 1.0, 400);
      tone(70, 0.5, 'sine', 1.0, 30);
      tone(880, 0.4, 'triangle', 0.3, 440);
    },
    round() {
      tone(1046, 0.5, 'triangle', 0.4);
      tone(1568, 0.4, 'triangle', 0.25);
    },
    select() {
      tone(660, 0.07, 'triangle', 0.35, 880);
    },
    setMuted(value) {
      muted = value;
    },
  };
}
