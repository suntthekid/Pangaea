{
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d'); Art.use(ctx);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DT = 1 / 60, GRAV = 900, RUN = 105, JUMP = -350, KEY = 'pangaea-rift';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a);

let save = { hi: 0, open: 0, easy: false, mute: false };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

const G = { mode: 'title', stage: 0, score: 0, lives: 3, t: 0 };
const inp = { x: 0, y: 0, fire: false, jump: false, lock: false, press: 0 };

/* ---------- เริ่มด่าน ---------- */
function load(stage) {
  const L = LEVELS[stage];
  Object.assign(G, {
    stage, L, cam: 0, foes: [], shots: [], drops: [], bits: [], roots: [], boss: null, arena: false, shake: 0, clearT: 0, banner: 2.4,
    queue: L.foes.map(([k, x, y, gem]) => ({ k, x, y, gem })).sort((a, b) => a.x - b.x),
    plats: L.plats.map(([x, y, w, o = {}]) => ({ x, y, w, o, x0: x, y0: y, dx: 0, dy: 0, shake: 0, gone: 0 })),
    h: { x: 50, y: 226, vx: 0, vy: 0, face: 1, ax: 1, ay: 0, hp: maxHp(), inv: 1, cd: 0, flash: 0, anim: 0, t: 0, ground: true, on: null, coyote: 0, crouch: false, gem: 'quartz', safe: [50, 226] }
  });
}
const maxHp = () => save.easy ? 8 : 4;
const floorY = x => { const g = G.L.ground.find(g => x >= g[0] && x <= g[1]); return g ? g[2] : null; };

/* ---------- ฟิสิกส์ร่วม ---------- */
function move(b, half, dt, drop) {
  const py = b.y; b.x += b.vx * dt;
  for (const [x0, x1, top] of G.L.ground) if (b.y > top + 5 && b.x + half > x0 && b.x - half < x1) { b.x = b.x < (x0 + x1) / 2 ? x0 - half : x1 + half; b.wall = true; }
  b.vy = Math.min(b.vy + GRAV * dt, 420); b.y += b.vy * dt; b.ground = false; b.on = null;
  if (b.vy < 0) return;
  for (const [x0, x1, top] of G.L.ground) if (b.x + half > x0 && b.x - half < x1 && py <= top + 5 && b.y >= top) { b.y = top; b.vy = 0; b.ground = true; return; }
  if (drop) return;
  for (const p of G.plats) if (!p.gone && b.x + half * .6 > p.x && b.x - half * .6 < p.x + p.w && py <= p.y - Math.min(0, p.dy) + 3 && b.y >= p.y) { b.y = p.y; b.vy = 0; b.ground = true; b.on = p; return; }
}
function platforms(dt) {
  const h = G.h;
  for (const p of G.plats) {
    const ox = p.x, oy = p.y, o = p.o;
    if (o.ax) p.x = p.x0 + Math.sin(G.t * o.sp) * o.ax;
    if (o.ay) p.y = p.y0 + Math.sin(G.t * o.sp) * o.ay;
    if (o.fall) {
      if (p.gone) { p.gone -= dt; if (p.gone <= 0) { p.gone = 0; p.shake = 0; p.y = p.y0; p.v = 0; } }
      else if (p.shake > .55) { p.v = (p.v || 0) + 500 * dt; p.y += p.v * dt; if (p.y > 300) p.gone = 1.6; }
      else if (p.shake || h.on === p) p.shake += dt;
    }
    p.dx = p.x - ox; p.dy = p.y - oy;
    if (h.on === p) { h.x += p.dx; h.y += p.dy; }
  }
}

/* ---------- ผู้เล่น ---------- */
function hero(dt) {
  const h = G.h; h.t += dt; h.inv -= dt; h.cd -= dt; h.flash -= dt; inp.press -= dt; h.dropT = (h.dropT || 0) - dt;
  const ix = Math.sign(inp.x), iy = Math.sign(inp.y);
  if (ix) h.face = ix;
  h.crouch = h.ground && iy > 0 && !ix && !inp.lock;
  const want = h.crouch || (inp.lock && h.ground) ? 0 : ix * RUN;
  h.vx += clamp(want - h.vx, -900 * dt, 900 * dt);
  h.coyote = h.ground ? .09 : h.coyote - dt;
  if (inp.press > 0) {
    if (h.crouch && h.on) { h.dropT = .2; h.y += 4; inp.press = 0; h.coyote = 0; }
    else if (h.coyote > 0) { h.vy = JUMP; h.coyote = 0; inp.press = 0; h.rise = true; Sound.play('jump'); }
  }
  if (h.rise && !inp.jump && h.vy < -130) { h.vy = -130; h.rise = false; }
  if (h.vy >= 0) h.rise = false;
  const was = h.ground; move(h, 7, dt, h.dropT > 0);
  if (h.ground && !was) dust(h.x, h.y, 4);
  h.x = clamp(h.x, G.arena ? G.L.w - VW + 10 : 10, G.L.w - 10);
  h.anim += Math.abs(h.vx) * dt * .13;
  if (h.ground && !h.on) { const g = G.L.ground.find(g => h.x >= g[0] && h.x <= g[1]); if (g) h.safe = [clamp(h.x, g[0] + 22, g[1] - 22), g[2]]; }
  // เล็งแปดทิศ
  if (h.crouch || (!ix && !iy)) { h.ax = h.face; h.ay = 0; }
  else if (ix && iy) { h.ax = ix * .7071; h.ay = iy * .7071; }
  else { h.ax = ix; h.ay = iy; }
  if (inp.fire && h.cd <= 0) {
    const w = GEMS[h.gem]; h.cd = w.rate; h.flash = .04; Sound.play(h.gem === 'ruby' ? 'ruby' : 'shot');
    const a0 = Math.atan2(h.ay, h.ax), ox = h.x + h.ax * 18 + (h.ax ? 0 : h.face * 2), oy = h.y - (h.crouch ? 10 : 19) + h.ay * 18;
    for (const d of h.gem === 'jade' ? [-.22, 0, .22] : [0]) G.shots.push({ x: ox, y: oy, vx: Math.cos(a0 + d) * 340, vy: Math.sin(a0 + d) * 340, r: h.gem === 'ruby' ? 6 : 4, g: h.gem, dmg: w.dmg, hit: h.gem === 'ruby' ? new Set() : null });
  }
  if (h.y > 300) { h.inv = 0; if (hurt()) { [h.x, h.y] = h.safe; h.vx = h.vy = 0; h.inv = 2; } }
}
function hurt() {
  const h = G.h; if (h.inv > 0 || G.clearT) return true;
  h.hp--; h.inv = 1.6; G.shake = .3; Sound.play('hurt'); burst(h.x, h.y - 16, '#ffd23f', 10);
  if (h.hp > 0) return true;
  G.lives--;
  if (G.lives > 0) { h.hp = maxHp(); h.gem = 'quartz'; [h.x, h.y] = h.safe; h.vx = h.vy = 0; h.inv = 3; G.shots = G.shots.filter(s => !s.foe); return true; }
  h.hp = 0; over(); return false;
}

/* ---------- ศัตรู ---------- */
const STATS = { crawl: [1, 22, 14, 100], fly: [1, 20, 18, 150], hop: [2, 22, 18, 200], spit: [5, 20, 28, 300], urchin: [4, 20, 22, 250], egg: [1, 18, 20, 50], trilo: [85, 84, 44, 3000], cycad: [110, 46, 96, 4000], ammon: [140, 72, 72, 5000] };
function spawn(k, x, y, gem) {
  const [hp, w, hh, pts] = STATS[k], e = { k, x, y: y ?? floorY(x) ?? 120, y0: y, gem, hp, max: hp, w, h: hh, pts, t: Math.random() * 3, vx: 0, vy: 0, dir: -1, cd: rand(.8, 1.6), hurt: 0, ground: true };
  G.foes.push(e); return e;
}
function fire(x, y, a, sp, o = {}) { G.shots.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 3.6, foe: true, ...o }); }
const aim = (x, y) => Math.atan2(G.h.y - 16 - y, G.h.x - x);
const AI = {
  crawl(e, dt) { const nx = e.x + e.dir * 16; if (e.wall || floorY(nx) !== floorY(e.x)) { e.dir *= -1; e.wall = false; } e.vx = e.dir * 42; move(e, 10, dt); },
  fly(e, dt) { e.dir = -1; e.x -= 62 * dt; e.y = e.y0 + 9 + Math.sin(e.t * 2.6) * 26; },
  hop(e, dt) { e.cd -= dt; if (e.ground) { e.vx = 0; e.dir = Math.sign(G.h.x - e.x) || -1; if (e.cd < 0) { e.vy = -270; e.vx = e.dir * 85; e.cd = rand(.7, 1.2); } } move(e, 9, dt); },
  spit(e, dt) { e.dir = Math.sign(G.h.x - e.x) || -1; e.cd -= dt; if (e.cd < 0) { e.cd = 2.1; fire(e.x, e.y - 23, aim(e.x, e.y - 23), 105); } },
  urchin(e, dt) { e.cd -= dt; if (e.cd < 0) { e.cd = 2.7; for (let i = 0; i < 6; i++) fire(e.x, e.y - 11, Math.PI + i * Math.PI / 5, 82); } },
  egg() {},
  // ไตรโลไบต์ยักษ์: สั่นเตือน พุ่งชน แล้วพักหอบ
  trilo(e, dt) {
    const lo = G.L.w - VW + 56, hi = G.L.w - 56; e.cd -= dt; e.mode ||= 'rest';
    if (e.mode === 'rest' && e.cd < 0) { e.mode = 'tell'; e.cd = e.rage ? .5 : .8; e.dir = Math.sign(G.h.x - e.x) || -1; Sound.play('warn'); }
    else if (e.mode === 'tell' && e.cd < 0) { e.mode = 'run'; }
    else if (e.mode === 'run') {
      e.x += e.dir * (e.rage ? 215 : 165) * dt; if (Math.random() < .3) dust(e.x, e.y, 1);
      if (e.x < lo || e.x > hi) { e.x = clamp(e.x, lo, hi); e.mode = 'rest'; e.cd = e.rage ? 1.1 : 1.6; G.shake = .35; Sound.play('boom'); for (let i = 0; i < (e.rage ? 6 : 4); i++) fire(e.x, e.y - 40, -Math.PI / 2 - e.dir * (.15 + i * .17), 190, { g2: 260 }); e.dir *= -1; }
    }
  },
  // ปรงแม่พันธุ์: ยืนกับที่ สลับยิงพัด โยนเมล็ด และแทงรากจากพื้น
  cycad(e, dt) {
    e.cd -= dt; if (e.cd > 0) return; e.n = (e.n || 0) + 1; e.cd = e.rage ? 1.15 : 1.6;
    const y = e.y - 78, k = e.n % 4;
    if (k === 1) { const a = aim(e.x, y); for (const d of e.rage ? [-.4, -.2, 0, .2, .4] : [-.24, 0, .24]) fire(e.x - 12, y, a + d, 112); }
    else if (k === 2) for (let i = 0; i < 5; i++) fire(e.x, y - 8, -Math.PI / 2 - .22 - i * .17, 245, { g2: 260 });
    else if (k === 3) { Sound.play('warn'); for (const d of e.rage ? [-60, 0, 60] : [0]) { const x = clamp(G.h.x + d, G.L.w - VW + 20, G.L.w - 90); G.roots.push({ x, y: 226, t: 0 }); } }
    else if (G.foes.length < 5) spawn('hop', e.x - 50, e.y - 30);
  },
  // ราชาแอมโมไนต์: ลอยวน ยิงเกลียว แล้วทิ้งตัว
  ammon(e, dt) {
    const mid = G.L.w - VW / 2; e.mode ||= 'float'; e.cd -= dt; e.ph = (e.ph || 0) + dt; e.dir = Math.sign(G.h.x - e.x) || -1;
    if (e.mode === 'float') {
      e.x += (mid + Math.sin(e.ph * .8 + 1.4) * 165 - e.x) * 3 * dt; e.y += (120 + Math.sin(e.ph * 1.9) * 20 - e.y) * 3 * dt;
      if (e.cd < 0) { e.n = (e.n || 0) + 1; const k = e.n % 4;
        if (k === 0) { e.mode = 'tell'; e.cd = .7; Sound.play('warn'); }
        else if (k === 3) { spawn('fly', G.L.w + 10, 90); spawn('fly', G.L.w + 55, 150); e.cd = 1.5; }
        else { e.mode = 'spin'; e.cd = 1.7; e.sh = 0; } }
    } else if (e.mode === 'spin') { e.sh -= dt; if (e.sh < 0) { e.sh = e.rage ? .11 : .16; fire(e.x, e.y - 36, e.t * 2.7, 96); fire(e.x, e.y - 36, e.t * 2.7 + Math.PI, 96); } if (e.cd < 0) { e.mode = 'float'; e.cd = e.rage ? .8 : 1.3; } }
    else if (e.mode === 'tell') { e.x += clamp(G.h.x - e.x, -150 * dt, 150 * dt); e.y += (105 - e.y) * 5 * dt; if (e.cd < 0) { e.mode = 'slam'; e.vy = 60; } }
    else if (e.mode === 'slam') { e.vy += 900 * dt; e.y += e.vy * dt; if (e.y > 226) { e.y = 226; e.mode = 'stuck'; e.cd = e.rage ? .8 : 1.2; G.shake = .45; Sound.play('boom'); dust(e.x, 226, 12); for (const d of [0, .35, .7]) { fire(e.x, 214, -d, 120); fire(e.x, 214, Math.PI + d, 120); } } }
    else if (e.cd < 0) { e.mode = 'float'; e.cd = 1.2; }
  }
};
function foes(dt) {
  const h = G.h, hh = h.crouch ? 15 : 30;
  while (G.queue[0] && G.queue[0].x < G.cam + VW + 30) { const q = G.queue.shift(); spawn(q.k, q.x, q.y, q.gem); }
  for (const e of [...G.foes]) {
    e.t += dt; e.hurt -= dt; e.rage = e.hp < e.max / 2;
    if (!G.clearT) AI[e.k](e, dt);
    if (e !== G.boss && (e.x < G.cam - 160 || e.y > 320)) e.dead = true;
    if (!e.dead && e.k !== 'egg' && Math.abs(h.x - e.x) < e.w / 2 + 4 && h.y > e.y - e.h + 3 && h.y - hh < e.y - 2) hurt();
    if (G.mode !== 'play') return;
  }
  for (const r of G.roots) { r.t += dt; if (r.t > .78 && r.t < 1.3 && Math.abs(h.x - r.x) < 13 && h.y > r.y - 46) hurt(); if (G.mode !== 'play') return; }
  G.roots = G.roots.filter(r => r.t < 1.4); G.foes = G.foes.filter(e => !e.dead);
}
function kill(e) {
  e.dead = true; G.score += e.pts;
  if (e === G.boss) {
    G.clearT = 2.8; G.shots = []; G.roots = []; G.foes.forEach(f => { f.dead = true; burst(f.x, f.y - 12, '#fff3dc', 8); });
    for (let i = 0; i < 6; i++) burst(e.x + rand(-35, 35), e.y - rand(0, e.h), ['#ffd23f', '#ff6f61', '#fff'][i % 3], 12);
    G.shake = 1; Sound.stop(); Sound.play('big'); return;
  }
  burst(e.x, e.y - e.h / 2, { crawl: '#a99cff', fly: '#f7ead0', hop: '#4cc38a', spit: '#ff6f61', urchin: '#e23a78', egg: '#fff3dc' }[e.k], 11); Sound.play('boom');
  const g = e.k === 'egg' ? e.gem : Math.random() < .05 ? 'heart' : null;
  if (g) G.drops.push({ x: e.x, y: e.y, vx: 0, vy: -150, g, t: 0 });
}
function shots(dt) {
  const h = G.h, hh = h.crouch ? 14 : 29;
  for (const s of G.shots) {
    if (s.g2) s.vy += s.g2 * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < G.cam - 20 || s.x > G.cam + VW + 20 || s.y < -60 || s.y > 290) { s.dead = true; continue; }
    const top = floorY(s.x); if (top !== null && s.y > top + 2) { s.dead = true; spark(s.x, top); continue; }
    if (s.foe) { if (Math.abs(s.x - h.x) < 5 + s.r * .6 && s.y > h.y - hh && s.y < h.y) { s.dead = true; hurt(); if (G.mode !== 'play') return; } continue; }
    for (const e of G.foes) {
      if (e.dead || s.hit?.has(e) || Math.abs(s.x - e.x) > e.w / 2 + s.r || s.y < e.y - e.h - s.r || s.y > e.y + s.r) continue;
      e.hp -= s.dmg; e.hurt = .06; spark(s.x, s.y); Sound.play('hit'); if (s.hit) s.hit.add(e); else s.dead = true;
      if (e.hp <= 0) kill(e); if (G.clearT) return; if (s.dead) break;
    }
  }
  G.shots = G.shots.filter(s => !s.dead); G.foes = G.foes.filter(e => !e.dead);
}
function drops(dt) {
  const h = G.h;
  for (const d of G.drops) { d.t += dt; move(d, 6, dt); if (Math.abs(d.x - h.x) < 17 && Math.abs(d.y - 8 - (h.y - 14)) < 26) { d.dead = true; G.score += 100; Sound.play('gem'); if (d.g === 'heart') h.hp = Math.min(maxHp(), h.hp + 2); else h.gem = d.g; burst(d.x, d.y - 8, '#fff', 8); } }
  G.drops = G.drops.filter(d => !d.dead && d.t < 14 && d.y < 300);
}

/* ---------- เศษและประกาย ---------- */
function burst(x, y, c, n) { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(30, 150); G.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, c, r: rand(1.5, 4), t: 0, life: rand(.3, .7) }); } }
const spark = (x, y) => G.bits.push({ x, y, vx: 0, vy: 0, c: '#fff', r: 4.5, t: 0, life: .09 });
const dust = (x, y, n) => { for (let i = 0; i < n; i++) G.bits.push({ x: x + rand(-6, 6), y, vx: rand(-30, 30), vy: rand(-30, -5), c: '#fff3dc88', r: rand(1.5, 3.5), t: 0, life: .4 }); };

/* ---------- หนึ่งก้าวของเกม ---------- */
function step(dt) {
  G.t += dt; if (G.mode !== 'play') return;
  G.banner -= dt; G.shake = Math.max(0, G.shake - dt);
  platforms(dt); hero(dt); if (G.mode !== 'play') return;
  const end = G.L.w - VW;
  if (!G.arena && G.h.x > end + 60) { G.arena = true; G.foes = []; G.queue = []; G.shots = []; G.boss = spawn(G.L.boss, G.L.w - 62, G.L.boss === 'ammon' ? 110 : 226); G.boss.cd = 1.8; Sound.music(undefined, true); Sound.play('warn'); }
  const goal = clamp(G.h.x - 190 + G.h.face * 30, 0, end); G.cam += ((G.arena ? end : goal) - G.cam) * Math.min(1, dt * 5);
  foes(dt); if (G.mode !== 'play') return;
  shots(dt); if (G.mode !== 'play') return;
  drops(dt);
  for (const b of G.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; } G.bits = G.bits.filter(b => b.t < b.life);
  if (G.clearT) { G.clearT -= dt; if (G.clearT <= 0) cleared(); }
}

/* ---------- วาด ---------- */
function text(s, x, y, size, col) { ctx.font = `600 ${size}px Mitr,"Noto Sans Thai",Tahoma,sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = LINE; ctx.lineWidth = 5; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); }
function render() {
  const k = cv.width / VW; ctx.setTransform(k, 0, 0, k, 0, 0);
  const cam = G.cam, L = G.L, h = G.h;
  Art.backdrop(L, cam, calm ? 0 : G.t);
  if (G.shake && !calm) ctx.translate(rand(-3, 3) * Math.min(1, G.shake * 3), rand(-2, 2) * Math.min(1, G.shake * 3));
  Art.pit(L, cam, G.t); Art.ground(L, cam, G.t);
  for (const p of G.plats) if (!p.gone) Art.platform(L, p, cam);
  for (const r of G.roots) Art.root(r, cam);
  for (const e of G.foes) Art.foe(e, cam);
  for (const d of G.drops) if (d.t < 11 || d.t * 8 % 2 < 1) Art.drop(d, cam, G.t);
  if (h.hp > 0 && (h.inv <= 0 || G.mode === 'title' || h.t * 12 % 2 < 1.3)) Art.hero(h, cam, h.gem);
  for (const s of G.shots) Art.shot(s, cam);
  for (const b of G.bits) { ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(b.x - cam, b.y, b.r * (1 - b.t / b.life * .7), 0, 7); ctx.fill(); }
  ctx.setTransform(k, 0, 0, k, 0, 0);
  if (G.mode === 'title') return;
  if (G.banner > 0) { text(`ด่าน ${G.stage + 1}`, VW / 2, 100, 16, '#fff3dc'); text(L.name, VW / 2, 130, 27, '#ffd23f'); }
  if (G.boss && !G.boss.dead) { const w = 220, x = (VW - w) / 2; ctx.fillStyle = LINE; ctx.fillRect(x - 2, 250, w + 4, 11); ctx.fillStyle = G.boss.rage ? '#ffb13b' : '#ff6f61'; ctx.fillRect(x, 252, w * Math.max(0, G.boss.hp / G.boss.max), 7); text(BOSS[G.L.boss], VW / 2, 244, 12, '#fff3dc'); }
}
const BOSS = { trilo: 'ไตรโลไบต์ยักษ์', cycad: 'ปรงแม่พันธุ์', ammon: 'ราชาแอมโมไนต์' };
let hudKey = '';
function hud() {
  const h = G.h, key = [h.hp, G.lives, h.gem, G.score, G.mode, save.easy].join(); if (key === hudKey) return; hudKey = key;
  $('hud').hidden = G.mode === 'title';
  $('hearts').textContent = '♥'.repeat(Math.max(0, h.hp)) + '♡'.repeat(maxHp() - Math.max(0, h.hp));
  $('hearts').setAttribute('aria-label', `พลังชีวิต ${h.hp} จาก ${maxHp()}`);
  $('lives').textContent = `ชีวิต ${G.lives}`; $('gem').textContent = GEMS[h.gem].name; $('gem').style.color = GEMS[h.gem].c; $('score').textContent = G.score.toLocaleString('en');
}

/* ---------- เมนู ---------- */
function menu(html, acts) {
  const m = $('menu'); m.innerHTML = html; m.hidden = false; clearInput();
  m.onclick = e => { const b = e.target.closest('button'); if (b) acts[b.dataset.a]?.(+b.dataset.n || 0); };
  setTimeout(() => m.querySelector('.go')?.focus({ preventScroll: true }), G.mode === 'title' ? 0 : 500);
}
const btn = (a, label, cls = '', extra = '') => `<button data-a="${a}" class="${cls}" ${extra}>${label}</button>`;
function title() {
  G.mode = 'title'; Sound.stop(); load(0); G.h.x = 400; G.h.ax = .7071; G.h.ay = -.7071; G.h.ground = true;
  G.cam = 60; spawn('fly', 515, 90); spawn('crawl', 480); spawn('hop', 440, 136);
  const draw = () => menu(`<h1>รอยแยกแพนเจีย</h1><p>วิ่ง กระโดด และยิงผลึกฝ่าสัตว์ดึกดำบรรพ์บนมหาทวีป ${LEVELS.length} ด่าน ${LEVELS.length} บอส</p>
   <div class="row">${btn('go', save.open ? 'เล่นตั้งแต่ด่านแรก' : 'เริ่มเล่น', 'go')}</div>
   ${save.open ? `<div class="row">${LEVELS.slice(1, save.open + 1).map((l, i) => btn('at', `ด่าน ${i + 2}`, '', `data-n="${i + 1}"`)).join('')}</div>` : ''}
   <div class="row">${btn('easy', 'ง่าย 8 หัวใจ', '', `aria-pressed="${save.easy}"`)}${btn('norm', 'ปกติ 4 หัวใจ', '', `aria-pressed="${!save.easy}"`)}</div>
   <p style="margin:14px 0 0">${touch() ? 'วงกลมซ้ายเดินและเล็ง ปุ่มขวายิงและกระโดด' : '<kbd>ลูกศร</kbd> เดินและเล็ง <kbd>J</kbd> ยิง <kbd>K</kbd> กระโดด <kbd>L</kbd> ค้าง ยืนเล็ง'}${save.hi ? `<br>คะแนนสูงสุด ${save.hi.toLocaleString('en')}` : ''}</p>`,
  { go: () => begin(0), at: begin, easy: () => { save.easy = true; persist(); draw(); }, norm: () => { save.easy = false; persist(); draw(); } });
  draw();
}
function begin(stage, keep) {
  const gem = keep && G.h.gem; if (!keep) { G.score = 0; G.lives = 3; }
  load(stage); if (gem) G.h.gem = gem; play(); Sound.music(G.L.root, false);
}
function play() { G.mode = 'play'; $('menu').hidden = true; document.activeElement?.blur(); clearInput(); last = 0; Sound.init(); }
function pause() {
  if (G.mode !== 'play') return; G.mode = 'pause'; Sound.stop();
  menu(`<h1>พักเกม</h1><p>ด่าน ${G.stage + 1} ${G.L.name}</p><div class="row">${btn('go', 'เล่นต่อ', 'go')}${btn('re', 'เริ่มด่านใหม่')}${btn('home', 'หน้าแรก')}</div>`, { go: resume, re: () => begin(G.stage), home: title });
}
function resume() { play(); Sound.music(undefined, G.arena); }
function record() { const best = G.score > save.hi; if (best) save.hi = G.score; persist(); return `<p>คะแนน ${G.score.toLocaleString('en')}${best ? ' สถิติใหม่' : ` สูงสุด ${save.hi.toLocaleString('en')}`}</p>`; }
function over() {
  G.mode = 'over'; Sound.stop();
  menu(`<h1>หมดชีวิตแล้ว</h1>${record()}<p>เล่นด่านนี้ใหม่ได้ทันที คะแนนจะเริ่มจากศูนย์</p><div class="row">${btn('go', 'ลองอีกครั้ง', 'go')}${btn('home', 'หน้าแรก')}</div>`, { go: () => begin(G.stage), home: title });
}
function cleared() {
  G.mode = 'clear'; G.clearT = 0; Sound.play('win'); G.score += G.h.hp * 500; const last = G.stage === LEVELS.length - 1;
  if (!last) save.open = Math.max(save.open, G.stage + 1);
  const rec = record();
  if (last) menu(`<h1>แพนเจียสงบแล้ว</h1><p>คุณปราบราชาแอมโมไนต์และสำรวจครบทุกด่าน</p>${rec}<div class="row">${btn('home', 'กลับหน้าแรก', 'go')}</div>`, { home: title });
  else menu(`<h1>ผ่านด่าน ${G.stage + 1}</h1><p>โบนัสหัวใจ ${(G.h.hp * 500).toLocaleString('en')}</p>${rec}<div class="row">${btn('go', `ไปด่าน ${G.stage + 2} ${LEVELS[G.stage + 1].name}`, 'go')}</div>`, { go: () => begin(G.stage + 1, true) });
}

/* ---------- ปุ่มบังคับ (ใช้ตำแหน่งปุ่ม จึงเล่นได้แม้แป้นเป็นภาษาไทย) ---------- */
const held = new Set();
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyJ: 'f', KeyZ: 'f', KeyK: 'j', KeyX: 'j', Space: 'j', KeyL: 'k', KeyC: 'k' };
function sync() { const on = a => [...held].some(c => MAP[c] === a); inp.x = on('r') - on('l'); inp.y = on('d') - on('u'); inp.fire = on('f'); inp.lock = on('k'); inp.jump = on('j'); }
function clearInput() { held.clear(); Object.assign(inp, { x: 0, y: 0, fire: false, jump: false, lock: false, press: 0 }); $('knob').style.transform = ''; document.querySelectorAll('#pad .on').forEach(b => b.classList.remove('on')); }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { if (G.mode === 'play') pause(); else if (G.mode === 'pause') resume(); return; }
  if (e.code === 'KeyM' && !e.repeat) return mute();
  if (G.mode !== 'play' || !MAP[e.code]) return;
  e.preventDefault(); if (e.repeat) return;
  if (document.body.classList.contains('touch')) { document.body.classList.remove('touch'); size(); }
  held.add(e.code); if (MAP[e.code] === 'j') inp.press = .11; sync();
});
addEventListener('keyup', e => { if (held.delete(e.code)) sync(); });
addEventListener('blur', () => { if (G.mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
const touch = () => document.body.classList.contains('touch');
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touch()) { document.body.classList.add('touch'); size(); } }, true);

const stick = $('stick');
function steer(e) {
  const r = stick.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy), m = r.width / 2;
  if (d < m * .22) { inp.x = inp.y = 0; } else { const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4; inp.x = Math.round(Math.cos(a)); inp.y = Math.round(Math.sin(a)); }
  const q = Math.min(1, m * .7 / (d || 1)); $('knob').style.transform = `translate(${dx * q}px,${dy * q}px)`;
}
stick.onpointerdown = e => { stick.setPointerCapture(e.pointerId); steer(e); };
stick.onpointermove = e => { if (stick.hasPointerCapture(e.pointerId)) steer(e); };
stick.onpointerup = stick.onpointercancel = () => { inp.x = inp.y = 0; $('knob').style.transform = ''; };
for (const [id, k] of [['bFire', 'fire'], ['bJump', 'jump']]) {
  const b = $(id); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); inp[k] = true; if (k === 'jump') inp.press = .11; b.classList.add('on'); };
  b.onpointerup = b.onpointercancel = () => { inp[k] = false; b.classList.remove('on'); };
}
$('pad').oncontextmenu = e => e.preventDefault();
$('bPause').onclick = () => G.mode === 'play' ? pause() : G.mode === 'pause' && resume();
function mute() { save.mute = !save.mute; persist(); showMute(); }
function showMute() { Sound.mute(save.mute); $('bMute').textContent = save.mute ? 'เปิดเสียง' : 'ปิดเสียง'; }
$('bMute').onclick = () => { mute(); $('bMute').blur(); };

/* ---------- วงรอบหลัก ---------- */
let last = 0, acc = 0;
function size() { const r = $('stage').getBoundingClientRect(); cv.width = Math.min(1920, Math.round(r.width * Math.min(2, devicePixelRatio || 1))) || VW; cv.height = Math.round(cv.width * VH / VW); }
function frame(now) {
  requestAnimationFrame(frame);
  acc = Math.min(.1, acc + (last ? (now - last) / 1000 : 0)); last = now;
  while (acc >= DT) { step(DT); acc -= DT; }
  render(); hud();
}
const sizeWatch = new ResizeObserver(size); sizeWatch.observe($('stage'));
window.rift = { G, inp, step, begin, load, render, LEVELS }; // สำหรับทดสอบ
showMute(); size(); title();
window.claude?.hot?.snapshot?.(() => ({ stage: G.stage, score: G.score, lives: G.lives, on: G.mode === 'play' || G.mode === 'pause' }));
window.claude?.hot?.ready?.(d => { if (d?.on && LEVELS[d.stage]) { G.score = d.score; G.lives = d.lives; load(d.stage); G.mode = 'play'; pause(); } });
requestAnimationFrame(frame);
}
