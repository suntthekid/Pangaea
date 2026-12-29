// เครื่องยนต์มินิเกม: ทุกเกมรับ (g, p) โดย g มาจาก stage.js
// เกมแต้ม: g.add(n) เทียบกับ g.goal   เกมวัดต่อชิ้น: g.of(ได้, เต็ม)
// ปริศนา: g.win(หักแต้ม) ตอนแก้สำเร็จ, g.part(0..1) ความคืบหน้าเผื่อหมดเวลา   ตอบคำถาม: g.right(ถูก, ทั้งหมด)
const W = 400, H = 560, TAU = Math.PI * 2;
const pic = (c, n, x, y, s, rot = 0, flip) => {
  const i = im(n); if (!i.complete) return;
  c.save(); c.translate(x, y); c.rotate(rot); if (flip) c.scale(-1, 1); c.drawImage(i, -s / 2, -s / 2, s, s); c.restore();
};
const box = (c, x, y, w, h, f, r = 8, line = 3) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } };
const dot = (c, x, y, r, f, line = 0) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } };
const txt = (c, s, x, y, z = 20, f = INK, al = 'center') => { c.font = `600 ${z}px Mitr, sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(s, x, y); };
const land = (c, g, y = 430) => { c.fillStyle = g.sky; c.fillRect(0, 0, W, H); c.fillStyle = '#ffffff88'; [[60, 70], [250, 45], [340, 110]].forEach(a => { dot(c, a[0], a[1], 20, '#ffffff88'); dot(c, a[0] + 22, a[1] + 4, 15, '#ffffff88'); dot(c, a[0] - 20, a[1] + 6, 13, '#ffffff88'); }); c.fillStyle = g.ground; c.fillRect(0, y, W, H - y); c.fillStyle = INK; c.fillRect(0, y - 1.5, W, 3); };
const near = (a, b, x, y, r) => (a - x) ** 2 + (b - y) ** 2 < r * r;
const E = {};
// สุ่มโจทย์โดยหยิบข้อที่ไม่เคยเจอหรือเจอนานที่สุดก่อน จำไว้ในเครื่องของผู้เล่น
const SEEN = (() => { try { return JSON.parse(localStorage.getItem('quest-duel-seen')) || {}; } catch { return {}; } })();
const fresh = (g, list, n, id) => {
  const out = g.mix(list).sort((a, b) => (SEEN[id(a)] || 0) - (SEEN[id(b)] || 0)).slice(0, n), now = Date.now();
  out.forEach(q => { SEEN[id(q)] = now; }); try { localStorage.setItem('quest-duel-seen', JSON.stringify(SEEN)); } catch { } return g.mix(out);
};

E.shoot = { t: 30, how: 'แตะที่เป้าเพื่อยิง ชั้นบนได้ 3 กลาง 2 ล่าง 1 ยิงพลาดเปลืองกระสุน แตะแถบล่างเพื่อบรรจุกระสุน', run(g, p) {
  const s = p.small ? 50 : 60, rows = [120, 240, 360], T = [];
  let ammo = 6, load = 0, shot = null;
  const pick = () => g.rnd() < .24 ? g.any(p.bad) : g.any(p.good);
  rows.forEach((y, r) => { for (let k = 0; k < 4; k++) T.push({ r, y, x: k * 120 + 20, n: pick(), dn: 0 }); });
  const reload = () => { if (!load && ammo < 6) { load = .75; g.sfx('tick'); } };
  g.goal = p.goal; g.open = 1;
  g.cv({
    step(dt) {
      if (load && (load -= dt) <= 0) { load = 0; ammo = 6; }
      for (const t of T) { t.x += (t.r % 2 ? -1 : 1) * p.v * (1.25 - t.r * .15) * dt; if (t.x > 440) { t.x -= 480; t.dn = 0; t.n = pick(); } if (t.x < -40) { t.x += 480; t.dn = 0; t.n = pick(); } if (t.dn > 0 && (t.dn -= dt) <= 0) t.n = pick(); }
      if (shot && (shot.a -= dt) < 0) shot = null;
    },
    draw(c) {
      land(c, g, 470);
      rows.forEach(y => box(c, -10, y + s / 2 - 2, 420, 16, g.ground, 0));
      for (const t of T) if (t.dn <= 0) pic(c, t.n, t.x, t.y + Math.sin(t.x / 14) * 2, s);
      if (shot) { dot(c, shot.x, shot.y, 26 * (1 - shot.a * 3), '#ffffffaa'); dot(c, shot.x, shot.y, 5, INK); }
      box(c, 20, 490, 360, 52, load ? '#ddd' : '#fff', 14);
      if (load) txt(c, 'กำลังบรรจุ', 200, 517, 20); else { for (let i = 0; i < 6; i++) box(c, 40 + i * 24, 502, 13, 28, i < ammo ? YELLOW : '#eee', 6, 2); txt(c, 'บรรจุกระสุน', 285, 517, 18); }
    },
    down(x, y) {
      if (y > 480) return reload();
      if (load) return;
      if (!ammo) return reload();
      ammo--; shot = { x, y, a: .3 }; g.sfx('shot');
      const t = T.find(t => t.dn <= 0 && near(t.x, t.y, x, y, s / 2 + 5));
      if (t) { t.dn = 1.1; const bad = p.bad.includes(t.n), v = bad ? -3 : 3 - t.r; g.add(v, x, y); }
      if (!ammo) setTimeout(reload, 150);
    }, key(k) { if (k === ' ' || k === 'r') reload(); },
  });
} };

E.sling = { t: 40, how: 'แตะค้างแล้วลากถอยหลัง เส้นประคือทางลูก ปล่อยเพื่อยิง', run(g, p) {
  const o = { x: 78, y: 400 }, G = 820, K = 8.6, T = [];
  let from = null, at = null, b = null, wait = 0, time = 0;
  g.goal = p.goal; g.open = 1;
  const spot = () => { for (let i = 0; i < 40; i++) { const q = { x: 185 + g.rnd() * 180, y: 90 + g.rnd() * 260, n: g.any(p.good), ph: g.rnd() * 6 }; if (T.every(t => !near(t.x, t.y, q.x, q.y, 62))) return q; } return { x: 300, y: 200, n: p.good[0], ph: 0 }; };
  const hoopAt = () => ({ x: 235 + g.rnd() * 110, y: 190 + g.rnd() * 130 });
  let hoop = p.hoop && hoopAt();
  if (!p.hoop) for (let i = 0; i < p.n; i++) T.push(spot());
  const vel = () => { let dx = from.x - at.x, dy = from.y - at.y; const l = Math.hypot(dx, dy) || 1, m = Math.min(l, 105); return { vx: dx / l * m * K, vy: dy / l * m * K, m, dx: dx / l * m, dy: dy / l * m }; };
  const ty = t => t.y + (p.mv ? Math.sin(time * 1.9 + t.ph) * p.mv : 0);
  g.cv({
    step(dt) {
      time += dt; wait -= dt;
      if (!b) return;
      for (let k = 0; k < 3 && b; k++) {
        const h = dt / 3, py = b.y; b.vy += G * h; b.vx += (p.wind || 0) * h; b.x += b.vx * h; b.y += b.vy * h; b.a += h * 9;
        if (hoop) {
          if (py < hoop.y && b.y >= hoop.y && Math.abs(b.x - hoop.x) < 27) { g.add(1, hoop.x, hoop.y - 30); hoop = hoopAt(); b = null; }
          else if (Math.abs(b.x - hoop.x - 40) < 8 && b.y > hoop.y - 78 && b.y < hoop.y + 4 && b.vx > 0) { b.vx *= -.45; b.x = hoop.x + 31; }
        } else { const i = T.findIndex(t => near(t.x, ty(t), b.x, b.y, 31)); if (i >= 0) { g.add(1, b.x, b.y); T.splice(i, 1); T.push(spot()); b = null; } }
      }
      if (b && (b.y > H + 20 || b.x > W + 60 || b.x < -60)) { b = null; }
    },
    draw(c) {
      land(c, g, 450);
      if (p.tree) { c.fillStyle = '#7b4a27'; c.fillRect(262, 250, 34, 202); [[280, 200, 105], [215, 240, 55], [345, 250, 62], [280, 110, 70]].forEach(a => dot(c, ...a, '#3f9a45')); }
      if (p.wind) { txt(c, 'ลม', 40, 40, 18); const s = Math.sign(p.wind); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(90 - s * 24, 40); c.lineTo(90 + s * 24, 40); c.lineTo(90 + s * 12, 30); c.moveTo(90 + s * 24, 40); c.lineTo(90 + s * 12, 50); c.stroke(); }
      for (const t of T) pic(c, t.n, t.x, ty(t), 48, Math.sin(time * 2 + t.ph) * .1);
      if (hoop) { if (p.ball === 'paper') { box(c, hoop.x - 30, hoop.y, 60, 60, '#8b8ba0', 6); box(c, hoop.x - 35, hoop.y - 5, 70, 10, '#fff', 5); } else { box(c, hoop.x + 34, hoop.y - 74, 9, 80, '#fff', 2); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); for (let i = -2; i < 3; i++) { c.moveTo(hoop.x + i * 13, hoop.y); c.lineTo(hoop.x + i * 8, hoop.y + 36); } c.stroke(); box(c, hoop.x - 31, hoop.y - 4, 66, 8, RED, 4, 2); } }
      const v = from && at ? vel() : null, hx = o.x - (v ? v.dx * .5 : 0), hy = o.y - (v ? v.dy * .5 : 0);
      if (v && v.m > 12) for (let i = 1; i < 9; i++) { const t = i * .05; dot(c, o.x + v.vx * t + .5 * (p.wind || 0) * t * t, o.y + v.vy * t + .5 * G * t * t, 5 - i * .35, INK); }
      if (!p.hoop) { c.strokeStyle = '#7b4a27'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(o.x, 470); c.lineTo(o.x, 428); c.lineTo(o.x - 22, 396); c.moveTo(o.x, 428); c.lineTo(o.x + 22, 396); c.stroke(); c.strokeStyle = RED; c.lineWidth = 5; c.beginPath(); c.moveTo(o.x - 22, 396); c.lineTo(hx, hy); c.lineTo(o.x + 22, 396); c.stroke(); }
      const q = p.hoop ? p.ball : 'rock';
      if (b) pic(c, q, b.x, b.y, p.hoop ? 38 : 24, b.a); else if (wait <= 0) pic(c, q, hx, hy, p.hoop ? 42 : 26);
    },
    down(x, y) { if (!b && wait <= 0) { from = { x, y }; at = { x, y }; } }, move(x, y) { if (from) at = { x, y }; },
    up() { if (!from) return; const v = vel(); from = at = null; if (v.m < 12) return; b = { x: o.x, y: o.y, vx: v.vx, vy: v.vy, a: 0 }; wait = .25; g.sfx('shot'); },
  });
} };

E.aim = { t: 45, how: 'ลากเพื่อเล็ง ศูนย์เล็งจะแกว่งตามลมหายใจ ปล่อยนิ้วเพื่อยิง ใช้เมาส์ให้เลื่อนแล้วคลิก', run(g, p) {
  let aim = { x: 200, y: 330 }, t = g.rnd() * 9, n = 0, touch = false, hits = [];
  g.goal = p.shots * 9.4;
  const cx = () => 200 + (p.mv ? Math.sin(t * 1.15) * p.mv : 0), cy = 215;
  const cur = () => ({ x: aim.x + Math.sin(t * 1.7) * p.sway + Math.sin(t * 4.1) * p.sway * .3, y: aim.y + Math.cos(t * 2.3) * p.sway * .8 });
  g.cv({
    step(dt) { t += dt; },
    draw(c) {
      land(c, g, 450); c.fillStyle = INK; c.fillRect(cx() - 5, cy, 10, 240);
      ['#fff', '#33304a', BLUE, RED, YELLOW].forEach((f, i) => dot(c, cx(), cy, p.r * (1 - i * .2), f, 2));
      hits.forEach(h => dot(c, cx() + h.x, cy + h.y, 5, '#fff', 3));
      const q = cur(); c.strokeStyle = INK; c.lineWidth = 7; const cross = () => { c.beginPath(); c.arc(q.x, q.y, 22, 0, TAU); c.moveTo(q.x - 34, q.y); c.lineTo(q.x - 9, q.y); c.moveTo(q.x + 9, q.y); c.lineTo(q.x + 34, q.y); c.moveTo(q.x, q.y - 34); c.lineTo(q.x, q.y - 9); c.moveTo(q.x, q.y + 9); c.lineTo(q.x, q.y + 34); c.stroke(); };
      cross(); c.strokeStyle = '#7dff9b'; c.lineWidth = 3; cross();
      for (let i = 0; i < p.shots; i++) dot(c, 200 + (i - (p.shots - 1) / 2) * 26, 520, 8, i < n ? '#ffffff55' : YELLOW, 2);
    },
    down(x, y, e) { touch = e.pointerType === 'touch'; aim = { x, y: touch ? y - 90 : y }; },
    move(x, y) { aim = { x, y: touch ? y - 90 : y }; },
    up() {
      if (n >= p.shots) return; const q = cur(), d = Math.hypot(q.x - cx(), q.y - cy), v = Math.max(0, 10 - Math.floor(d / (p.r / 10)));
      n++; hits.push({ x: q.x - cx(), y: q.y - cy }); g.sfx('shot'); g.add(v, q.x, q.y - 20); if (n >= p.shots) setTimeout(g.end, 600);
    },
  });
} };

E.penalty = { t: 60, how: 'แตะจุดในประตูที่จะยิง หนีผู้รักษาประตู ใกล้เสาได้ 3 กลางประตูได้ 2', run(g, p) {
  let kx = 200, t = g.rnd() * 6, b = null, n = 0, wait = 0, say = '';
  g.goal = p.n * 2.75;
  g.cv({
    step(dt) {
      wait -= dt;
      if (!b) { t += dt; const tx = 200 + Math.sin(t * p.k / 95) * 75 + Math.sin(t * 3.7) * 22; kx += (tx - kx) * Math.min(1, dt * 9); return; }
      b.t += dt / .46; kx += Math.sign(b.tx - kx) * Math.min(Math.abs(b.tx - kx), p.k * dt);
      if (b.t >= 1 && !b.done) {
        b.done = 1; wait = .7; n++; const save = Math.abs(b.tx - kx) < 40 && b.ty > 125;
        if (save) { say = 'เซฟ!'; g.sfx('bad'); } else { say = 'เข้า!'; g.add(b.tx < 100 || b.tx > 300 || b.ty < 125 ? 3 : 2, b.tx, b.ty); }
      }
      if (b.done && wait <= 0) { b = null; say = ''; if (n >= p.n) g.end(); }
    },
    draw(c) {
      land(c, g, 250); c.fillStyle = '#2f9e4a'; c.fillRect(0, 252, W, H); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(20, 252, 360, 130);
      c.lineWidth = 1.5; c.beginPath(); for (let x = 50; x <= 350; x += 20) { c.moveTo(x, 90); c.lineTo(x, 250); } for (let y = 90; y < 250; y += 20) { c.moveTo(50, y); c.lineTo(350, y); } c.stroke();
      c.lineWidth = 12; c.strokeStyle = INK; c.strokeRect(50, 90, 300, 168); c.lineWidth = 7; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(50, 258); c.lineTo(50, 90); c.lineTo(350, 90); c.lineTo(350, 258); c.stroke();
      const k = heroImg({ look: 3, hat: 'none' }, '#ff8a1f'), lean = b ? Math.max(-1, Math.min(1, (b.tx - kx) / 60)) : 0;
      if (k.complete) { c.save(); c.translate(kx, 258); c.rotate(lean * .7); c.drawImage(k, -36, -128, 72, 128); c.restore(); }
      const q = b ? { x: 200 + (b.tx - 200) * Math.min(1, b.t), y: 470 + (b.ty - 470) * Math.min(1, b.t), s: 56 - 26 * Math.min(1, b.t) } : { x: 200, y: 470, s: 56 };
      if (n < p.n || b) pic(c, 'football', q.x, q.y, q.s, b ? b.t * 8 : 0);
      if (say) { c.lineWidth = 8; c.strokeStyle = '#fff'; c.font = '600 48px Mitr'; c.textAlign = 'center'; c.strokeText(say, 200, 330); txt(c, say, 200, 330, 48); }
      txt(c, `ลูกที่ ${Math.min(n + 1, p.n)} จาก ${p.n}`, 200, 530, 18, '#fff');
    },
    down(x, y) { if (b || n >= p.n || y > 275 || x < 30 || x > 370) return; b = { tx: Math.max(66, Math.min(334, x)), ty: Math.max(106, Math.min(236, y)), t: 0 }; g.sfx('shot'); },
  });
} };

E.catch = { t: 30, how: 'ลากซ้ายขวาเพื่อรับของดี หลบของที่ไม่ควรรับ', run(g, p) {
  let x = 200, to = 200, next = 0, F = [], got = 0, all = 0, keys = 0;
  g.cv({
    step(dt) {
      to = Math.max(40, Math.min(360, to + keys * 460 * dt)); x += (to - x) * Math.min(1, dt * 18);
      if ((next -= dt) <= 0) { next = p.rate * (.75 + g.rnd() * .5); const bad = g.rnd() < .27; F.push({ x: 35 + g.rnd() * 330, y: -30, v: p.v * (.85 + g.rnd() * .4), bad, n: g.any(bad ? p.bad : p.good), a: g.rnd() * 6 }); }
      F = F.filter(f => {
        f.y += f.v * dt; f.a += dt * 2;
        if (f.y > 440 && f.y < 480 && Math.abs(f.x - x) < 48) { if (f.bad) got -= 2; else { got++; all++; } g.pop(f.bad ? '-2' : '+1', x, 420, f.bad); g.of(got, all * .97); return false; }
        if (f.y > H + 20) { if (!f.bad) { all++; g.of(got, all * .97); } return false; } return true;
      });
    },
    draw(c) { land(c, g, 500); F.forEach(f => pic(c, f.n, f.x, f.y, 46, Math.sin(f.a) * .35)); if (p.glove) { const k = heroImg({ look: 0, hat: 'cap' }, '#ff8a1f'); if (k.complete) c.drawImage(k, x - 38, 420, 76, 134); c.strokeStyle = INK; box(c, x - 56, 445, 34, 26, '#fff', 10); box(c, x + 22, 445, 34, 26, '#fff', 10); } else pic(c, 'basket', x, 470, 96); },
    down(a) { to = a; }, move(a, b, e) { if (e.pointerType === 'mouse' || e.buttons) to = a; },
    key(k, on) { if (k === 'ArrowLeft') keys = on ? -1 : 0; if (k === 'ArrowRight') keys = on ? 1 : 0; },
  });
} };

E.run = { t: 35, how: 'แตะเพื่อกระโดด แตะซ้ำกลางอากาศกระโดดได้อีกครั้ง หลบสิ่งกีดขวางและเก็บเหรียญ', run(g, p) {
  const base = 440; let y = base, vy = 0, j = 0, next = .8, O = [], hurt = 0, got = 0, all = 0, d = 0;
  g.cv({
    step(dt) {
      const v = p.v * (1 + .5 * (1 - g.left / g.T)); d += v * dt; hurt -= dt; vy += 1750 * dt; y += vy * dt; if (y >= base) { y = base; vy = 0; j = 0; }
      if ((next -= dt) <= 0) { next = (.76 + g.rnd() * .62) * 260 / Math.sqrt(p.v * 260); O.push({ x: 440, y: base - 18, n: g.any(p.obs) }); if (g.rnd() < .65) O.push({ x: 440 + (g.rnd() < .5 ? 0 : 95), y: base - 120 - g.rnd() * 50, coin: 1, n: 'coin' }); }
      O = O.filter(o => {
        o.x -= v * dt; if (o.hit) return o.x > -40;
        if (o.coin) { if (near(o.x, o.y, 90, y - 42, 46)) { got++; all++; g.of(got, all); g.pop('+1', 90, y - 90); return false; } if (o.x < 20) { all += .5; g.of(got, all); return false; } return true; }
        if (hurt <= 0 && Math.abs(o.x - 90) < 31 && y > base - 34) { o.hit = 1; hurt = .8; all += 2; g.of(got, all); g.pop('โอ๊ย', 90, y - 100, 1); return true; }
        if (!o.ok && o.x < 55) { o.ok = 1; got += 2; all += 2; g.of(got, all); } return o.x > -40;
      });
    },
    draw(c) {
      land(c, g, base); for (let i = 0; i < 4; i++) pic(c, 'tree', ((i * 140 - d * .3) % 560 + 560) % 560 - 60, 385, 110);
      c.fillStyle = '#00000022'; for (let i = 0; i < 6; i++) c.fillRect(((i * 90 - d) % 540 + 540) % 540 - 70, 480, 46, 8);
      O.forEach(o => pic(c, o.n, o.x, o.y, o.coin ? 32 : 46));
      if (hurt > 0 && Math.floor(hurt * 12) % 2) return; const k = heroImg(g.me, g.col);
      if (p.ride) pic(c, 'bike', 92, y - 20, 74, 0); if (k.complete) { c.save(); c.translate(90, y - (p.ride ? 22 : 0)); c.rotate(y < base ? .12 : Math.sin(d / 16) * .08); c.drawImage(k, -26, -92, 52, 92); c.restore(); }
    },
    down() { if (j < 2) { vy = j ? -560 : -690; j++; g.sfx('tick'); } }, key(k, on, rep) { if (on && !rep && (k === ' ' || k === 'ArrowUp')) this.down(); },
  });
} };

E.stop = { t: 45, how: 'แตะให้เข็มหยุดในช่องเขียว ยิ่งใกล้กลางช่องยิ่งได้แต้มมาก', run(g, p) {
  let t = g.rnd() * 5, z = .5, n = 0, hold = 0, last = 0, v = p.v;
  g.goal = p.n * 9.3; const newZ = () => { z = .18 + g.rnd() * .64; }; newZ();
  const pos = () => .5 - .5 * Math.cos(t * v * 2.4);
  g.cv({
    step(dt) { if (hold > 0) { if ((hold -= dt) <= 0) { if (n >= p.n) return g.end(); newZ(); v *= 1.05; } } else t += dt; },
    draw(c) {
      land(c, g, 300); pic(c, p.icon, 200, 180 + (hold > 0 ? 0 : Math.sin(t * 9) * 5), 200, hold > 0 && last > 5 ? 0 : Math.sin(t * 7) * .06);
      box(c, 30, 370, 340, 56, '#fff', 14); const w = p.w * 332; box(c, 34 + z * 332 - w / 2, 372, w, 52, '#54c878', 4, 0); box(c, 34 + z * 332 - w * .15, 372, w * .3, 52, GREEN, 3, 0);
      box(c, 30, 370, 340, 56, '#0000', 14); const x = 34 + pos() * 332; box(c, x - 4, 356, 8, 84, RED, 4, 2.5);
      txt(c, `ครั้งที่ ${Math.min(n + (hold > 0 ? 0 : 1), p.n)} จาก ${p.n}`, 200, 490, 20, '#fff');
    },
    down() { if (hold > 0 || n >= p.n) return; const e = Math.abs(pos() - z) / (p.w / 2); last = e <= .3 ? 10 : e <= 1 ? Math.round(10 - (e - .3) * 5.7) : e < 1.7 ? 2 : 0; n++; hold = .55; g.add(last, 200, 330); },
    key(k, on, rep) { if (on && !rep && k === ' ') this.down(); },
  });
} };

E.dash = { t: 25, how: 'กดปุ่มซ้าย ขวา สลับกันให้เร็วที่สุด กดซ้ำข้างจะสะดุด ใช้ลูกศรบนคีย์บอร์ดได้', run(g, p) {
  let n = 0, last = '', stun = 0, x = 0, done = 0, flash = {};
  const go = s => {
    if (stun > 0 || done) return; flash[s] = .1; if (s === last) { stun = .4; g.pop('สะดุด', 120, 230, 1); return; }
    last = s; n++; g.sfx('step'); g.part(Math.min(1, n / p.d));
    if (n >= p.d) { done = 1; g.fix(Math.min(1000, 1000 * p.par / g.used)); setTimeout(g.end, 500); }
  };
  g.cv({
    step(dt) { stun -= dt; x += (n - x) * Math.min(1, dt * 8); for (const k in flash) flash[k] -= dt; },
    draw(c) {
      land(c, g, 210); c.fillStyle = '#d9593c'; c.fillRect(0, 212, W, 170); c.strokeStyle = '#fff'; c.lineWidth = 4; [226, 368].forEach(y => { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); });
      for (let i = 0; i <= p.d; i += 10) { const q = 110 + (i - x) * 26; if (q > -20 && q < 420) { c.fillStyle = '#fff'; c.fillRect(q, 226, i === p.d ? 14 : 3, 142); if (i === p.d) for (let k = 0; k < 10; k++) { c.fillStyle = INK; c.fillRect(q + (k % 2) * 7, 226 + k * 14, 7, 14); } } }
      const k = heroImg(g.me, g.col); if (k.complete) { c.save(); c.translate(110, 345); c.rotate(stun > 0 ? .8 : Math.sin(x * 3) * .12 + .08); c.drawImage(k, -38, -134, 76, 134); c.restore(); }
      box(c, 30, 30, 340, 20, '#fff', 10); box(c, 30, 30, Math.max(20, 340 * x / p.d), 20, g.col, 10); 
      [['L', 'ซ้าย', 20], ['R', 'ขวา', 205]].forEach(b => { const on = flash[b[0]] > 0; box(c, b[2], 402 + (on ? 6 : 0), 175, 135, b[0] === last ? '#ffffff88' : YELLOW, 22, 4); txt(c, b[1], b[2] + 87, 470 + (on ? 6 : 0), 34); });
    },
    down(a, y) { if (y > 380) go(a < 200 ? 'L' : 'R'); }, key(k, on, rep) { if (on && !rep) { if (k === 'ArrowLeft') go('L'); if (k === 'ArrowRight') go('R'); } },
  });
} };

E.cross = { t: 45, how: 'แตะเหนือตัวละครเพื่อเดินหน้า แตะด้านข้างหรือด้านล่างเพื่อหลบ ใช้ลูกศรได้ ข้ามให้ครบรอบ', run(g, p) {
  const S = 50; let x = 4, y = 10, best = 10, rounds = 0, hx = 4, hy = 10, stun = 0; g.goal = p.n * 9;
  const lanes = []; for (let r = 1; r <= 9; r++) if (r !== 5) { const dir = r % 2 ? 1 : -1, v = p.v * (.75 + g.rnd() * .7), gap = 165 + g.rnd() * 70, n = 3; for (let k = 0; k < n; k++) lanes.push({ r, dir, v, x: k * gap + g.rnd() * 30, n: g.any(p.icons), span: gap * n }); }
  const mv = (dx, dy) => {
    if (stun > 0) return; x = Math.max(0, Math.min(7, x + dx)); y = Math.max(0, Math.min(10, y + dy)); g.sfx('step');
    if (y < best) { best = y; g.add(y === 0 ? 0 : 1); if (y === 0) { rounds++; g.pop('ข้ามแล้ว', 200, 80); if (rounds >= p.n) { g.fix(Math.min(1000, 760 + 240 * Math.min(1, g.left / g.T * 2))); return g.end(); } y = best = 10; x = 4; hx = x; hy = y; } }
  };
  g.cv({
    step(dt) {
      stun -= dt; hx += (x - hx) * Math.min(1, dt * 20); hy += (y - hy) * Math.min(1, dt * 20);
      for (const l of lanes) { l.x += l.dir * l.v * dt; const m = l.span; l.x = ((l.x + 60) % m + m) % m - 60; if (stun <= 0 && l.r === y && Math.abs(l.x - (x * S + 25)) < 36) { g.pop('โดนชน', x * S + 25, y * S + 10, 1); y = 10; stun = .5; } }
    },
    draw(c) {
      c.fillStyle = '#6a7088'; c.fillRect(0, 0, W, H); [0, 5, 10].forEach(r => { c.fillStyle = r ? '#e9ddc5' : '#54c878'; c.fillRect(0, r * S + 3, W, S); }); c.fillStyle = '#ffffff77'; [1, 2, 3, 6, 7, 8].forEach(r => { for (let q = 10; q < W; q += 60) c.fillRect(q, (r + 1) * S + 1, 32, 4); });
      txt(c, `รอบ ${Math.min(rounds + 1, p.n)} จาก ${p.n}`, 200, 28, 18); lanes.forEach(l => pic(c, l.n, l.x, l.r * S + 28, 52, 0, l.dir < 0));
      if (stun > 0 && Math.floor(stun * 12) % 2) return; const k = heroImg(g.me, g.col); if (k.complete) c.drawImage(k, hx * S + 10, hy * S - 2, 31, 55);
    },
    down(a, b) { const dx = a - (x * S + 25), dy = b - (y * S + 25); Math.abs(dx) > Math.abs(dy) ? mv(Math.sign(dx), 0) : mv(0, Math.sign(dy)); },
    key(k, on) { if (!on) return; const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]; if (m) mv(...m); },
  });
} };

E.whack = { t: 30, how: 'แตะตัวที่ต้องจัดการให้ทันก่อนมันหลบ อย่าแตะตัวที่ไม่เกี่ยว', run(g, p) {
  let next = .3, P = [], got = 0, all = 0, bang = [];
  g.cv({
    step(dt) {
      if ((next -= dt) <= 0) { next = p.rate * (.8 + g.rnd() * .4) * (.75 + .25 * g.left / g.T); const free = [...Array(12).keys()].filter(i => !P.some(q => q.i === i)); if (free.length) { const bad = g.rnd() < .25; P.push({ i: g.any(free), t: 0, bad, n: g.any(bad ? p.bad : p.good) }); } }
      P = P.filter(q => { q.t += dt; if (q.t > p.life) { if (!q.bad) { all++; g.of(got, all * .97); } return false; } return true; }); bang = bang.filter(b => (b.t -= dt) > 0);
    },
    draw(c) {
      c.fillStyle = g.sky; c.fillRect(0, 0, W, H); c.fillStyle = g.ground; c.fillRect(0, 60, W, H); c.fillStyle = INK; c.fillRect(0, 58, W, 3);
      for (let i = 0; i < 12; i++) { const x = 70 + i % 3 * 130, y = 145 + Math.floor(i / 3) * 122; c.beginPath(); c.ellipse(x, y + 26, 54, 17, 0, 0, TAU); c.fillStyle = '#1b1433aa'; c.fill(); const q = P.find(q => q.i === i); if (q) { const k = Math.min(1, q.t / .1, (p.life - q.t) / .1); pic(c, q.n, x, y + 14 - 22 * k, 74 * (.4 + .6 * k)); } }
      bang.forEach(b => pic(c, 'hammer', b.x + 24, b.y - 24, 56, -b.t * 5));
    },
    down(x, y) { bang.push({ x, y, t: .15 }); const q = P.find(q => near(70 + q.i % 3 * 130, 140 + Math.floor(q.i / 3) * 122, x, y, 56)); if (!q) return g.sfx('tick'); P.splice(P.indexOf(q), 1); if (q.bad) got -= 2; else { got++; all++; } g.pop(q.bad ? '-2' : '+1', x, y - 30, q.bad); g.of(got, all * .97); },
  });
} };

E.pong = { t: 45, how: 'ลากไม้ไปรับลูก ตีด้วยขอบไม้ลูกจะเฉียง โต้ได้ +1 ชนะลูกได้ +4', run(g, p) {
  let x = 200, ax = 200, wait = .6, b, keys = 0; g.goal = p.goal; g.open = 1; const serve = up => { b = { x: 200, y: up ? 380 : 180, vx: (g.rnd() - .5) * 180, vy: (up ? -1 : 1) * p.v }; }; serve(0);
  g.cv({
    step(dt) {
      x = Math.max(45, Math.min(355, x + keys * 420 * dt)); if ((wait -= dt) > 0) return; const d = b.x - ax; ax += Math.sign(d) * Math.min(Math.abs(d), p.ai * dt * (b.vy < 0 ? 1 : .4));
      b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < 32 && b.vx < 0 || b.x > 368 && b.vx > 0) b.vx *= -1;
      if (b.vy > 0 && b.y > 470 && b.y < 500 && Math.abs(b.x - x) < 54) { const o = (b.x - x) / 54; b.vy = -Math.min(b.vy * 1.045, p.v * 1.9); b.vx = o * 330; g.add(1, b.x, 440); }
      if (b.vy < 0 && b.y < 88 && b.y > 55 && Math.abs(b.x - ax) < 46) { b.vy = -b.vy; b.vx = (g.rnd() - .5) * 340; g.sfx('tick'); }
      if (b.y < 20) { g.add(4, b.x, 60); serve(0); wait = .6; } if (b.y > 560) { g.add(-1, b.x, 480); serve(0); wait = .8; }
    },
    draw(c) { c.fillStyle = g.ground; c.fillRect(0, 0, W, H); box(c, 16, 16, 368, 528, '#1f7d6b', 6, 4); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(26, 26, 348, 508); c.beginPath(); c.moveTo(200, 26); c.lineTo(200, 534); c.stroke(); box(c, 10, 274, 380, 12, '#fff', 4); box(c, ax - 38, 62, 76, 16, '#ff8a1f', 8); box(c, x - 46, 486, 92, 18, g.col, 9); pic(c, p.ball, b.x, b.y, 34, p.ball === 'shuttle' ? (b.vy < 0 ? Math.PI : 0) : b.y / 30); },
    down(a) { x = a; }, move(a, y, e) { if (e.pointerType === 'mouse' || e.buttons) x = Math.max(45, Math.min(355, a)); }, key(k, on) { if (k === 'ArrowLeft') keys = on ? -1 : 0; if (k === 'ArrowRight') keys = on ? 1 : 0; },
  });
} };

E.rhythm = { t: 45, how: 'แตะช่องให้ตรงตอนไอคอนตกถึงเส้น ใช้ปุ่มซ้าย ลง ขวา บนคีย์บอร์ดได้', time: p => p.n * 30 / p.b + 5, run(g, p) {
  const beat = 60 / p.b, fall = 1.5, hitY = 440, N = []; let t = 0, got = 0, fl = [0, 0, 0], tm = 1.8; const X = [80, 200, 320];
  for (let i = 0; i < p.n; i++) { N.push({ t: tm, l: Math.floor(g.rnd() * 3), s: 0 }); tm += beat * (g.rnd() < .33 ? .5 : 1) * (g.rnd() < .12 ? 2 : 1); if (tm > g.T - 2.2) break; }
  g.of(0, 1); const max = N.length * 2.85;
  const tap = l => { fl[l] = .15; const n = N.find(n => !n.s && n.l === l && Math.abs(n.t - t) < .2); if (!n) { got -= .5; g.of(got, max); return g.sfx('bad'); } const d = Math.abs(n.t - t), v = d < .075 ? 3 : d < .13 ? 2 : 1; n.s = 1; got += v; g.of(got, max); g.pop(['', 'เกือบ', 'ดี', 'เป๊ะ'][v], X[l], hitY - 60); g.note(l * 2 + (N.indexOf(n) % 4)); };
  g.cv({
    step(dt) { t += dt; fl = fl.map(f => f - dt); N.forEach(n => { if (!n.s && t - n.t > .2) { n.s = 2; } }); if (t > N[N.length - 1].t + .8) g.end(); },
    draw(c) { c.fillStyle = g.sky; c.fillRect(0, 0, W, H); X.forEach((x, l) => { c.fillStyle = fl[l] > 0 ? '#ffffffcc' : '#ffffff66'; c.fillRect(x - 56, 0, 112, H); dot(c, x, hitY, 42, '#fff', 4); }); c.fillStyle = INK; c.fillRect(0, hitY + 60, W, 3); c.fillStyle = g.ground; c.fillRect(0, hitY + 62, W, 100); N.forEach(n => { const y = hitY - (n.t - t) / fall * 440; if (!n.s && y > -50 && y < H) pic(c, p.icons[n.l], X[n.l], y, 62); }); },
    down(x) { tap(x < 140 ? 0 : x < 260 ? 1 : 2); }, key(k, on, rep) { const l = { ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2, a: 0, s: 1, d: 2 }[k]; if (on && !rep && l != null) tap(l); },
  });
} };

// ---------- ปริศนา (DOM) ----------
const B = (html, cls, fn, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls || ''; b.innerHTML = html; if (label) b.setAttribute('aria-label', label); if (fn) b.onclick = () => fn(b); return b; };
const D = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
const grid = (g, n, cls = '') => { const d = D('grid ' + cls); d.style.setProperty('--n', n); g.el.append(d); return d; };
const NAME = { mango: 'มะม่วง', papaya: 'มะละกอ', coconut: 'มะพร้าว', banana: 'กล้วย', tomato: 'มะเขือเทศ', carrot: 'แคร์รอต', cabbage: 'กะหล่ำปลี', corn: 'ข้าวโพด', chili: 'พริก', lime: 'มะนาว', egg: 'ไข่', fish: 'ปลา', shrimp: 'กุ้ง', pork: 'หมู', rice: 'ข้าว', noodle: 'บะหมี่', bread: 'ขนมปัง', book: 'สมุด', pencil: 'ดินสอ' };

E.pairs = { how: 'เปิดทีละสองใบ จับคู่ให้ครบ เปิดพลาดเกินจำนวนคู่จะเสียแต้ม', run(g, p) {
  const cards = g.mix([...p.icons.slice(0, p.n), ...p.icons.slice(0, p.n)]), el = grid(g, 4); let open = [], done = 0, miss = 0, busy = false;
  cards.forEach((n, i) => el.append(B(`<i>?</i>${svg(n, 60)}`, 'card', b => {
    if (busy || open.includes(b) || b.classList.contains('ok')) return; b.classList.add('up'); open.push(b); b.n = n; g.sfx('tick'); if (open.length < 2) return;
    const [a, c] = open; if (a.n === c.n) { a.classList.add('ok'); c.classList.add('ok'); open = []; done++; g.sfx('good'); g.part(done / p.n); if (done === p.n) g.win(Math.max(0, miss - p.n) * 14); } else { miss++; busy = true; setTimeout(() => { a.classList.remove('up'); c.classList.remove('up'); open = []; busy = false; }, 650); }
  }, 'การ์ดใบที่ ' + (i + 1))));
} };

E.simon = { how: 'ดูลำดับที่กะพริบ แล้วกดตามให้ครบ ลำดับจะยาวขึ้นทีละหนึ่ง', run(g, p) {
  const msg = D('msg', 'ดูให้ดี'); g.el.append(msg); const el = grid(g, p.icons.length > 4 ? 3 : 2, 'pads'), seq = []; let at = 0, ready = false, pen = 0;
  const pads = p.icons.map((n, i) => { const b = B(svg(n, 80), 'pad', () => tap(i), 'ปุ่ม ' + (i + 1)); el.append(b); return b; });
  const blink = i => { pads[i].classList.add('lit'); g.note(i); g.after(330, () => pads[i].classList.remove('lit')); };
  const show = () => { ready = false; at = 0; msg.textContent = `ดูให้ดี ${seq.length} ตัว`; seq.forEach((s, k) => g.after(500 + k * 520, () => blink(s))); g.after(500 + seq.length * 520, () => { ready = true; msg.textContent = 'ตาคุณแล้ว'; }); };
  const more = () => { seq.push(Math.floor(g.rnd() * pads.length)); show(); };
  const tap = i => { if (!ready) return; blink(i); if (seq[at] !== i) { pen += 70; g.sfx('bad'); msg.textContent = 'พลาด ดูใหม่อีกครั้ง'; ready = false; return g.after(700, show); } if (++at === seq.length) { ready = false; g.part((seq.length - 2) / (p.len - 2)); if (seq.length >= p.len) return g.win(pen); g.sfx('good'); g.after(500, more); } };
  for (let i = 0; i < 2; i++) seq.push(Math.floor(g.rnd() * pads.length)); more();
} };

const MONEY = [100, 50, 20, 10, 5, 2, 1];
E.cash = { how: 'แตะเงินเพื่อหยิบใส่ถาด แตะในถาดเพื่อเอาคืน ยอดตรงแล้วไปข้อถัดไปเอง', run(g, p) {
  const top = D('msg big'), tray = D('tray'), el = D('money'); g.el.append(top, tray, el); let need = 0, have = [], k = 0;
  const cls = m => m >= 20 ? 'note n' + m : 'coin c' + m;
  const next = () => { have = []; if (p.change) { const pay = g.any([100, 100, 50]), cost = 3 + Math.floor(g.rnd() * (pay - 6)); need = pay - cost; top.innerHTML = `ของราคา ${cost} บาท<br>ลูกค้าจ่าย ${pay} บาท ทอนเท่าไร`; } else { need = 12 + Math.floor(g.rnd() * (p.max - 12)); top.innerHTML = `${svg(g.any(['mango', 'fish', 'cabbage', 'noodle', 'chili', 'egg']), 72)}<br>ราคา ${need} บาท`; } draw(); };
  const draw = () => { tray.innerHTML = ''; have.sort((a, b) => b - a).forEach((m, i) => tray.append(B(m, cls(m) + ' sm', () => { have.splice(i, 1); draw(); }, 'เอา ' + m + ' บาทออก'))); const s = have.reduce((a, b) => a + b, 0); if (!s) tray.innerHTML = '<span>ถาดว่าง</span>'; else if (!p.change) tray.append(D('sum', s + ' บาท')); if (s === need) { k++; g.sfx('good'); g.part(k / p.n); if (k === p.n) return g.win(0); g.after(350, next); need = -1; } };
  MONEY.forEach(m => el.append(B(m, cls(m), () => { if (need < 0) return; if (have.length > 13) return g.say('ถาดเต็มแล้ว แตะในถาดเพื่อเอาออก'); have.push(m); g.sfx('tick'); draw(); }, m + ' บาท'))); next();
} };

const asker = (g, n, make) => { // คำถามปรนัย n ข้อ
  let k = 0, ok = 0; const q = D('ask'), a = D('ans'); g.el.append(q, a);
  const next = () => { if (k >= n) return g.right(ok, n, 1); const m = make(k); q.innerHTML = `<small>ข้อ ${k + 1} จาก ${n}</small>${m.q}`; a.className = 'ans ' + (m.cls || ''); a.innerHTML = ''; let lock = false; g.mix([...new Set(m.a)]).forEach(v => { const b = B(m.show ? m.show(v) : String(v), '', () => { if (lock) return; lock = true; k++; const good = v === m.a[0]; if (good) ok++; g.sfx(good ? 'good' : 'bad'); b.classList.add(good ? 'ok' : 'no'); if (!good) [...a.children].forEach(c => c.v === m.a[0] && c.classList.add('ok')); g.right(ok, n); g.after(good ? 260 : 900, next); }); b.v = v; a.append(b); }); };
  next();
};
E.math = { how: 'เลือกคำตอบที่ถูก ตอบไวได้โบนัส', run(g, p) {
  const R = (a, b) => a + Math.floor(g.rnd() * (b - a + 1));
  asker(g, p.n, k => {
    let q, r;
    if (p.lv === 'seq') { const f = g.any([() => { const a = R(2, 9), d = R(3, 12); return i => a + i * d; }, () => { const a = R(2, 4), m = R(2, 3); return i => a * m ** i; }, () => { const a = R(1, 6); return i => a + i * (i + 1) / 2; }, () => { const a = R(1, 4); return i => (i + a) ** 2; }, () => { const a = R(60, 99), d = R(4, 9); return i => a - i * d; }, () => { const f = [R(1, 4), R(2, 6)]; for (let i = 2; i < 8; i++) f.push(f[i - 1] + f[i - 2]); return i => f[i]; }])(); q = [0, 1, 2, 3, 4].map(f).join(', ') + ', ?'; r = f(5); }
    else { const o = R(0, p.lv === 1 ? 2 : 3), z = p.lv; if (o === 0) { const a = R(8, 40 * z), b = R(6, 30 * z); q = `${a} + ${b}`; r = a + b; } else if (o === 1) { const b = R(5, 25 * z), c = R(4, 30 * z); q = `${b + c} − ${b}`; r = c; } else if (o === 2) { const a = R(3, 7 + z * 2), b = R(3, 9 + z); q = `${a} × ${b}`; r = a * b; if (z === 3) { const c = R(3, 20); q += ` + ${c}`; r += c; } } else { const a = R(3, 6 + z * 2), b = R(4, 12); q = `${a * b} ÷ ${a}`; r = b; } }
    const w = new Set([r]); while (w.size < 4) { const e = r + g.any([-10, -3, -2, -1, 1, 2, 3, 10, R(-6, 6)]); if (e >= 0) w.add(e); } return { q: `<b>${q}</b>`, a: [...w], cls: 'two' };
  });
} };
E.quiz = { how: 'เลือกคำตอบที่ถูกที่สุด', run(g, p) { const Q = fresh(g, QUIZ[p.set], p.n, q => q[0]); asker(g, Q.length, k => ({ q: `<p>${Q[k][0]}</p>`, a: Q[k].slice(1) })); } };

E.clock = { how: 'อ่านเวลาบนหน้าปัด บวกนาทีที่กำหนด แล้วเลือกเวลาที่ถูก', run(g, p) {
  const f = m => { m = (m + 720) % 720; return `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, '0')}`; };
  asker(g, p.n, k => {
    const m = Math.floor(g.rnd() * 720 / 5) * 5 + (p.step === 1 ? Math.floor(g.rnd() * 5) : 0), d = (p.step === 1 ? 7 : 2) + 0, add = p.step === 1 ? d + Math.floor(g.rnd() * 65) : 5 * (d + Math.floor(g.rnd() * 13));
    const hand = (a, l, w, c) => `<path d="M50 50L${50 + Math.sin(a) * l} ${50 - Math.cos(a) * l}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    const num = [...Array(12).keys()].map(i => `<text x="${50 + Math.sin((i + 1) * TAU / 12) * 36}" y="${53.5 - Math.cos((i + 1) * TAU / 12) * 36}" text-anchor="middle" font-size="9.5" font-weight="600" fill="${INK}">${i + 1}</text>`).join('');
    const r = m + add; return { q: `<svg viewBox="0 0 100 100" width="190" height="190"><circle cx="50" cy="50" r="46" fill="#fff" stroke="${INK}" stroke-width="4"/>${num}${hand(m / 720 * TAU, 21, 5, INK)}${hand(m % 60 / 60 * TAU, 31, 3, RED)}<circle cx="50" cy="50" r="3" fill="${INK}"/></svg><p>อีก ${add} นาทีเป็นเวลา</p>`, a: [r, r + 10, r - 10, r + 60].map(f), cls: 'two' };
  });
} };

E.scale = { how: 'ถาดที่ต่ำกว่าคือฝั่งที่หนักกว่า ดูทุกใบแล้วเลือกคำตอบ', run(g, p) {
  asker(g, p.n, k => {
    const it = g.mix(p.icons).slice(0, p.k), ask = k % 2 ? ['เบาที่สุด', it[p.k - 1]] : ['หนักที่สุด', it[0]];
    const sc = g.mix(it.slice(1).map((x, i) => [it[i], x])).map(([h, l]) => { const s = g.rnd() < .5, L = s ? h : l, R = s ? l : h, y = n => n === h ? 38 : 16; return `<svg viewBox="0 0 150 92" width="150" height="92"><g ${SW}><path d="M75 34V80M50 82H100M24 ${y(L) + 8}L126 ${y(R) + 8}" stroke-width="5" fill="none"/><path d="M75 28l8 12h-16Z" fill="${RED}"/><path d="M2 ${y(L) + 38}H46M104 ${y(R) + 38}H148" stroke-width="5"/><g transform="translate(7 ${y(L) - 1}) scale(.9)">${ART[L]}</g><g transform="translate(108 ${y(R) - 1}) scale(.9)">${ART[R]}</g></g></svg>`; });
    return { q: `<div class="scales">${sc.join('')}</div><p>อะไร${ask[0]}</p>`, a: [ask[1], ...it.filter(x => x !== ask[1])], show: n => svg(n, 52) + `<em>${NAME[n]}</em>`, cls: 'two' };
  });
} };

E.odd = { how: 'แตะชิ้นที่ไม่เหมือนเพื่อน อาจต่างชนิด ต่างสี หรือหันคนละทาง แตะผิดเสียแต้ม', run(g, p) {
  const msg = D('msg'); g.el.append(msg); let el, k = 0, pen = 0;
  const next = () => { el?.remove(); el = grid(g, p.k, 'odd'); msg.textContent = `กระดานที่ ${k + 1} จาก ${p.n}`; const kind = k % 3, [a, b] = g.mix(kind === 1 ? p.icons.filter(n => n !== 'lime') : p.icons), at = Math.floor(g.rnd() * p.k * p.k), rot = Math.floor(g.rnd() * 4) * 90;
    for (let i = 0; i < p.k * p.k; i++) { const c = B(svg(i === at && !kind ? b : a, 48), '', x => { if (i === at) { k++; g.sfx('good'); g.part(k / p.n); k >= p.n ? g.win(pen) : next(); } else if (!x.disabled) { pen += 30; x.disabled = true; g.sfx('bad'); } }, 'ชิ้นที่ ' + (i + 1)); const s = c.firstChild.style; s.transform = `rotate(${rot + (i === at && kind === 1 ? 60 : 0)}deg)`; if (i === at && kind === 2) s.filter = 'hue-rotate(50deg) brightness(.85)'; el.append(c); } };
  next();
} };

E.pipes = { how: 'แตะท่อเพื่อหมุน ให้น้ำจากก๊อกสีน้ำเงินไหลถึงทุกท่อ', run(g, p) {
  const n = p.n, C = Array(n * n).fill(0), d = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]], seen = new Set([0]), st = [0];
  while (st.length) { const i = g.rnd() < .7 ? st[st.length - 1] : g.any(st), x = i % n, y = Math.floor(i / n), o = d.filter(([a, b]) => x + a >= 0 && x + a < n && y + b >= 0 && y + b < n && !seen.has(i + a + b * n)); if (!o.length) { st.splice(st.indexOf(i), 1); continue; } const [a, b, m, w] = g.any(o), j = i + a + b * n; C[i] |= m; C[j] |= w; seen.add(j); st.push(j); }
  const rot = v => (v << 1 | v >> 3) & 15, turn = C.map(() => 0); C.forEach((v, i) => { const r = Math.floor(g.rnd() * 4); for (let k = 0; k < r; k++) C[i] = rot(C[i]); turn[i] = r; });
  const src = Math.floor(n / 2) * n + Math.floor(n / 2), el = grid(g, n, 'pipes'), ang = C.map(() => 0);
  const bs = C.map((v, i) => { const arms = [[1, 'M20 20V-1'], [2, 'M20 20H41'], [4, 'M20 20V41'], [8, 'M20 20H-1']].filter(a => v & a[0]).map(a => a[1]).join(''); const b = B(`<svg viewBox="0 0 40 40"><path d="${arms}" class="o"/><path d="${arms}" class="i"/><circle cx="20" cy="20" r="${i === src ? 10 : arms.length < 9 ? 8 : 5}" class="k"/></svg>`, i === src ? 'src' : '', () => { C[i] = rot(C[i]); ang[i] += 90; b.firstChild.style.transform = `rotate(${ang[i]}deg)`; g.sfx('tick'); flow(); }, 'ท่อช่องที่ ' + (i + 1)); el.append(b); return b; });
  const flow = quiet => { const on = new Set([src]), q = [src]; while (q.length) { const i = q.pop(), x = i % n, y = Math.floor(i / n); for (const [a, b, m, w] of d) { const X = x + a, Y = y + b, j = i + a + b * n; if (C[i] & m && X >= 0 && X < n && Y >= 0 && Y < n && C[j] & w && !on.has(j)) { on.add(j); q.push(j); } } } bs.forEach((b, i) => b.classList.toggle('wet', on.has(i))); g.part(on.size / (n * n)); if (on.size === n * n && !quiet) g.win(0); };
  flow(true); if (bs.every(b => b.classList.contains('wet'))) bs[0].click();
} };

E.lights = { how: 'แตะดวงไฟ ดวงนั้นกับดวงบน ล่าง ซ้าย ขวา จะสลับ ปิดให้หมดทุกดวง', run(g, p) {
  const n = p.n, S = Array(n * n).fill(false), el = grid(g, n, 'lights'), msg = D('msg'); let mv = 0;
  const flip = i => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const x = i % n + a, y = Math.floor(i / n) + b; if (x >= 0 && x < n && y >= 0 && y < n) S[y * n + x] = !S[y * n + x]; });
  do { S.fill(false); g.mix([...S.keys()]).slice(0, p.k).forEach(flip); } while (!S.some(Boolean));
  const bs = S.map((_, i) => { const b = B(svg('bulb', 60), '', () => { flip(i); mv++; g.sfx('tick'); draw(); }, 'ไฟดวงที่ ' + (i + 1)); el.append(b); return b; }); g.el.append(msg);
  const draw = () => { bs.forEach((b, i) => b.classList.toggle('on', S[i])); const on = S.filter(Boolean).length; msg.textContent = `เหลือเปิดอยู่ ${on} ดวง แตะไปแล้ว ${mv} ครั้ง`; g.part(.6 * (1 - on / S.length)); if (!on) g.win(Math.max(0, mv - p.k) * 6); }; draw();
} };

E.maze = { t: 60, how: 'ลากนิ้วพาตัวละครไปหาธง หรือใช้ลูกศรบนคีย์บอร์ด', run(g, p) {
  const n = p.n, S = 372 / n, ox = 14, oy = 60, w = {}, seen = new Set(['0,0']), st = [[0, 0]], key = (a, b, c, d) => a < c || b < d ? `${a},${b},${c},${d}` : `${c},${d},${a},${b}`;
  while (st.length) { const [x, y] = st[st.length - 1], o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => [x + d[0], y + d[1]]).filter(q => q[0] >= 0 && q[1] >= 0 && q[0] < n && q[1] < n && !seen.has(q + '')); if (!o.length) { st.pop(); continue; } const q = g.any(o); w[key(x, y, ...q)] = 1; seen.add(q + ''); st.push(q); }
  const dist = { [`${n - 1},${n - 1}`]: 0 }, Q = [[n - 1, n - 1]]; for (const [x, y] of Q) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (w[key(x, y, X, Y)] && dist[X + ',' + Y] == null) { dist[X + ',' + Y] = dist[x + ',' + y] + 1; Q.push([X, Y]); } } const full = dist['0,0'];
  let x = 0, y = 0, trail = [[0, 0]], done; const go = (a, b) => { if (done || !w[key(x, y, x + a, y + b)]) return false; x += a; y += b; trail.push([x, y]); g.part(Math.max(0, 1 - dist[x + ',' + y] / full)); if (x === n - 1 && y === n - 1) { done = 1; g.win(0); } return true; };
  const pull = (a, b) => { const X = Math.floor((a - ox) / S), Y = Math.floor((b - oy) / S); for (let i = 0; i < 6; i++) { const dx = X - x, dy = Y - y; if (!dx && !dy) return; if (Math.abs(dx) >= Math.abs(dy)) { if (!go(Math.sign(dx), 0) && !(dy && go(0, Math.sign(dy)))) return; } else if (!go(0, Math.sign(dy)) && !(dx && go(Math.sign(dx), 0))) return; } };
  g.cv({
    draw(c) {
      c.fillStyle = g.sky; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.fillRect(ox, oy, 372, 372); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = g.col + '55'; c.lineWidth = S * .4; c.beginPath(); trail.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](ox + (q[0] + .5) * S, oy + (q[1] + .5) * S)); c.stroke();
      c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i < n - 1 && !w[key(i, j, i + 1, j)]) { c.moveTo(ox + (i + 1) * S, oy + j * S); c.lineTo(ox + (i + 1) * S, oy + (j + 1) * S); } if (j < n - 1 && !w[key(i, j, i, j + 1)]) { c.moveTo(ox + i * S, oy + (j + 1) * S); c.lineTo(ox + (i + 1) * S, oy + (j + 1) * S); } } c.rect(ox, oy, 372, 372); c.stroke();
      pic(c, 'star', ox + (n - .5) * S, oy + (n - .5) * S, S * 1); dot(c, ox + (x + .5) * S, oy + (y + .5) * S, S * .33, g.col, 3); txt(c, 'พาจุดสีไปหาดาว', 200, 490, 18);
    }, down: pull, move(a, b, e) { if (e.buttons) pull(a, b); }, key(k, on) { const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]; if (on && m) go(...m); },
  });
} };

E.order = { how: 'แตะเลขจากน้อยไปมากให้ครบ แตะผิดเสียแต้ม', run(g, p) {
  const el = grid(g, Math.sqrt(p.n), 'nums'); let k = 1, pen = 0;
  g.mix([...Array(p.n).keys()]).forEach(i => el.append(B(i + 1, '', b => { if (b.classList.contains('ok')) return; if (i + 1 === k) { k++; b.classList.add('ok'); g.sfx('tick'); g.part((k - 1) / p.n); if (k > p.n) g.win(pen); } else { pen += 20; g.sfx('bad'); g.say('หาเลข ' + k); } })));
} };
E.steps = { how: 'แตะขั้นตอนที่ต้องทำก่อนตามลำดับ แตะผิดเสียแต้ม', run(g, p) {
  const sets = fresh(g, STEPS[p.set], p.n, q => q.join()), msg = D('msg'), el = D('ans steps'); g.el.append(msg, el); let r = 0, k = 0, pen = 0;
  const next = () => { k = 0; el.innerHTML = ''; msg.textContent = `ชุดที่ ${r + 1} จาก ${sets.length}`; g.mix(sets[r].map((s, i) => [s, i])).forEach(([s, i]) => el.append(B(s, '', b => { if (b.classList.contains('ok')) return; if (i === k) { k++; b.classList.add('ok'); b.innerHTML = `${k}. ${s}`; g.sfx('tick'); g.part((r + k / sets[r].length) / sets.length); if (k === sets[r].length) { r++; g.sfx('good'); r < sets.length ? g.after(400, next) : g.win(pen); } } else { pen += 45; g.sfx('bad'); b.classList.add('no'); g.after(400, () => b.classList.remove('no')); } }))); }; next();
} };

const pad = (g, keys, fn) => { const el = grid(g, 3, 'nums keys'); keys.forEach(k => el.append(B(k, '', () => fn(k)))); return el; };
E.lock = { how: 'ใส่เลข 1 ถึง 6 เลขซ้ำได้ เขียวคือถูกตำแหน่ง เหลืองคือมีเลขนี้แต่ผิดที่', run(g, p) {
  const code = Array.from({ length: p.len }, () => 1 + Math.floor(g.rnd() * 6)), log = D('log'), now = D('digits'); g.el.append(log, now); let cur = [], n = 0, best = 0;
  const draw = () => { now.innerHTML = code.map((_, i) => `<b>${cur[i] ?? ''}</b>`).join(''); }; draw();
  pad(g, [1, 2, 3, 4, 5, 6, 'ลบ', 'ลอง'], k => {
    if (k === 'ลบ') { cur.pop(); return draw(); } if (k !== 'ลอง') { if (cur.length < p.len) { cur.push(k); g.sfx('tick'); } return draw(); }
    if (cur.length < p.len) return g.say(`ใส่ให้ครบ ${p.len} หลัก`); n++; const left = code.slice(), res = cur.map((v, i) => { if (v === code[i]) { left[i] = 0; return 'ok'; } return ''; }); cur.forEach((v, i) => { if (!res[i]) { const j = left.indexOf(v); if (j >= 0) { left[j] = 0; res[i] = 'mid'; } } });
    log.prepend(D('row', cur.map((v, i) => `<b class="${res[i]}">${v}</b>`).join(''))); const hit = res.filter(r => r === 'ok').length; best = Math.max(best, hit / p.len); g.part(best * .8); cur = []; draw();
    if (hit === p.len) g.win(n * 12); else if (n >= p.tries) { g.say('รหัสคือ ' + code.join(' ')); g.after(1500, g.end); } else { g.sfx('bad'); g.say(`เหลืออีก ${p.tries - n} ครั้ง`); }
  });
} };
E.phone = { how: 'จำตัวเลขที่เห็น พอหายไปให้กดตาม ตัวเลขจะยาวขึ้นเรื่อย ๆ', run(g, p) {
  const total = (p.to - p.from + 1) * 2, now = D('digits show'), msg = D('msg'); g.el.append(msg, now); let k = 0, ok = 0, num = '', cur = '', ready = false;
  const next = () => { if (k >= total) return g.right(ok, total, 1); const len = p.from + Math.floor(k / 2); num = Array.from({ length: len }, () => Math.floor(g.rnd() * 10)).join(''); cur = ''; ready = false; now.textContent = num; msg.textContent = `จำให้ดี ข้อ ${k + 1} จาก ${total}`; g.after(900 + len * 260, () => { now.textContent = '–'.repeat(len); ready = true; msg.textContent = 'กดเลขที่เห็น'; }); };
  pad(g, [1, 2, 3, 4, 5, 6, 7, 8, 9, 'ลบ', 0], v => { if (!ready) return; if (v === 'ลบ') cur = cur.slice(0, -1); else cur += v; g.sfx('tick'); now.textContent = cur.padEnd(num.length, '–'); if (cur.length === num.length) { ready = false; k++; const good = cur === num; if (good) ok++; else now.textContent = num; msg.textContent = good ? 'ถูกต้อง' : 'พลาด เลขที่ถูกคือ'; g.sfx(good ? 'good' : 'bad'); g.right(ok, total); g.after(good ? 450 : 1100, next); } }); next();
} };

E.budget = { how: 'แตะเลือกของให้ราคารวมเท่ากับเงินที่มีพอดี', run(g, p) {
  const msg = D('msg big'), el = grid(g, p.k > 6 ? 4 : 3, 'shop'); g.el.prepend(msg); const all = Object.keys(NAME); let r = 0;
  const next = () => { el.innerHTML = ''; const it = g.mix(all).slice(0, p.k).map(n => ({ n, c: 6 + Math.floor(g.rnd() * 50) })), goal = g.mix(it).slice(0, p.m).reduce((a, b) => a + b.c, 0), on = new Set(); const draw = () => { const s = [...on].reduce((a, b) => a + b.c, 0); msg.innerHTML = `เงินที่มี ${goal} บาท<br><span class="${s > goal ? 'over' : ''}">เลือกแล้ว ${s} บาท</span>`; return s; }; draw();
    it.forEach(o => el.append(B(svg(o.n, 50) + `<em>${o.c} บาท</em>`, '', b => { on.has(o) ? on.delete(o) : on.add(o); b.classList.toggle('sel'); g.sfx('tick'); if (draw() === goal) { r++; g.sfx('good'); g.part(r / p.n); r < p.n ? g.after(350, next) : g.win(0); } }, NAME[o.n] + ' ' + o.c + ' บาท'))); }; next();
} };

E.jugs = { how: 'แตะก๊อกแล้วแตะเหยือกเพื่อเติม แตะเหยือกแล้วแตะอีกใบเพื่อเท แตะเหยือกแล้วแตะอ่างเพื่อทิ้ง', run(g, p) {
  const [A, Bc, goal] = fresh(g, p.sets, 1, q => 'j' + q)[0], cap = [A, Bc], v = [0, 0], seen = { '0,0': 0 }, Q = [[0, 0]]; let min = 9;
  const moves = ([a, b]) => { const x = Math.min(a, Bc - b), y = Math.min(b, A - a); return [[A, b], [a, Bc], [0, b], [a, 0], [a - x, b + x], [a + y, b - y]]; };
  for (const s of Q) { if (s.includes(goal)) { min = seen[s + '']; break; } for (const q of moves(s)) if (seen[q + ''] == null) { seen[q + ''] = seen[s + ''] + 1; Q.push(q); } }
  const msg = D('msg big', `ตวงให้เหลือ ${goal} ลิตรในเหยือกใบใดก็ได้`), el = D('jugs'), cnt = D('msg'); g.el.append(msg, el, cnt); let sel = null, n = 0;
  const tap = k => { if (sel == null || sel === k) { if (sel === k || k === 'sink') sel = null; else sel = k; return draw(); } let ok = true; if (sel === 'tap' && k !== 'sink') v[k] = cap[k]; else if (k === 'sink' && sel !== 'tap') v[sel] = 0; else if (sel !== 'tap' && k !== 'tap') { const m = Math.min(v[sel], cap[k] - v[k]); v[sel] -= m; v[k] += m; } else ok = false; if (ok) { n++; g.sfx('step'); sel = null; } else sel = k === 'sink' ? null : k; draw(); if (v.includes(goal)) g.win(Math.max(0, n - min) * 25); };
  const draw = () => { el.innerHTML = ''; const jug = i => { const h = 40 + cap[i] * 17, w = h * v[i] / cap[i]; return `<svg viewBox="0 0 100 190" width="100" height="190"><rect x="14" y="${184 - h}" width="72" height="${h}" rx="8" fill="#fff"/><rect x="14" y="${184 - w}" width="72" height="${w}" rx="8" fill="#4aa8ff"/><path d="M14 ${184 - h}V176q0 8 8 8h56q8 0 8-8V${184 - h}" fill="none" stroke="${INK}" stroke-width="5"/></svg><em>${v[i]} จาก ${cap[i]} ลิตร</em>`; }; [[0, jug(0)], [1, jug(1)], ['tap', '<strong>ก๊อกน้ำ</strong>'], ['sink', '<strong>อ่างทิ้งน้ำ</strong>']].forEach(([k, h]) => el.append(B(h, (sel === k ? 'sel ' : '') + (typeof k === 'number' ? 'jug' : ''), () => tap(k)))); cnt.textContent = sel == null ? `ทำไปแล้ว ${n} ขั้น` : 'แตะปลายทาง'; }; draw();
} };

E.hanoi = { how: 'แตะกองที่จะหยิบ แล้วแตะกองที่จะวาง ย้ายทั้งหมดไปกองขวาสุด', run(g, p) {
  const T = [[], [], []]; for (let i = p.n; i > 0; i--) T[0].push(i); const el = D('hanoi'), msg = D('msg'); g.el.append(msg, el); let sel = null, n = 0; const C = [RED, YELLOW, '#54c878', '#4aa8ff', '#ff4fa0'];
  const tap = i => { if (sel == null) { if (T[i].length) sel = i; } else { const a = T[sel], b = T[i]; if (i !== sel) { if (!b.length || b[b.length - 1] > a[a.length - 1]) { b.push(a.pop()); n++; g.sfx('step'); g.part(T[2].length / p.n * .8); } else { g.sfx('bad'); g.say('ใบใหญ่ทับใบเล็กไม่ได้'); } } sel = null; } draw(); if (T[2].length === p.n) g.win(Math.max(0, n - 2 ** p.n + 1) * 12); };
  const draw = () => { msg.textContent = `ย้ายไปแล้ว ${n} ครั้ง น้อยสุดที่ทำได้คือ ${2 ** p.n - 1}`; el.innerHTML = ''; T.forEach((t, i) => el.append(B(`<span class="pole"></span>${t.slice().reverse().map((d, k) => `<span class="disc ${sel === i && !k ? 'lift' : ''}" style="width:${34 + d * 15}%;background:${C[d]}"></span>`).join('')}<em>${['ต้นทาง', 'พัก', 'ปลายทาง'][i]}</em>`, sel === i ? 'sel' : '', () => tap(i), 'กอง ' + (i + 1)))); }; draw();
} };

E.slide = { how: 'แตะแผ่นที่ติดช่องว่างเพื่อเลื่อน เรียง 1 ถึง 8 โดยช่องว่างอยู่ท้ายสุด', run(g, p) {
  const S = [1, 2, 3, 4, 5, 6, 7, 8, 0], el = grid(g, 3, 'nums slide'); const nb = i => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i % 3 + a, Math.floor(i / 3) + b]).filter(([x, y]) => x >= 0 && x < 3 && y >= 0 && y < 3).map(([x, y]) => y * 3 + x); let last = -1;
  const solved = () => S.every((v, i) => v === (i + 1) % 9); do { for (let k = 0; k < p.m; k++) { const z = S.indexOf(0), j = g.any(nb(z).filter(i => i !== last)); S[z] = S[j]; S[j] = 0; last = z; } } while (solved());
  const draw = () => { el.innerHTML = ''; S.forEach((v, i) => { const b = B(v || '', v ? v === i + 1 ? 'ok' : '' : 'gap', () => { const z = S.indexOf(0); if (!nb(z).includes(i)) return; S[z] = v; S[i] = 0; g.sfx('step'); draw(); if (solved()) g.win(0); }, v ? '' : 'ช่องว่าง'); el.append(b); }); g.part(S.filter((v, i) => v && v === i + 1).length / 8 * .8); }; draw();
} };

E.path = { how: 'จำช่องที่สว่างตามลำดับ แล้วแตะเดินตามให้ครบ เหยียบผิดต้องดูใหม่', run(g, p) {
  const msg = D('msg'); g.el.append(msg); const el = grid(g, p.n, 'path'), n = p.n; let len = p.from, P = [], at = 0, ready = false, pen = 0;
  const bs = [...Array(n * n).keys()].map(i => { const b = B('', '', () => tap(i), 'ช่องที่ ' + (i + 1)); el.append(b); return b; });
  const make = () => { for (;;) { P = [Math.floor(g.rnd() * n * n)]; while (P.length < len) { const i = P[P.length - 1], o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i % n + a, Math.floor(i / n) + b]).filter(([x, y]) => x >= 0 && y >= 0 && x < n && y < n).map(([x, y]) => y * n + x).filter(j => !P.includes(j)); if (!o.length) break; P.push(g.any(o)); } if (P.length === len) return; } };
  const show = () => { ready = false; at = 0; bs.forEach(b => b.className = ''); msg.textContent = `จำทาง ${len} ก้าว`; P.forEach((i, k) => g.after(300 + k * 330, () => { bs[i].className = 'lit'; bs[i].textContent = k + 1; g.note(k); })); g.after(800 + len * 330, () => { bs.forEach(b => { b.className = ''; b.textContent = ''; }); ready = true; msg.textContent = 'เดินตามเลย'; }); };
  const tap = i => { if (!ready) return; if (P[at] === i) { bs[i].className = 'ok'; g.note(at); if (++at === len) { ready = false; g.part((len - p.from + 1) / (p.to - p.from + 1)); if (len >= p.to) return g.win(pen); len++; g.sfx('good'); g.after(600, () => { make(); show(); }); } } else { pen += 70; ready = false; bs[i].className = 'no'; g.sfx('bad'); msg.textContent = 'ตกน้ำ ดูใหม่อีกครั้ง'; g.after(800, show); } };
  make(); show();
} };
