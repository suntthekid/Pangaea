// เสียงทั้งหมดสังเคราะห์สดด้วย Web Audio ไม่มีไฟล์เสียง
const Sound = (() => {
  let ac, out, noiseBuf, timer, nextT = 0, step = 0, root = 45, tense = false, muted = false;
  const midi = n => 440 * 2 ** ((n - 69) / 12);
  // ทำนองแต่งใหม่สำหรับเกมนี้: ระยะห่างครึ่งเสียงจากโน้ตราก, null = หยุด
  const BASS = [0, null, 0, 7, null, 0, 5, null, -2, null, -2, 5, null, 3, null, 2];
  const LEAD = [12, null, null, 14, null, 19, null, null, 17, null, 14, null, null, null, 10, null, 12, null, 7, null, null, 10, null, 14, null, null, 15, null, 14, null, null, null];
  function init() {
    if (ac) { ac.resume().catch(() => {}); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { ac = null; }
  }
  function tone(f, dur, type, vol, slide = 1, t = ac.currentTime) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur);
  }
  function hiss(dur, vol, freq, t = ac.currentTime) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5, dur);
  }
  const FX = {
    shot: () => tone(880, .07, 'triangle', .13, .45),
    ruby: () => tone(300, .2, 'sawtooth', .13, .4),
    hit: () => tone(240, .05, 'square', .07, .7),
    boom: () => { hiss(.28, .35, 900); tone(130, .25, 'triangle', .3, .3); },
    big: () => { hiss(1, .6, 500); tone(80, .9, 'triangle', .5, .3); },
    jump: () => tone(260, .13, 'triangle', .15, 1.9),
    hurt: () => tone(330, .3, 'sawtooth', .2, .25),
    gem: () => [0, 4, 9].forEach((n, i) => tone(midi(76 + n), .16, 'triangle', .2, 1, ac.currentTime + i * .06)),
    warn: () => tone(110, .5, 'sawtooth', .17, 1.3),
    win: () => [0, 5, 9, 14, 17].forEach((n, i) => tone(midi(64 + n), .4, 'triangle', .25, 1, ac.currentTime + i * .13))
  };
  function tick() {
    if (!ac || ac.state !== 'running') return;
    if (nextT < ac.currentTime) nextT = ac.currentTime + .03;
    const len = tense ? .1 : .115;
    while (nextT < ac.currentTime + .16) {
      const b = BASS[step % 16], l = LEAD[step % 32], lift = step % 128 >= 96 ? 3 : 0;
      if (b !== null) tone(midi(root + b + lift), .16, 'sawtooth', .1, 1, nextT);
      if (l !== null && (tense || step % 128 >= 32)) tone(midi(root + 24 + l + lift), .2, 'square', .035, 1, nextT);
      if (step % 8 === 0) tone(120, .12, 'sine', .35, .35, nextT);
      if (step % 8 === 4) hiss(.1, .13, 3500, nextT);
      if (step % 2 === 0) hiss(.03, .05, 9000, nextT);
      step++; nextT += len;
    }
  }
  return {
    init,
    play(n) { if (ac && ac.state === 'running') FX[n](); },
    music(r, t) { if (r !== undefined) { root = r; step = 0; } tense = !!t; clearInterval(timer); timer = setInterval(tick, 40); },
    stop() { clearInterval(timer); },
    mute(m) { muted = m; if (ac) out.gain.value = m ? 0 : .5; }
  };
})();
