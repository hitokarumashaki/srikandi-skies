// Tiny WebAudio engine hum and pickup chimes; starts on first key or pointer press.
export function makeAudio() {
  let ctx = null, osc = null, gain = null;
  const start = () => {
    if (ctx) { ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      osc = ctx.createOscillator(); osc.type = "sawtooth";
      const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
      gain = ctx.createGain(); gain.gain.value = 0.035;
      osc.connect(filter).connect(gain).connect(ctx.destination); osc.start();
    } catch { /* silent where audio is unavailable */ }
  };
  addEventListener("keydown", start); addEventListener("pointerdown", start);
  return {
    engine(throttle, speed) { if (osc) osc.frequency.value = 55 + throttle * 95 + speed * 0.18; },
    chime() {
      if (!ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(880, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.16);
      g.gain.setValueAtTime(0.12, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
      o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.34);
    },
  };
}
