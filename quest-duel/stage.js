// เวทีเล่นเกม: จับเวลา นับคะแนน วาด canvas เสียง และหยุดเมื่อสลับแอป
const $ = (s, r = document) => r.querySelector(s);
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const Sound = {
  on: true, ctx: null,
  tone(f, d = .12, type = 'square', v = .05, to) {
    if (!this.on) return;
    try {
      this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume();
      const t = this.ctx.currentTime, o = this.ctx.createOscillator(), a = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(this.ctx.destination); o.start(t); o.stop(t + d);
    } catch { }
  },
  play(n) { ({ tick: () => this.tone(520, .05), step: () => this.tone(180, .06, 'triangle', .1), shot: () => this.tone(420, .14, 'sawtooth', .05, 90), good: () => { this.tone(660, .09); setTimeout(() => this.tone(990, .13), 80); }, bad: () => this.tone(170, .22, 'sawtooth', .05, 90), win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, .18), i * 110)) })[n]?.(); },
  note(i) { this.tone([262, 294, 330, 392, 440, 523, 587, 659, 784, 880][i % 10], .24, 'triangle', .13); },
};

// เกมที่ทำแต้มได้ไม่จำกัด: ถึงเป้าได้ราว 810 เกินเป้ายังไต่ต่อได้เรื่อย ๆ จึงไม่เสมอกันที่ 1000 ง่าย
const soft = r => r <= .7 ? r : .7 + .3 * (1 - Math.exp(-(r - .7) * 1.6));

const Stage = {
  cur: null,
  // o: {eng, p, seed, me, col, zone, mud, more, end(score|null)}
  play(o) {
    const def = E[o.eng], p = o.p, root = $('#stage'), pz = $('#pz'), cvs = $('#cv'), c = cvs.getContext('2d'), rnd = rng(o.seed);
    pz.innerHTML = ''; pz.hidden = true; cvs.hidden = true; $('#toast2').textContent = '';
    const T = (p.t || def.time?.(p) || def.t || 60) * (o.more && !def.time ? 1.25 : 1);
    let mode = null, pts = 0, a = 0, b = 1, partR = 0, ok = 0, tot = 1, fixed = null, over = false, paused = false, prev = 0, view = null, q = [], pops = [], raf = 0, sayT = 0;
    const g = {
      T, left: T, used: 0, rnd, me: o.me, col: o.col, sky: o.zone[1], ground: o.zone[2], goal: 10, el: pz,
      any: x => x[Math.floor(rnd() * x.length)], mix: x => { x = [...x]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; },
      sfx: n => Sound.play(n), note: n => Sound.note(n),
      add(n, x, y) { mode = 'pts'; pts = Math.max(0, pts + n); if (x != null) g.pop((n > 0 ? '+' : '') + n, x, y, n <= 0); else if (n > 0) g.sfx('tick'); },
      of(x, y) { mode = 'of'; a = x; b = y; }, part(r) { if (mode !== 'win') { mode = 'part'; partR = r; } }, right(x, n, done) { mode = 'right'; ok = x; tot = n; if (done) { fixed = 1000 * x / n * (.7 + .3 * Math.min(1, g.left / T * 2)); g.after(350, g.end); } },
      fix(v) { fixed = v; }, win(pen = 0) { if (mode === 'win') return; mode = 'win'; fixed = Math.max(500, Math.min(1000, 600 + 400 * Math.min(1, g.left / T * 1.6)) - pen); g.sfx('good'); g.after(650, g.end); },
      pop(s, x, y, bad) { pops.push({ s, x: Math.max(40, Math.min(360, x)), y, bad, t: .8 }); g.sfx(bad ? 'bad' : 'good'); },
      say(s) { $('#toast2').textContent = s; sayT = 1.8; }, after(ms, f) { q.push({ t: g.used + ms / 1000, f }); },
      cv(v) { view = v; cvs.hidden = false; }, end() { if (!over) finish(g.score()); },
      score() { const s = fixed ?? (mode === 'pts' ? 1000 * (g.open ? soft(pts / g.goal) : pts / g.goal) : mode === 'of' ? (b > 0 ? 1000 * a / b : 0) : mode === 'right' ? 700 * ok / tot : mode === 'part' ? 450 * partR : 0); return Math.round(Math.max(0, Math.min(1000, s))); },
    };
    const pos = e => { const r = cvs.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    const live = f => e => { if (!over && !paused && view) { e.preventDefault(); f(e); } };
    cvs.onpointerdown = live(e => { try { cvs.setPointerCapture(e.pointerId); } catch { } view.down?.(...pos(e), e); });
    cvs.onpointermove = live(e => view.move?.(...pos(e), e)); cvs.onpointerup = live(e => view.up?.(...pos(e), e)); cvs.onpointercancel = cvs.onpointerup;
    const key = on => e => { if (over || paused || !view?.key) return; if (/^Arrow| /.test(e.key)) e.preventDefault(); view.key(e.key, on, e.repeat); };
    const kd = key(true), ku = key(false), vis = () => { if (document.hidden) pause(true); };
    const pause = v => { if (over) return; paused = v; $('#paused').hidden = !v; prev = 0; };
    addEventListener('keydown', kd); addEventListener('keyup', ku); document.addEventListener('visibilitychange', vis); $('#resume').onclick = () => pause(false);
    const size = () => { const r = cvs.getBoundingClientRect(), d = Math.min(2.5, devicePixelRatio || 1), w = Math.round(r.width * d); if (w && cvs.width !== w) { cvs.width = w; cvs.height = Math.round(w * H / W); } };
    const clean = () => { over = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', vis); $('#mud').toggleAttribute('hidden', true); $('#paused').hidden = true; Stage.cur = null; };
    const finish = s => { clean(); o.end(s); };
    const bar = $('#tbar'), num = $('#tnum'), sc = $('#sc');
    const tick = now => {
      if (over) return; raf = requestAnimationFrame(tick);
      if (paused) return; let dt = prev ? Math.min(.25, (now - prev) / 1000) : 0; prev = now;
      if (mode !== 'win' && !(mode === 'right' && fixed != null)) g.left = Math.max(0, g.left - dt); g.used += dt;
      while (dt > 0 && view?.step && !over) { const h = Math.min(dt, .02); view.step(h); dt -= h; } if (over) return;
      for (const x of q.filter(x => x.t <= g.used)) { q.splice(q.indexOf(x), 1); x.f(); if (over) return; }
      if (sayT > 0 && (sayT -= .017) <= 0) $('#toast2').textContent = '';
      if (view) { size(); c.setTransform(cvs.width / W, 0, 0, cvs.width / W, 0, 0); view.draw(c); pops = pops.filter(x => (x.t -= .017) > 0); pops.forEach(x => { c.globalAlpha = Math.min(1, x.t * 3); c.font = '600 28px Mitr'; c.textAlign = 'center'; c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = '#fff'; const y = x.y - (1 - x.t) * 40; c.strokeText(x.s, x.x, y); c.fillStyle = x.bad ? RED : GREEN; c.fillText(x.s, x.x, y); c.globalAlpha = 1; }); }
      bar.style.transform = `scaleX(${g.left / T})`; const s = Math.ceil(g.left); if (num.textContent !== String(s)) num.textContent = s; bar.classList.toggle('low', g.left < 6); const v = g.score(); if (+sc.textContent !== v) sc.textContent = v;
      if (g.left <= 0) g.end();
    };
    $('#mud').toggleAttribute('hidden', !o.mud); Stage.cur = { quit() { clean(); o.end(null); }, g };
    def.run(g, p); if (!view) pz.hidden = false; else size(); raf = requestAnimationFrame(tick); root.focus?.();
  },
};
