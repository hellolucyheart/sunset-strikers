// Sunset Strikers — every sound is synthesized with WebAudio, so the game
// ships no audio files and never touches the network. Nothing here plays
// until the player first interacts with the page.
export function createSoundBank() {
  let ctx = null;
  let muted = false;
  let cheerGain = null;

  function ensure() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      // A looping crowd bed, kept very quiet until a goal swells it.
      const bed = ctx.createBufferSource();
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.25;
      bed.buffer = buf;
      bed.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 480;
      filter.Q.value = 0.6;
      cheerGain = ctx.createGain();
      cheerGain.gain.value = 0.015;
      bed.connect(filter).connect(cheerGain).connect(ctx.destination);
      bed.start();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type, volume, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + seconds);
    gain.gain.setValueAtTime(volume, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + seconds);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + seconds);
  }

  function thump() {
    const c = ensure();
    if (!c || muted) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, c.currentTime + 0.12);
    gain.gain.setValueAtTime(0.5, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.14);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + 0.15);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (cheerGain) cheerGain.gain.value = muted ? 0 : 0.015;
      return muted;
    },
    isMuted() {
      return muted;
    },
    kick() {
      thump();
    },
    pass() {
      tone(340, 0.07, 'triangle', 0.16, 520);
    },
    bounce() {
      thump();
    },
    post() {
      tone(1180, 0.18, 'square', 0.1, 900);
    },
    whistle(blasts) {
      const c = ensure();
      if (!c || muted) return;
      for (let i = 0; i < blasts; i++) {
        const start = c.currentTime + i * 0.28;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(2350, start);
        osc.frequency.setValueAtTime(2150, start + 0.09);
        osc.frequency.setValueAtTime(2350, start + 0.18);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
        gain.gain.setValueAtTime(0.12, start + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
        osc.connect(gain).connect(c.destination);
        osc.start(start);
        osc.stop(start + 0.25);
      }
    },
    goalCheer() {
      const c = ensure();
      if (!c || muted) return;
      if (cheerGain) {
        cheerGain.gain.cancelScheduledValues(c.currentTime);
        cheerGain.gain.setValueAtTime(0.22, c.currentTime);
        cheerGain.gain.exponentialRampToValueAtTime(0.02, c.currentTime + 3.2);
      }
      // A rising goal horn over the crowd.
      tone(196, 0.9, 'sawtooth', 0.14, 262);
      tone(147, 0.9, 'sawtooth', 0.1, 196);
    },
  };
}
