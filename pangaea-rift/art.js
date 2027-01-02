// ภาพทั้งหมดวาดด้วยโค้ดบน canvas พิกัดโลก 480x270
const VW = 480, VH = 270, LINE = '#1e1028';
const GEMS = {
  quartz: { name: 'ควอตซ์', c: '#d9fbff', rate: .15, dmg: 1 },
  amber: { name: 'อำพัน ยิงรัว', c: '#ffc13b', rate: .08, dmg: 1 },
  jade: { name: 'หยก ยิงสามทาง', c: '#7dffb0', rate: .19, dmg: 1 },
  ruby: { name: 'ทับทิม ยิงทะลุ', c: '#ff5c86', rate: .3, dmg: 3 }
};
const Art = (() => {
  let c;
  const T = Math.PI * 2;
  const rnd = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  function shape(fill, path, line = LINE, w = 1.4) { c.beginPath(); path(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); } }
  const poly = (fill, pts, line, w) => shape(fill, () => { pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }, line, w);
  const oval = (fill, x, y, rx, ry = rx, line, w) => shape(fill, () => c.ellipse(x, y, rx, ry, 0, 0, T), line, w);
  const limb = (col, w, pts) => { for (const [s, lw] of [[LINE, w + 2.4], [col, w]]) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = s; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.stroke(); } };
  function at(x, y, f, sx = 1, rot = 0) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, Math.abs(sx)); f(); c.restore(); }

  function ridge(col, cam, k, base, amp, seed) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, VH);
    for (let x = 0; x <= VW + 8; x += 8) { const w = x + cam * k + seed; c.lineTo(x, base - Math.abs(Math.sin(w * .009)) * amp - Math.sin(w * .031) * amp * .22 - Math.sin(w * .083) * 3); }
    c.lineTo(VW, VH); c.fill();
  }
  function plant(kind, col, x, y, s, t, seed) {
    at(x, y, () => {
      const sway = Math.sin(t + seed) * .03; c.rotate(sway); c.fillStyle = c.strokeStyle = col; c.lineCap = 'round';
      if (kind === 'fern') {
        c.fillRect(-2.5, -70, 5, 75);
        for (let i = 0; i < 8; i++) { const a = -Math.PI * (i + .5) / 8, ex = Math.cos(a) * 36, ey = -72 + Math.sin(a) * 20 + 10; c.beginPath(); c.moveTo(0, -72); c.quadraticCurveTo(ex * .6, -92 + Math.sin(a) * 12, ex, ey); c.quadraticCurveTo(ex * .5, -76, 0, -66); c.fill(); }
      } else if (kind === 'spire') {
        c.beginPath(); c.moveTo(-16, 4); c.lineTo(-7, -52); c.lineTo(-2, -44); c.lineTo(4, -86); c.lineTo(9, -40); c.lineTo(18, 4); c.fill();
      } else {
        c.lineWidth = 6; for (const [a, l] of [[-.5, 50], [0, 74], [.45, 58]]) { c.beginPath(); c.moveTo(0, 4); c.quadraticCurveTo(a * 20, -l * .5, a * 70, -l); c.moveTo(a * 32, -l * .55); c.lineTo(a * 32 + 14, -l * .85); c.stroke(); }
      }
    }, s);
  }
  function backdrop(L, cam, t) {
    const g = c.createLinearGradient(0, 0, 0, 225); g.addColorStop(0, L.sky[0]); g.addColorStop(1, L.sky[1]);
    c.fillStyle = g; c.fillRect(0, 0, VW, VH);
    c.fillStyle = L.sun; c.globalAlpha = .25; c.beginPath(); c.arc(335 - cam * .02, 92, 58, 0, T); c.fill(); c.globalAlpha = .9; c.beginPath(); c.arc(335 - cam * .02, 92, 42, 0, T); c.fill(); c.globalAlpha = 1;
    c.fillStyle = L.sky[1]; c.globalAlpha = .45;
    for (let i = 0; i < 5; i++) { const x = ((i * 137 - cam * .05 - t * 2) % 620 + 620) % 620 - 90, y = 36 + rnd(i) * 70; c.beginPath(); c.ellipse(x, y, 50, 5, 0, 0, T); c.ellipse(x + 22, y - 5, 26, 5, 0, 0, T); c.fill(); }
    c.globalAlpha = 1;
    ridge(L.far, cam, .12, 190, 62, 40); ridge(L.mid, cam, .25, 212, 38, 300);
    for (const [k, gap, col, base, s] of [[.38, 74, L.mid, 222, .95], [.6, 104, L.near, 240, 1.4]]) {
      const off = cam * k, i0 = Math.floor((off - 80) / gap);
      for (let i = i0; i * gap < off + VW + 80; i++) plant(L.plant, col, i * gap + rnd(i + gap) * 50 - off, base, s * (.75 + rnd(i * 3 + gap) * .5), t, i);
    }
  }
  function pit(L, cam, t) {
    c.fillStyle = L.pit; c.beginPath(); c.moveTo(0, VH);
    for (let x = 0; x <= VW; x += 6) c.lineTo(x, 250 + Math.sin((x + cam) * .06 + t * 2) * 2.5);
    c.lineTo(VW, VH); c.fill();
  }
  function ground(L, cam, t) {
    for (const [x0, x1, y] of L.ground) {
      if (x1 < cam - 10 || x0 > cam + VW + 10) continue;
      const a = x0 - cam, w = x1 - x0;
      c.fillStyle = L.soil; c.fillRect(a, y, w, VH - y);
      c.save(); c.beginPath(); c.rect(a, y, w, VH - y); c.clip(); c.fillStyle = L.soil2;
      for (let i = Math.floor(Math.max(x0, cam) / 46); i * 46 < Math.min(x1, cam + VW); i++) {
        const px = i * 46 + rnd(i) * 26 - cam, py = y + 16 + rnd(i + 9) * 30;
        if (i % 4 === 0) { c.strokeStyle = L.soil2; c.lineWidth = 2; c.beginPath(); for (let q = 0; q < 14; q += .5) c.lineTo(px + Math.cos(q) * q * .7, py + Math.sin(q) * q * .7); c.stroke(); }
        else { c.beginPath(); c.ellipse(px, py, 9 + rnd(i + 3) * 8, 4, .1, 0, T); c.fill(); }
      }
      c.restore();
      c.fillStyle = L.top; c.beginPath(); c.moveTo(a - 2, y); c.lineTo(a + w + 2, y);
      for (let x = w; x >= 0; x -= 10) c.lineTo(a + x, y + 5 + rnd(Math.floor((x0 + x) / 10)) * 6);
      c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.4; c.beginPath(); c.moveTo(a - 2, y); c.lineTo(a + w + 2, y); c.stroke();
      for (let i = Math.ceil(x0 / 37); i * 37 < x1 - 8; i++) {
        const px = i * 37 - cam; if (px < -20 || px > VW + 20 || rnd(i) < .45 || i * 37 < x0 + 8) continue;
        c.strokeStyle = L.top; c.lineWidth = 1.8; for (const d of [-5, 0, 5]) { c.beginPath(); c.moveTo(px, y); c.quadraticCurveTo(px + d * .3, y - 6, px + d + Math.sin(t * 2 + i), y - 8 - rnd(i + d)); c.stroke(); }
      }
    }
  }
  function platform(L, p, cam) {
    const x = p.x - cam + (p.shake ? Math.sin(p.shake * 60) * 1.5 : 0), y = p.y; if (x > VW + 10 || x + p.w < -10) return;
    poly(p.o.fall ? '#9a6a52' : L.soil2, [[x, y], [x + p.w, y], [x + p.w - 7, y + 11], [x + p.w * .6, y + 9], [x + p.w * .35, y + 14], [x + 6, y + 9]]);
    shape(p.o.fall ? '#e0a06c' : L.top, () => c.roundRect(x - 1, y - 1, p.w + 2, 5, 2.5));
    if (p.o.fall) { c.beginPath(); c.moveTo(x + p.w * .4, y + 1); c.lineTo(x + p.w * .5, y + 7); c.lineTo(x + p.w * .45, y + 11); c.strokeStyle = LINE; c.stroke(); }
  }
  // นักสำรวจ: หมวกกลมสีเขียว เสื้อคลุมเหลือง กระบอกแผนที่บนหลัง ปืนผลึก
  function hero(h, cam, gem) {
    const x = h.x - cam, run = h.ground && Math.abs(h.vx) > 5, ph = h.anim, ang = Math.atan2(h.ay, h.ax * h.face);
    at(x, h.y, () => {
      c.scale(h.face, 1);
      if (h.crouch) { c.translate(-2, 8); c.scale(1, .68); c.translate(0, -8); }
      const bob = run ? Math.abs(Math.sin(ph)) * 1.5 : Math.sin(h.t * 3) * .5;
      for (const o of [0, Math.PI]) {
        const s = run ? Math.sin(ph + o) : 0, l = run ? Math.max(0, Math.cos(ph + o)) : 0;
        if (h.ground) limb(o ? '#7a4b3a' : '#9a6048', 4, [[o ? -2 : 2, -12], [(o ? -3 : 3) + s * 4, -6 - l * 2], [(o ? -3 : 3) + s * 8, -1.5 - l * 4], [(o ? -1 : 6) + s * 8, -1.5 - l * 4]]);
        else limb(o ? '#7a4b3a' : '#9a6048', 4, [[0, -12], [o ? -5 : 5, -8], [o ? -9 : 2, -3]]);
      }
      c.translate(0, -bob);
      at(-7, -20, () => { shape('#f4e6c8', () => c.roundRect(-2.5, -9, 5, 17, 2)); c.fillStyle = '#c24a3e'; c.fillRect(-2, -3, 4, 3); }, 1, -.35);
      const fl = run ? Math.sin(ph * 2) * 1.5 - 2 : h.ground ? 0 : -3;
      poly('#ffd23f', [[-4, -25], [4, -25], [8, -11], [2, -9], [-3, -10], [-10 + fl, -9]]);
      c.fillStyle = '#f09a36'; c.beginPath(); c.moveTo(-7, -14); c.lineTo(7, -15); c.lineTo(7.6, -12.5); c.lineTo(-8.4, -11.5); c.fill();
      oval('#e8b48c', 1.5, -28, 5, 5);
      c.fillStyle = LINE; c.fillRect(4, -29, 1.6, 2.6);
      shape('#1f8f82', () => { c.arc(0, -30, 7, Math.PI, 0); c.lineTo(9.5, -29); c.lineTo(-7.5, -29); c.closePath(); });
      oval('#fff3b0', 6, -33, 2, 2);
      at(1, -19, () => {
        c.rotate(ang);
        poly('#5b6d8f', [[1, -3], [13, -2.5], [13, 1.5], [6, 2], [4, 6], [1, 5]]);
        poly(GEMS[gem].c, [[13, -3.5], [18, -.5], [13, 2.5]]);
        limb('#e8b48c', 3, [[0, 1], [5, 2]]);
        if (h.flash > 0) { c.fillStyle = '#fff'; c.beginPath(); c.arc(20, -.5, 4, 0, T); c.fill(); }
      });
    });
  }
  const eye = (x, y, r = 2.4) => { oval('#fff', x, y, r, r, LINE, 1); c.fillStyle = LINE; c.beginPath(); c.arc(x - r * .35, y, r * .5, 0, T); c.fill(); };
  function spiral(r, col, col2) { oval(col, 0, 0, r); c.strokeStyle = col2; c.lineWidth = r * .16; c.beginPath(); for (let a = 0; a < 15; a += .3) { const q = r * .88 * (1 - a / 16); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); }
  function triloBody(w, h, t, col, col2) {
    for (let i = 0; i < 6; i++) { const lx = -w * .38 + i * w * .15; limb('#3b2a66', Math.max(2, w * .035), [[lx, -h * .25], [lx + Math.sin(t * 14 + i * 1.7) * w * .06, 0]]); }
    shape(col, () => { c.moveTo(-w / 2, -h * .15); c.quadraticCurveTo(-w * .46, -h * .85, -w * .15, -h); c.quadraticCurveTo(w * .35, -h * .95, w / 2, -h * .12); c.closePath(); });
    c.strokeStyle = col2; c.lineWidth = Math.max(1.3, w * .03); for (let i = 0; i < 5; i++) { const lx = -w * .1 + i * w * .11; c.beginPath(); c.moveTo(lx, -h * (.93 - i * .09)); c.quadraticCurveTo(lx + w * .05, -h * .5, lx, -h * .17); c.stroke(); }
    poly(col2, [[-w * .5, -h * .15], [-w * .6, -h * .5], [-w * .36, -h * .3]]);
    eye(-w * .3, -h * .6, Math.max(2.3, w * .05));
  }
  const draw = {
    crawl: e => triloBody(25, 14, e.t, '#7566e0', '#c9bfff'),
    fly: e => { c.translate(0, -9); const f = Math.sin(e.t * 9) * 3; for (const i of [-3, 1, 5]) limb('#ff9fc0', 2, [[-6, i], [-13, i + f * .5], [-17, i - f]]); c.rotate(Math.sin(e.t * 3) * .15); spiral(10, '#f7ead0', '#d6457e'); eye(-8, 1); },
    hop: e => {
      const a = e.ground ? 0 : 1;
      limb('#237d5b', 3.5, a ? [[4, -7], [11, -3], [14, 3]] : [[4, -6], [11, -9], [7, -1], [12, -1]]);
      shape('#4cc38a', () => { c.moveTo(-15, -9); c.quadraticCurveTo(-9, -20, 3, -14); c.quadraticCurveTo(12, -9, 9, -3); c.lineTo(-8, -3); c.closePath(); });
      poly('#e9ffd0', [[-15, -9], [-8, -3], [-3, -5]]); limb('#237d5b', 3, [[-5, -5], [-7, 0]]); eye(-7, -14, 2.8);
      c.fillStyle = '#237d5b'; for (const [x, y] of [[0, -11], [4, -8]]) { c.beginPath(); c.arc(x, y, 1.4, 0, T); c.fill(); }
    },
    spit: e => {
      shape('#9c6b45', () => c.roundRect(-9, -18, 18, 18, 4)); c.strokeStyle = '#6b4430'; c.lineWidth = 1.2; for (const y of [-13, -8, -4]) { c.beginPath(); c.moveTo(-8, y); c.lineTo(0, y + 3); c.lineTo(8, y); c.stroke(); }
      for (let i = 0; i < 6; i++) { const a = Math.PI + (i + .5) * Math.PI / 6; limb('#2fae78', 3, [[0, -18], [Math.cos(a) * 12, -20 + Math.sin(a) * 9], [Math.cos(a) * 19, -14 + Math.sin(a) * 6]]); }
      const o = e.cd < .4 ? 1.35 : 1; oval('#ff6f61', 0, -23, 7 * o, 6 * o); oval(LINE, -1, -23, 3.4 * o, 2.8 * o);
    },
    urchin: e => { c.translate(0, -11); const p = e.cd < .5 ? 1.3 : 1; for (let i = 0; i < 12; i++) { const a = i * T / 12 + e.t * .3; poly('#8e1f52', [[Math.cos(a - .2) * 7, Math.sin(a - .2) * 7], [Math.cos(a) * 14 * p, Math.sin(a) * 14 * p], [Math.cos(a + .2) * 7, Math.sin(a + .2) * 7]], LINE, 1); } oval('#e23a78', 0, 0, 8.5); eye(-3, -1); eye(3, -1); },
    egg: e => { c.rotate(Math.sin(e.t * 5) * .05); oval('#fff3dc', 0, -10, 8, 10); c.fillStyle = e.gem === 'heart' ? '#ff6f61' : GEMS[e.gem].c; for (const [x, y, r] of [[-3, -12, 2.4], [3, -7, 2], [2, -15, 1.6]]) { c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); } },
    trilo: e => { c.scale(e.dir < 0 ? 1 : -1, 1); if (e.mode === 'tell') c.translate(Math.sin(e.t * 70) * 2, 0); triloBody(92, 44, e.mode === 'rest' ? 0 : e.t, e.rage ? '#b23a7c' : '#5646bd', '#ffc9a3'); for (const x of [-10, 6, 22]) poly('#ffc9a3', [[x, -41 + x * .1], [x + 5, -54 + x * .2], [x + 11, -39 + x * .2]]); },
    cycad: e => {
      poly('#7d5140', [[-26, 0], [-19, -66], [19, -66], [30, 0]]); c.strokeStyle = '#4d2e30'; c.lineWidth = 2; for (let y = -58; y < -4; y += 11) { c.beginPath(); c.moveTo(-20, y); c.lineTo(-7, y + 7); c.lineTo(6, y); c.lineTo(20, y + 7); c.stroke(); }
      for (let i = 0; i < 9; i++) { const a = Math.PI + (i + .5) * Math.PI / 9, s = Math.sin(e.t * 2 + i) * 3; limb(i % 2 ? '#2c9a78' : '#46c79a', 6, [[0, -70], [Math.cos(a) * 34, -78 + Math.sin(a) * 30 + s], [Math.cos(a) * 56, -58 + Math.sin(a) * 26 + s]]); }
      const o = e.cd < .5 ? 1.2 : 1; for (let i = 0; i < 8; i++) { const a = i * T / 8 + e.t * .4; oval(e.rage ? '#ffb13b' : '#ffd9c0', Math.cos(a) * 17, -78 + Math.sin(a) * 17, 8); }
      oval('#d6304f', 0, -78, 15 * o); oval(LINE, -2, -76, 8 * o, 6 * o); eye(-8, -87, 4); eye(6, -87, 4);
    },
    ammon: e => {
      c.translate(0, -36); c.scale(e.dir < 0 ? 1 : -1, 1);
      for (let i = 0; i < 6; i++) { const y = -4 + i * 6, f = Math.sin(e.t * 4 + i) * 7; limb(i % 2 ? '#ff8f7d' : '#ffb39f', 6, [[-44, y], [-58, y + f * .5], [-70, y + f], [-80, y - f * .6]]); }
      oval('#ff8f7d', -38, 9, 17, 19); eye(-44, 0, 6);
      c.save(); c.rotate(Math.sin(e.t) * .1); spiral(36, e.rage ? '#ffbf5e' : '#fff0d2', '#a8336b'); for (let i = 0; i < 9; i++) { const a = -2.4 + i * .42; poly('#a8336b', [[Math.cos(a - .1) * 35, Math.sin(a - .1) * 35], [Math.cos(a) * 44, Math.sin(a) * 44], [Math.cos(a + .1) * 35, Math.sin(a + .1) * 35]]); } c.restore();
    }
  };
  function foe(e, cam) {
    at(e.x - cam, e.y, () => { if (!['trilo', 'ammon', 'cycad'].includes(e.k)) c.scale(e.dir < 0 ? 1 : -1, 1); if (e.hurt > 0) c.filter = 'brightness(1.8)'; draw[e.k](e); c.filter = 'none'; });
  }
  function shot(b, cam) {
    const x = b.x - cam;
    if (b.foe) { oval('#fff', x, b.y, b.r, b.r, '#e0246a', 2.2); return; }
    at(x, b.y, () => { const l = b.g === 'ruby' ? 11 : 6, w = b.g === 'ruby' ? 4 : 2.6; poly(GEMS[b.g].c, [[l, 0], [0, w], [-l, 0], [0, -w]], LINE, 1); }, 1, Math.atan2(b.vy, b.vx));
  }
  const heart = (x, y, s) => at(x, y, () => shape('#ff6f61', () => { c.moveTo(0, 6); c.bezierCurveTo(-11, -2, -6, -9, 0, -4); c.bezierCurveTo(6, -9, 11, -2, 0, 6); }), s);
  function drop(d, cam, t) {
    const y = d.y - 9 + Math.sin(t * 5) * 1.5, x = d.x - cam;
    c.fillStyle = '#ffffff66'; c.beginPath(); c.arc(x, y, 12, 0, T); c.fill();
    if (d.g === 'heart') heart(x, y, 1.1); else { poly(GEMS[d.g].c, [[x - 7, y - 3], [x - 3, y - 7], [x + 3, y - 7], [x + 7, y - 3], [x, y + 8]]); c.beginPath(); c.moveTo(x - 7, y - 3); c.lineTo(x + 7, y - 3); c.stroke(); }
  }
  function root(r, cam) {
    const x = r.x - cam;
    if (r.t < .7) { c.fillStyle = '#ffd23f'; c.globalAlpha = .5 + Math.sin(r.t * 40) * .4; c.fillRect(x - 11, r.y - 4, 22, 4); c.globalAlpha = 1; }
    else { const h = Math.min(1, (r.t - .7) * 9, (1.4 - r.t) * 6) * 52; poly('#46c79a', [[x - 9, r.y], [x - 3, r.y - h * .6], [x + 1, r.y - h], [x + 4, r.y - h * .55], [x + 9, r.y]]); }
  }
  return { use(ctx) { c = ctx; }, backdrop, pit, ground, platform, hero, foe, shot, drop, root };
})();
