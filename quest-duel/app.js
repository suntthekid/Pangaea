{
  let KEY = 'quest-duel-v1', ROOM = '', choosing = false;
  const SEATS = ['red', 'blue'], TH = { red: 'แดง', blue: 'น้ำเงิน' }, COL = { red: RED, blue: BLUE }, PASS = 500, OPEN = 5;
  const ITEMS = { clock: ['นาฬิกาเผื่อเวลา', 30, 'เวลาเพิ่ม 25% เหมาะกับปริศนาและเกมยิง'], star: ['ดาวนำโชค', 45, 'คะแนนรอบนั้นเพิ่ม 10%'], prank: ['โคลนป่วน', 40, 'ส่งโคลนไปบังจอรอบถัดไปของอีกฝ่าย'] };
  const RANK = ['มือใหม่หัดเล่น', 'นักสู้ข้างบ้าน', 'ขาประจำงานวัด', 'ตัวตึงประจำซอย', 'มือวางอันดับหนึ่ง', 'ยอดฝีมือ', 'เซียนร้อยด่าน', 'ตำนานหมู่บ้าน'];
  const other = s => s === 'red' ? 'blue' : 'red', esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), int = (v, m = 1e6) => Math.max(0, Math.min(m, Math.floor(Number(v) || 0)));
  let P = { red: null, blue: null }, seat = null, mode = 'wait', db = null, denied = false, late = false, pend = false, loaded = {}, sel = null, use = {}, ret = null;
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...this.get(), ...o })); } catch { } } };

  // ---------- ข้อมูลผู้เล่น: ทุกค่าเพิ่มอย่างเดียว จึงรวมจากหลายเครื่องได้โดยไม่ทับกัน ----------
  const norm = d => {
    if (!d || typeof d !== 'object' || !d.name) return null;
    const n = { name: String(d.name).slice(0, 16), look: int(d.look, 3), hat: HATS[d.hat] ? d.hat : 'none', u: int(d.u, 1e15), hats: (Array.isArray(d.hats) ? d.hats : []).filter(h => HATS[h]), buy: {}, used: {}, hit: int(d.hit), res: {} };
    for (const k in ITEMS) { n.buy[k] = int(d.buy?.[k]); n.used[k] = int(d.used?.[k]); }
    for (const k in d.res || {}) { const i = int(k, 101), r = d.res[k]; if (i >= 1 && i <= 100 && r) n.res[i] = { s: int(r.s, 1000), a: int(r.a), c: r.c ? 1 : 0 }; }
    return n;
  };
  const join = (x, y) => {
    if (!x || !y) return x || y; const n = structuredClone(x.u >= y.u ? x : y); n.hats = [...new Set([...x.hats, ...y.hats])]; n.hit = Math.max(x.hit, y.hit);
    for (const k in ITEMS) { n.buy[k] = Math.max(x.buy[k], y.buy[k]); n.used[k] = Math.max(x.used[k], y.used[k]); }
    for (const k of new Set([...Object.keys(x.res), ...Object.keys(y.res)])) { const a = x.res[k] || { s: 0, a: 0, c: 0 }, b = y.res[k] || { s: 0, a: 0, c: 0 }; n.res[k] = { s: Math.max(a.s, b.s), a: Math.max(a.a, b.a), c: a.c | b.c }; } return n;
  };
  const best = (s, n) => P[s]?.res[n]?.s ?? null, passed = (s, n) => (best(s, n) ?? 0) >= PASS, stars = v => v >= 880 ? 3 : v >= 700 ? 2 : v >= PASS ? 1 : 0;
  const state = n => {
    const t = LV[n - 1][4], r = best('red', n), b = best('blue', n);
    if (!t) return { t: '', r, b, own: r == null || b == null ? null : Math.max(r, b) < 1 ? null : r > b ? 'red' : b > r ? 'blue' : 'tie' };
    const done = t === 'sum' ? r != null && b != null && r + b >= SUM_TARGET : passed('red', n) && passed('blue', n) && (t !== 'clue' || P.red.res[n].c || P.blue.res[n].c); return { t, r, b, done: !!done };
  };
  const xp = s => { let x = 0, c = 0; for (const k in P[s]?.res || {}) { const v = P[s].res[k].s; x += Math.round(v / 10); c += stars(v) * 10; if (state(+k).done) { x += 100; c += 40; } } return { x, c, lv: Math.floor(Math.sqrt(x / 90)) + 1 }; };
  const spent = d => Object.keys(ITEMS).reduce((a, k) => a + d.buy[k] * ITEMS[k][1], 0) + d.hats.reduce((a, h) => a + HATS[h][1], 0), coins = s => Math.max(0, xp(s).c - spent(P[s])), have = (s, k) => Math.max(0, P[s].buy[k] - P[s].used[k]);
  const tally = () => { const c = { red: 0, blue: 0, tie: 0, green: 0, both: 0 }; for (let n = 1; n <= 100; n++) { const s = state(n); if (s.own) { c[s.own]++; c.both++; } if (s.done) c.green++; } return c; };
  const openZone = z => { for (let k = 0; k < z; k++) { let c = 0; for (let n = k * 10 + 1; n <= k * 10 + 10; n++) if (seat && passed(seat, n)) c++; if (c < OPEN) return false; } return true; };
  const code = n => { const r = rng(n * 7919); return Array.from({ length: 4 }, () => 1 + Math.floor(r() * 9)); };

  // ---------- บันทึก ----------
  let writing = false, dirty = false;
  const save = () => {
    P[seat].u = Date.now(); if (mode === 'local') { store.set({ red: P.red, blue: P.blue }); return render(); }
    pend = true; store.set({ mine: P[seat], mineSeat: seat, pend: true }); dirty = true; flush(); render();
  };
  const flush = async () => {
    if (writing || !dirty || !db) return; writing = true; dirty = false; const s = seat;
    try { if (ROOM) { const v = norm(await db.latest('players/' + s)); if (v && P[s]) P[s] = join(P[s], v); } // เผื่อคนเดียวกันเล่นอีกเครื่อง
      if (P[s]) await db.doc('players/' + s).set(structuredClone(P[s])); if (!dirty) { pend = false; store.set({ pend: false }); } denied = false; note(''); }
    catch (e) { if (e?.code === 'invalid_argument') { denied = true; note('บันทึกขึ้นเกมร่วมไม่ได้ ผลเก็บอยู่ในเครื่องนี้ กดรูปตัวละครมุมขวาบนเพื่อคัดลอกรหัสผลส่งให้อีกฝ่าย หรือให้เจ้าของเกมเชิญคุณเป็น Editor'); } else { dirty = true; note('ยังส่งผลขึ้นเกมร่วมไม่ได้ กำลังลองใหม่'); setTimeout(flush, 5000 + Math.random() * 3000); } }
    writing = false; if (dirty && !denied) setTimeout(flush, 400);
  };
  // ---------- ประวัติทุกรอบ (history/<ฝ่าย>) และแมตช์ที่จบแล้ว (seasons/<เวลา>) ----------
  let H = { red: [], blue: [] }, past = [], hBusy = false, hDirty = false;
  const rows = v => (Array.isArray(v) ? v : []).filter(x => x && LV[x.n - 1]).map(x => ({ n: int(x.n, 100), s: int(x.s, 1000), t: int(x.t, 1e15) }));
  const both = (a, b) => [...new Map([...a, ...b].map(x => [x.t + '-' + x.n, x])).values()].sort((x, y) => y.t - x.t).slice(0, 300);
  const season = d => d && { at: int(d.at, 1e15), red: String(d.red || '').slice(0, 16), blue: String(d.blue || '').slice(0, 16), w: [0, 1, 2].map(i => int(d.w?.[i], 100)) };
  const flushH = async () => { if (hBusy || !hDirty) return; hBusy = true; hDirty = false; let wait = 400; const s = seat; try { if (ROOM && s) H[s] = both(rows((await db.latest('history/' + s))?.rounds), H[s]); if (s && seat === s) await db.doc('history/' + s).set({ rounds: H[s].map(x => ({ ...x })) }); if (!hDirty) store.set({ hp: null }); } catch { if (ROOM) { hDirty = true; wait = 6000; } } hBusy = false; if (hDirty) setTimeout(flushH, wait); };
  const resend = () => { const v = store.get(); if (v.hp && v.hpSeat === seat) { H[seat] = both(rows(v.hp), H[seat]); hDirty = true; flushH(); } }; // รอบที่ยังส่งไม่ทันก่อนปิดหน้า
  const log = (n, s) => { H[seat] = both([{ n, s, t: Date.now() }], H[seat]); if (mode === 'local') store.set({ H }); else if (!denied) { store.set({ hp: H[seat].slice(0, 60), hpSeat: seat }); hDirty = true; flushH(); } };
  const archive = async () => { // เก็บผลก่อนล้าง พร้อมข้อมูลเต็มเผื่อต้องกู้คืน
    if (!SEATS.some(s => Object.keys(P[s]?.res || {}).length)) return; const c = tally(), d = { at: Date.now(), red: P.red?.name || '', blue: P.blue?.name || '', w: [c.red, c.blue, c.green], full: { red: P.red ? structuredClone(P.red) : null, blue: P.blue ? structuredClone(P.blue) : null } };
    if (mode === 'online') await db.doc('seasons/' + d.at).set(d); else { past = [season(d), ...past].slice(0, 20); store.set({ past: [d, ...(store.get().past || [])].slice(0, 20) }); }
  };
  const when = t => new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const stats = () => {
    const c = tally(), sum = (s, f) => Object.values(P[s]?.res || {}).reduce((a, x) => a + f(x), 0), R = [['ด่านที่ชนะ', s => c[s]], ['ด่านที่ผ่าน', s => sum(s, x => x.s >= PASS)], ['ได้สามดาว', s => sum(s, x => x.s >= 880)], ['คะแนนรวม', s => sum(s, x => x.s).toLocaleString()], ['รอบที่เล่น', s => sum(s, x => x.a)]];
    const all = SEATS.flatMap(s => H[s].map(x => ({ ...x, seat: s }))).sort((a, b) => b.t - a.t).slice(0, 15);
    show(`<h2>สมุดสถิติ</h2><table class="stat"><thead><tr><th></th>${SEATS.map(s => `<th class="${s}">${esc(who(s))}</th>`).join('')}</tr></thead><tbody>${R.map(([n, f]) => `<tr><th>${n}</th><td>${f('red')}</td><td>${f('blue')}</td></tr>`).join('')}</tbody></table>
      <h3>รอบล่าสุด</h3>${all.length ? `<ul class="hist">${all.map(x => `<li><b class="${x.seat}">${x.s}</b><span>${esc(who(x.seat))} ด่าน ${x.n} ${LV[x.n - 1][0]}<small>${when(x.t)}</small></span></li>`).join('')}</ul>` : '<p>เล่นจบด่านแรกแล้วจะเริ่มบันทึกที่นี่</p>'}
      <h3>แมตช์ที่ผ่านมา</h3>${past.length ? `<ul class="hist">${past.map(m => `<li><span>${esc(m.red || 'ฝ่ายแดง')} ${m.w[0]} ต่อ ${m.w[1]} ${esc(m.blue || 'ฝ่ายน้ำเงิน')}<small>${when(m.at)} ร่วมมือสำเร็จ ${m.w[2]} ด่าน</small></span></li>`).join('')}</ul>` : '<p>เมื่อเริ่มเกมใหม่ ผลของแมตช์นี้จะถูกเก็บไว้ที่นี่</p>'}`);
  };
  // ---------- ห้องบน Supabase (เฉพาะตอนเปิดเป็นเว็บ) ----------
  const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
  const roomIn = t => /#room=([0-9a-f]{24})(?![0-9a-f])/.exec(t)?.[1] || '', roomUrl = () => location.origin + location.pathname + '#room=' + ROOM;
  const recent = () => { const v = ls.get('quest-duel-rooms', []); return Array.isArray(v) ? v.filter(x => /^[0-9a-f]{24}$/.test(x?.id)) : []; };
  const gate = msg => {
    const L = recent(); if (mode === 'wait') { choosing = true; render(); }
    show(`<h2>แข่งกันสองคน คนละเครื่อง</h2><p>สร้างห้อง แล้วส่งลิงก์ให้อีกคน ไม่ต้องสมัครสมาชิก</p><button type="button" class="cta wide" id="mkroom">สร้างห้องใหม่</button><p class="err" id="err" role="alert">${esc(msg || '')}</p>
      ${L.length ? `<h3>ห้องที่เคยเล่น</h3><div class="rooms">${L.map(x => `<button type="button" data-room="${x.id}">${esc(x.names || 'ห้องที่ยังไม่มีคนเล่น')}</button>`).join('')}</div>` : ''}
      <h3>ได้ลิงก์ห้องมาแล้ว</h3><form id="enter"><label for="rl">วางลิงก์ที่อีกคนส่งมา</label><div class="row"><input id="rl" autocomplete="off"><button type="submit">เข้าห้อง</button></div></form>
      <h3>มีเครื่องเดียว</h3><div class="row"><button type="button" id="solo">เล่นสลับกันในเครื่องนี้</button></div>`);
  };
  const enter = id => { ls.set('quest-duel-last', id); history.replaceState(null, '', location.pathname + (id && id !== 'local' ? '#room=' + id : '')); location.reload(); };
  const goRoom = id => {
    ROOM = id; KEY = 'quest-duel-v1-' + id; ls.set('quest-duel-last', id); history.replaceState(null, '', '#room=' + id); let lost = false;
    const d = Cloud.open(id, st => {
      if (st === 'gone') { ls.set('quest-duel-rooms', recent().filter(x => x.id !== id)); ls.set('quest-duel-last', ''); history.replaceState(null, '', location.pathname); ROOM = ''; mode = 'wait'; seat = null; P = { red: null, blue: null }; return gate('ไม่พบห้องนี้ ตรวจว่าคัดลอกลิงก์มาครบ หรือสร้างห้องใหม่'); }
      if (st === 'lost') { lost = true; if (!pend) note('ติดต่อห้องไม่ได้ กำลังลองใหม่ เล่นต่อได้ ผลจะส่งให้เมื่อกลับมาเชื่อมต่อ'); } else if (lost) { lost = false; if (!pend) note(''); }
    });
    goOnline(d); d.start();
  };
  const remember = () => { const names = SEATS.map(s => P[s]?.name).filter(Boolean).join(' กับ '), L = recent(); if (L[0]?.id !== ROOM || L[0].names !== names) ls.set('quest-duel-rooms', [{ id: ROOM, names }, ...L.filter(x => x.id !== ROOM)].slice(0, 6)); };
  const note = s => { const e = $('#note'); e.textContent = s; e.hidden = !s; };
  const goLocal = () => { mode = 'local'; const s = store.get(); P.red = norm(s.red); P.blue = norm(s.blue); SEATS.forEach(k => { H[k] = rows(s.H?.[k]); }); past = (s.past || []).map(season).filter(Boolean); seat = SEATS.includes(s.seat) && P[s.seat] ? s.seat : null; note(''); render(); if (!seat && !location.hash.startsWith('#r=')) lobby(); fromHash(); };
  const goOnline = d => {
    db = d; mode = 'online'; const saved = store.get(); pend = !!saved.pend; const mine = pend ? norm(saved.mine) : null; const timer = setTimeout(() => { if (mode === 'online' && !(loaded.red && loaded.blue)) { late = true; note('ยังติดต่อที่เก็บผลไม่ได้ กำลังลองต่อ'); render(); } }, 10000);
    db.collection('history').onSnapshot(q => { const at = {}; q.docs.forEach(d => { at[d.id] = rows(d.data()?.rounds); }); SEATS.forEach(s => { H[s] = s === seat && (hBusy || hDirty) ? both(at[s] || [], H[s]) : at[s] || []; }); if (dlg.open && $('#dbody .stat')) { const y = dlg.scrollTop; stats(); dlg.scrollTop = y; } }, () => { });
    db.collection('seasons').orderBy('at', 'desc').limit(20).onSnapshot(q => { past = q.docs.map(d => season(d.data())).filter(Boolean); }, () => { });
    SEATS.forEach(s => db.doc('players/' + s).onSnapshot(snap => {
      if (!snap.exists && snap.metadata.fromCache) return; const first = !loaded[s]; let v = snap.exists ? norm(snap.data()) : null; if (first && mine && saved.mineSeat === s) { v = join(v, mine); }
      const own = s === seat; if (own && (pend || writing || dirty) && P[s]) v = join(v, P[s]); P[s] = v; loaded[s] = true;
      if (loaded.red && loaded.blue && !snap.metadata.fromCache) { clearTimeout(timer); if (late) { late = false; note(''); } }
      if (loaded.red && loaded.blue && !seat) { if (SEATS.includes(saved.seat) && P[saved.seat]) { seat = saved.seat; if (mine) { dirty = true; flush(); } resend(); } else if (!$('#dlg').open) lobby(); else if (ROOM && $('#dbody .seats')) lobby(); } else if (own && !v) { seat = null; store.set({ hp: null }); lobby(); }
      render();
    }, () => { note('การเชื่อมต่อหลุด โหลดหน้านี้ใหม่เพื่อเล่นต่อกับอีกฝ่าย'); }));
  };

  // ---------- หน้าหลัก ----------
  const who = s => P[s]?.name || 'ฝ่าย' + TH[s], dflt = { red: { look: 0, hat: 'none' }, blue: { look: 1, hat: 'none' } };
  const starRow = (v, s = 14) => [1, 2, 3].map(i => `<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><path d="M20 3L25 15 38 16 28 24 31 37 20 30 9 37 12 24 2 16 15 15Z" fill="${i <= stars(v) ? YELLOW : 'none'}" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>`).join('');
  let tugKey = '';
  const render = () => {
    const c = tally(), k = [P.red, P.blue].map(p => p ? p.look + p.hat : '-').join('|');
    if (k !== tugKey) { tugKey = k; $('#tug').innerHTML = tugSvg(P.red || dflt.red, P.blue || dflt.blue, 0); }
    const team = $('#tug .team'); team.style.transform = `translateX(${Math.max(-95, Math.min(95, (c.blue - c.red) * 7))}px)`;
    SEATS.forEach(s => { const e = $('#side-' + s), x = P[s] && xp(s); e.innerHTML = `<h2>${esc(who(s))}${s === seat ? ' <small>คุณ</small>' : ''}</h2><b class="n">${c[s]}</b><span>ด่านที่ชนะ</span><p>${x ? `เลเวล ${x.lv} ${RANK[Math.min(RANK.length - 1, Math.floor((x.lv - 1) / 1.4))]}` : 'ยังไม่มีคนเล่นฝั่งนี้'}</p>`; });
    $('#green b').textContent = `${c.green}/20`;
    const d = c.red - c.blue, l = d > 0 ? 'red' : 'blue'; let st = !P.red || !P.blue ? 'ชวนอีกคนเข้ามา แล้วเล่นคนละเวลาได้เลย ไม่ต้องออนไลน์พร้อมกัน' : d === 0 ? 'เชือกยังอยู่ตรงกลาง เล่นด่านเดียวกันให้ได้คะแนนมากกว่าเพื่อดึงเชือก' : `${who(l)} ดึงเชือกนำอยู่ ${Math.abs(d)} ด่าน`;
    if (c.both === 80 && c.green === 20) st = d ? `จบครบ 100 ด่าน ${who(l)} เป็นแชมป์` : 'จบครบ 100 ด่าน เสมอกัน เล่นซ้ำเพื่อแย่งด่านคืนได้'; $('#status').textContent = choosing ? 'สร้างห้องแล้วส่งลิงก์ให้อีกคน เล่นคนละเวลาได้' : mode === 'wait' ? 'กำลังเปิดเกม' : st;
    $('#me').innerHTML = seat ? `${avatar(P[seat], COL[seat], 34)}<span>${esc(P[seat].name)}</span>` : 'เลือกฝ่าย'; $('#coin').innerHTML = svg('coin', 26) + (seat ? coins(seat) : 0); $('#swap').hidden = WEB || mode !== 'local' || !seat;
    if (ROOM && loaded.red && loaded.blue) remember(); todo(); zones();
  };
  const go = n => `<button type="button" data-n="${n}"`;
  const todo = () => {
    const e = $('#todo'); if (!seat) { e.innerHTML = `<button class="cta" id="pick" type="button" ${mode === 'wait' && !late && !choosing ? 'disabled' : ''}>${choosing ? 'สร้างหรือเข้าห้อง' : 'เลือกฝ่ายแล้วเริ่มเล่น'}</button>${mode === 'wait' && late || mode === 'online' && late ? '<button type="button" id="solo">เล่นสองคนในเครื่องนี้แทน</button>' : ''}`; return; }
    const o = other(seat), L = []; let next = 0;
    for (let n = 1; n <= 100; n++) {
      if (!openZone(Math.floor((n - 1) / 10))) break; const s = state(n), m = best(seat, n), y = best(o, n); if (!next && !passed(seat, n)) next = n; if (L.length > 5) continue;
      if (s.t && !s.done && y != null) { if (s.t === 'clue' && passed(seat, n) && passed(o, n)) L.unshift([n, 'g', 'ได้รหัสครบสองครึ่งแล้ว ไปเปิดล็อก']); else if (s.t === 'sum' ? m == null || m <= y : passed(o, n) && !passed(seat, n)) L.unshift([n, 'g', `${esc(who(o))} ทำส่วนของเขาแล้ว รอคุณ`]); } else if (!s.t && y != null && y > (m ?? 0) && n !== next) L.push([n, o, m == null ? `${esc(who(o))} ทำไว้ ${y} มาโค่นเลย` : `แพ้อยู่ ${y - m} คะแนน`]);
    }
    e.innerHTML = (next ? `${go(next)} class="cta">${best(seat, next) == null ? 'เล่น' : 'แก้มือ'}ด่าน ${next} ${LV[next - 1][0]}</button>` : '') + '<button type="button" class="rnd">สุ่มด่านให้หน่อย</button><button type="button" class="book">สมุดสถิติ</button>' + L.slice(0, 4).map(([n, k, s]) => `${go(n)} class="job ${k}"><b>${n}</b><span>${LV[n - 1][0]}<small>${s}</small></span></button>`).join('') + sendBtn();
  };
  const sendBtn = () => ROOM ? (seat && !P[other(seat)] ? '<button type="button" id="send" class="send">ส่งลิงก์ห้องชวนเพื่อน</button>' : '') : WEB && mode === 'local' && seat ? `<button type="button" id="send" class="send">${P[other(seat)] ? 'ส่งลิงก์ผลให้ ' + esc(who(other(seat))) : 'ส่งลิงก์ชวนเพื่อนมาแข่ง'}</button>` : '';
  const zones = () => {
    const el = $('#zones'); if (!el.children.length) el.innerHTML = ZONES.map((z, i) => `<section class="zone" id="zone-${i + 1}" style="--sky:${z[1]};--soil:${z[2]}"><div class="in"><header><h2>${z[0]}</h2><p></p><div class="props">${z[3].map((n, k) => svg(n, k ? 58 : 92)).join('')}</div></header><div class="tiles">${LV.slice(i * 10, i * 10 + 10).map((l, k) => `${go(i * 10 + k + 1)}></button>`).join('')}</div></div></section>`).join('');
    [...el.children].forEach((sec, i) => {
      const open = openZone(i); sec.classList.toggle('shut', !open); let mine = 0;
      sec.querySelectorAll('.tiles button').forEach(b => {
        const n = +b.dataset.n, s = state(n), l = LV[n - 1]; if (seat && passed(seat, n)) mine++; let k = s.t ? 'coop' : '', say = s.t ? 'ด่านร่วมมือ' : 'ด่านแข่ง';
        if (s.t) { if (s.done) { k += ' done'; say += ' สำเร็จแล้ว'; } else { if (s.r != null) k += ' hr'; if (s.b != null) k += ' hb'; if (s.r != null || s.b != null) say += ' ทำไปแล้วบางส่วน'; } } else if (s.own) { k = 'own ' + s.own; say = s.own === 'tie' ? 'เสมอ' : `${who(s.own)} ชนะ`; } else if (s.r != null || s.b != null) { const w = s.r != null ? 'red' : 'blue'; k = 'one ' + w; say = `${who(w)} เล่นแล้ว`; }
        const m = seat ? best(seat, n) : null, h = `<b>${n}</b><span>${l[0]}</span><i>${m == null ? '' : starRow(m)}</i>`; if (b._h !== h) { b._h = h; b.innerHTML = h; } b.className = 'tile ' + k; b.setAttribute('aria-label', `ด่าน ${n} ${l[0]} ${say}`); b.disabled = !open;
      });
      $('header p', sec).textContent = open ? `คุณผ่านแล้ว ${mine} จาก 10 ด่าน` : `ผ่านโซนก่อนหน้าให้ครบ ${OPEN} ด่านเพื่อเปิด`;
    });
  };

  // ---------- กล่องโต้ตอบ ----------
  const dlg = $('#dlg'), show = (html, cls = '') => { dlg.className = cls; $('#dbody').innerHTML = html; if (!dlg.open) { ret = document.activeElement; dlg.showModal(); } dlg.scrollTop = 0; };
  dlg.addEventListener('close', () => { ret?.focus?.(); });
  const lobby = () => {
    if (choosing) return gate(); const t = SEATS.filter(s => P[s]);
    if (ROOM && !seat && t.length === 1) { signup(other(t[0])); $('#dbody h2').insertAdjacentHTML('afterend', `<p>${esc(who(t[0]))} รอแข่งกับคุณอยู่ คุณอยู่ฝ่าย${TH[other(t[0])]}</p>`); $('#join').insertAdjacentHTML('afterend', `<button type="button" class="same" data-seat="${t[0]}">ฉันคือ ${esc(who(t[0]))} เล่นต่อในเครื่องนี้</button>`); return; }
    show(`<h2>เลือกฝ่ายของคุณ</h2><p>คนละฝ่าย คนละเวลา แต่แย่งเชือกเส้นเดียวกัน</p><div class="seats">${SEATS.map(s => `<button type="button" class="seat ${s}" data-seat="${s}">${avatar(P[s] || dflt[s], '#fff', 92)}<b>${esc(P[s]?.name || 'ฝ่าย' + TH[s])}</b><span>${P[s] ? 'เล่นต่อ' : 'ที่ว่าง'}</span></button>`).join('')}</div>`);
  };
  let draft = { look: 0, name: '' };
  const signup = s => {
    draft = { look: dflt[s].look, name: draft.name, s }; show(`<h2>สร้างตัวละครฝ่าย${TH[s]}</h2><form id="join"><label for="nm">ชื่อที่อีกฝ่ายจะเห็น</label><input id="nm" maxlength="16" autocomplete="nickname" required value="${esc(draft.name)}"><div class="looks" role="group" aria-label="หน้าตา">${[0, 1, 2, 3].map(i => `<button type="button" data-look="${i}" aria-pressed="${i === draft.look}" aria-label="หน้าตาแบบที่ ${i + 1}">${avatar({ look: i, hat: 'none' }, COL[s], 60)}</button>`).join('')}</div><p class="err" id="err" role="alert"></p><button class="cta" type="submit">เข้าเกม</button></form>`);
  };
  const take = async s => { // ใช้ lease กันสองคนแย่งที่เดียวกัน
    const me = norm({ name: draft.name, look: draft.look, hat: 'none', u: Date.now() }), err = m => { $('#err').textContent = m; }; if (!me) return err('ใส่ชื่อก่อนเข้าเกม');
    if (ROOM) { const b = $('#join .cta'); b.disabled = true; try { if (!await db.claim(s, me)) { b.disabled = false; return err('มีคนเข้าฝ่ายนี้ไปแล้ว ปิดหน้าต่างนี้แล้วเลือกอีกฝ่าย'); } } catch { b.disabled = false; return err('ติดต่อห้องไม่ได้ กดเข้าเกมอีกครั้ง'); } }
    else if (mode === 'online') {
      try { const ref = db.doc('players/' + s), id = Math.random().toString(36).slice(2), r = await ref.acquire({ holder: id, ttlMs: 5000 }); if (!r.acquired) return err('มีคนกำลังเลือกฝ่ายนี้อยู่ รอสักครู่แล้วกดอีกครั้ง'); const now = await ref.get(); if (norm(now.data())) { P[s] = norm(now.data()); render(); return err(`${P[s].name} เข้าฝ่ายนี้ไปแล้ว เลือกอีกฝ่ายได้`); } }
      catch (e) { if (e?.code !== 'invalid_argument') return err('ติดต่อเกมร่วมไม่ได้ กดเข้าเกมอีกครั้ง'); }
    }
    P[s] = me; sit(s); save();
  };
  const sit = s => { seat = s; store.set({ seat: s }); dlg.close(); render(); };

  const HOWCO = { sum: `ด่านร่วม: รวมคะแนนดีที่สุดของสองคนให้ถึง ${SUM_TARGET}`, split: 'ด่านร่วม: แบ่งหน้าที่กัน ผ่านส่วนของตัวเองครบทั้งสองคนจึงสำเร็จ', clue: 'ด่านร่วม: ผ่านแล้วได้รหัสครึ่งหนึ่ง คุยกันแล้วเอามาเปิดล็อก' };
  const task = (n, s) => { const [, , eng, p, co] = LV[n - 1]; return co === 'split' ? { eng: p[s][0], p: p[s][1], role: p[s][2] } : { eng, p }; };
  const level = n => {
    if (!seat) return lobby(); if (!openZone(Math.floor((n - 1) / 10))) return; sel = n; use = {}; const l = LV[n - 1], s = state(n), o = other(seat), t = task(n, seat), m = best(seat, n), y = best(o, n), mud = P[o] && P[o].used.prank > P[seat].hit; let co = '';
    if (s.t === 'sum') { const sum = (s.r || 0) + (s.b || 0); co = `<div class="sum2"><i style="width:${(s.r || 0) / SUM_TARGET * 100}%"></i><i class="b" style="width:${Math.min(100 - (s.r || 0) / SUM_TARGET * 100, (s.b || 0) / SUM_TARGET * 100)}%"></i></div><p>${s.done ? 'สำเร็จแล้ว ' : ''}รวม ${sum} จากเป้า ${SUM_TARGET}</p>`; }
    if (s.t === 'split') co = `<ul class="roles">${SEATS.map(q => `<li class="${q}"><b>${esc(who(q))}</b> ${l[3][q][2]}<em>${passed(q, n) ? 'เสร็จแล้ว' : 'ยังไม่เสร็จ'}</em></li>`).join('')}</ul>`;
    if (s.t === 'clue') { const c = code(n), half = seat === 'red' ? [c[0], c[1], '?', '?'] : ['?', '?', c[2], c[3]]; co = `<div class="code">${(s.done ? c : passed(seat, n) ? half : ['?', '?', '?', '?']).map(x => `<b>${x}</b>`).join('')}</div>` + (s.done ? '<p>เปิดล็อกสำเร็จแล้ว</p>' : passed(seat, n) ? (passed(o, n) ? `<form id="unlock"><label for="cd">ถามอีกครึ่งจาก ${esc(who(o))} แล้วใส่รหัส 4 หลัก</label><div class="row"><input id="cd" inputmode="numeric" maxlength="4" autocomplete="off"><button class="cta" type="submit">เปิดล็อก</button></div><p class="err" id="err" role="alert"></p></form>` : `<p>นี่คือครึ่งของคุณ รอ ${esc(who(o))} เล่นให้ผ่านเพื่อเอาอีกครึ่ง</p>`) : ''); }
    show(`<div class="lv" style="--sky:${ZONES[Math.floor((n - 1) / 10)][1]}">${svg(lvIcon(n, seat), 96)}<div><h2>ด่าน ${n} ${l[0]}</h2><p>${l[1]}</p></div></div>${s.t ? `<p class="co">${HOWCO[s.t]}</p>${co}` : `<div class="vs"><div class="${seat}"><span>คุณ</span><b>${m ?? '–'}</b></div><div class="${o}"><span>${esc(who(o))}</span><b>${y ?? '–'}</b></div></div>`}
      <h3>${t.role ? 'หน้าที่ของคุณ: ' + t.role : 'วิธีเล่น'}</h3><p>${E[t.eng].how} ได้ ${PASS} คะแนนขึ้นไปถือว่าผ่าน เล่นซ้ำได้ไม่จำกัด โจทย์สุ่มใหม่ทุกรอบ และเก็บคะแนนที่ดีที่สุดไว้</p>${mud ? `<p class="mudnote">${svg('prank', 30)} ${esc(who(o))} ส่งโคลนมาป่วนรอบนี้</p>` : ''}
      <div class="items">${['clock', 'star'].filter(k => have(seat, k)).map(k => `<button type="button" data-use="${k}" aria-pressed="false">${svg(k, 30)}ใช้${ITEMS[k][0]} (มี ${have(seat, k)})</button>`).join('')}</div><button class="cta wide" id="start" type="button">${m == null ? 'เริ่มเล่น' : 'เล่นอีกครั้ง'}</button>`, 'level');
  };
  const ICON = { shoot: 'target', aim: 'target', whack: 'hammer', dash: 'shoe', run: 'shoe', math: 'pencil', quiz: 'bulb', pipes: 'bottle', lights: 'bulb', maze: 'star', order: 'pencil', steps: 'book', lock: 'lock', phone: 'phone', budget: 'basket', cash: 'coin', jugs: 'bottle', hanoi: 'plate', slide: 'key', path: 'rock', scale: 'basket', clock: 'clock', penalty: 'football', pong: 'pingpong', simon: 'heart' };
  const lvIcon = (n, s) => { const { eng, p } = task(n, s); return p.icon || p.ball || p.good?.[0] || (ICON[eng] === 'heart' ? p.icons[0] : ICON[eng]) || p.icons?.[0] || 'star'; };

  const start = () => {
    const n = sel, me = P[seat], o = other(seat), t = task(n, seat), z = ZONES[Math.floor((n - 1) / 10)], a = me.res[n]?.a || 0, mud = P[o] && P[o].used.prank > me.hit, flags = { ...use }; dlg.close();
    if (mud) me.hit++; for (const k in flags) if (flags[k]) me.used[k]++; const r = me.res[n] ||= { s: 0, a: 0, c: 0 }, fresh = a === 0; r.a = a + 1; save();
    $('#ltitle').textContent = `ด่าน ${n} ${LV[n - 1][0]}`; $('#play').hidden = false; document.body.classList.add('playing'); $('#play').style.setProperty('--sky', z[1]); $('#play').style.setProperty('--me', COL[seat]);
    Stage.play({ eng: t.eng, p: t.p, seed: crypto.getRandomValues(new Uint32Array(1))[0] | 0, me, col: COL[seat], zone: z, mud, more: flags.clock, end: s => { $('#play').hidden = true; document.body.classList.remove('playing'); if (s == null || !seat) return level(n); if (flags.star) s = Math.min(1000, Math.round(s * 1.1)); done(n, s, fresh); } });
  };
  const done = (n, s, fresh) => {
    if (!seat) return lobby();
    const before = state(n), old = fresh ? 0 : best(seat, n), o = other(seat), c0 = xp(seat), r = P[seat].res[n]; r.s = Math.max(r.s, s); save(); log(n, s); const st = state(n), c1 = xp(seat), y = best(o, n); Sound.play(s >= PASS ? 'win' : 'bad'); sel = n; let m;
    if (st.t) m = st.done ? (before.done ? 'ด่านร่วมนี้สำเร็จแล้ว' : 'ภารกิจร่วมสำเร็จ ทั้งคู่ได้โบนัส') : st.t === 'sum' ? `รวมกันได้ ${(st.r || 0) + (st.b || 0)} ขาดอีก ${SUM_TARGET - (st.r || 0) - (st.b || 0)}` : s < PASS && !passed(seat, n) ? `ต้องได้ ${PASS} คะแนนจึงจะผ่าน` : st.t === 'clue' ? (passed(o, n) ? 'ได้รหัสครึ่งหนึ่งแล้ว ไปเปิดล็อกกันเลย' : 'ได้รหัสครึ่งหนึ่งแล้ว รออีกฝ่าย') : `ส่วนของคุณเสร็จแล้ว รอ ${esc(who(o))}`;
    else m = y == null ? `ตั้งคะแนนไว้ให้ ${esc(who(o))} มาโค่นแล้ว` : r.s > y ? `ชนะ ${esc(who(o))} อยู่ ${r.s - y} คะแนน` : r.s === y ? 'คะแนนเท่ากันพอดี' : `ยังแพ้ ${esc(who(o))} อีก ${y - r.s} คะแนน`;
    let nx = 0; for (let i = 1; i < 100 && !nx; i++) { const k = (n - 1 + i) % 100 + 1; if (openZone(Math.floor((k - 1) / 10)) && !passed(seat, k)) nx = k; }
    show(`<div class="res ${seat}"><div class="big3">${starRow(s, 52)}</div><b class="score">${s}</b><p>${s >= PASS ? 'ผ่านด่าน' : 'ยังไม่ผ่าน ลองใหม่ได้ไม่จำกัด'}${old && s <= old ? ` คะแนนดีที่สุดของคุณคือ ${old}` : ''}</p></div><p class="m">${m}</p>${c1.c > c0.c || c1.lv > c0.lv ? `<p class="gain">${c1.c > c0.c ? svg('coin', 30) + ' ได้ ' + (c1.c - c0.c) + ' เหรียญ' : ''}${c1.lv > c0.lv ? ' ขึ้นเป็นเลเวล ' + c1.lv : ''}</p>` : ''}
      <div class="row"><button type="button" data-again="${n}">เล่นซ้ำ</button>${st.t === 'clue' && passed(seat, n) ? `<button type="button" data-n="${n}">ดูรหัส</button>` : ''}<button type="button" class="rnd">สุ่มด่าน</button>${nx ? `<button type="button" class="cta" data-n="${nx}">ไปด่าน ${nx}</button>` : ''}</div>${sendBtn()}<p class="err" id="err" role="status"></p>`, 'result');
  };
  const shop = () => {
    if (!seat) return lobby(); const c = coins(seat), me = P[seat];
    show(`<h2>ร้านค้าท้ายซอย</h2><p>มี ${c} เหรียญ ได้เพิ่มจากดาวและด่านร่วม</p><div class="shoplist">${Object.entries(ITEMS).map(([k, [n, p, d]]) => `<div>${svg(k, 48)}<span><b>${n}</b>${d}<small>มีอยู่ ${have(seat, k)} ชิ้น</small></span><span class="acts"><button type="button" data-buy="${k}" ${c < p ? 'disabled' : ''}>ซื้อ ${p}</button>${k === 'prank' ? `<button type="button" id="throw" ${have(seat, k) && P[other(seat)] ? '' : 'disabled'}>สาดเลย</button>` : ''}</span></div>`).join('')}</div><h3>หมวก</h3><div class="hats">${Object.entries(HATS).map(([k, [n, p]]) => { const own = k === 'none' || me.hats.includes(k); return `<button type="button" data-hat="${k}" aria-pressed="${me.hat === k}" ${!own && c < p ? 'disabled' : ''}>${avatar({ look: me.look, hat: k }, COL[seat], 58)}<b>${n}</b><small>${me.hat === k ? 'ใส่อยู่' : own ? 'ใส่' : p + ' เหรียญ'}</small></button>`; }).join('')}</div>`);
  };
  // ลิงก์ผล: เก็บข้อมูลทั้งสองฝ่าย เปิดในเบราว์เซอร์ไหนก็เล่นต่อได้ และรวมซ้ำกี่ครั้งก็ได้ผลเดิม
  const WEB = /^https?:$/.test(location.protocol) && !window.claude;
  const slim = d => d && { ...d, res: Array.from({ length: 100 }, (_, i) => { const x = d.res[i + 1]; return x ? [x.s, x.a, x.c].map(v => v.toString(36)).join('.') : ''; }).join(',') };
  const fat = d => { if (!d) return null; const res = {}; String(d.res || '').split(',').forEach((v, i) => { if (v) { const [a, b, c] = v.split('.').map(q => parseInt(q, 36)); res[i + 1] = { s: a, a: b, c }; } }); return norm({ ...d, res }); };
  const pack = () => 'QD2.' + btoa(unescape(encodeURIComponent(JSON.stringify({ seat, red: slim(P.red), blue: slim(P.blue) })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const link = () => ROOM ? roomUrl() : WEB ? location.origin + location.pathname + '#r=' + pack() : pack();
  const receive = text => { // คืนข้อความผิดพลาด หรือ '' เมื่อรับผลได้
    let v; try { v = JSON.parse(decodeURIComponent(escape(atob(/QD2\.([\w-]+)/.exec(text)[1].replace(/-/g, '+').replace(/_/g, '/'))))); v.red = fat(v.red); v.blue = fat(v.blue); if (!SEATS.includes(v.seat) || !v[v.seat]) throw 0; } catch { return 'อ่านผลไม่ได้ ตรวจว่าคัดลอกมาครบทั้งลิงก์'; }
    for (const s of SEATS) if (v[s] && P[s] && v[s].name !== P[s].name) return `ฝ่าย${TH[s]}ในเครื่องนี้คือ ${P[s].name} แต่ในลิงก์คือ ${v[s].name} จึงยังไม่รวมผล ให้คนหนึ่งเริ่มเกมใหม่ในตั้งค่า แล้วเปิดลิงก์ของอีกคน`;
    SEATS.forEach(s => { if (mode === 'local' || s !== seat) P[s] = join(P[s], v[s]); }); if (mode === 'local') store.set({ red: P.red, blue: P.blue });
    const o = seat && other(seat); if (mode === 'online' && !denied && o && v[o]) db.doc('players/' + o).set(structuredClone(P[o])).catch(() => note('รับผลแล้วแต่ยังบันทึกขึ้นเกมร่วมไม่ได้ วางรหัสอีกครั้ง'));
    if (!seat) { const me = other(v.seat); if (P[me]) { seat = me; store.set({ seat }); } else { render(); signup(me); $('#dbody h2').insertAdjacentHTML('afterend', `<p>${esc(v[v.seat].name)} ชวนคุณแข่ง คุณอยู่ฝ่าย${TH[me]}</p>`); return ''; } }
    render(); return '';
  };
  const share = async b => {
    const url = link(), say = m => { const e = $('#err'); if (e && dlg.open) e.textContent = m; else note(m); };
    if (WEB && navigator.share) { try { await navigator.share({ title: 'ศึกร้อยด่าน', text: ROOM ? `${P[seat].name} ชวนแข่ง ศึกร้อยด่าน` : `${P[seat].name} เล่นแล้ว ตาคุณ!`, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); say(WEB ? 'คัดลอกลิงก์แล้ว วางส่งในแชตได้เลย' : 'คัดลอกแล้ว'); } catch { settings(); $('#out').select(); say('คัดลอกอัตโนมัติไม่ได้ เลือกข้อความไว้ให้แล้ว กดคัดลอกเอง'); }
  };
  const fromHash = () => { const h = location.hash; if (!h.startsWith('#r=')) return; history.replaceState(null, '', location.pathname); const e = receive(h); note(e || (seat ? `รับผลล่าสุดแล้ว คุณเล่นเป็น ${P[seat].name} ฝ่าย${TH[seat]}` : '')); };
  const settings = () => {
    show(`<h2>ตั้งค่า</h2><p>${mode === 'online' && !denied ? 'ผลบันทึกในเกมร่วมอัตโนมัติ อีกฝ่ายเห็นได้เมื่อเปิดหน้านี้' : 'ผลเก็บอยู่ในเบราว์เซอร์เครื่องนี้ เล่นสลับกันในเครื่องเดียว หรือส่งผลไปอีกเครื่องด้านล่าง'}</p><div class="row"><button type="button" id="seatbtn">เปลี่ยนฝ่าย</button>${WEB && !ROOM ? '<button type="button" id="leave">เล่นคนละเครื่อง</button>' : ''}</div>
    ${ROOM ? `<h3>ลิงก์ห้องนี้</h3><p>ส่งให้อีกคน หรือเปิดในเครื่องอื่นของคุณเพื่อเล่นต่อ ใครมีลิงก์นี้ก็เข้าเล่นในห้องได้ จึงส่งเฉพาะคนที่จะเล่นด้วย</p><textarea id="out" readonly rows="2" aria-label="ลิงก์ห้อง">${link()}</textarea><div class="row"><button type="button" class="cta" id="copy">ส่งลิงก์ห้อง</button><button type="button" id="leave">ไปห้องอื่น</button></div>` : seat ? `<h3>ส่งผลให้อีกเครื่อง</h3><p>${WEB ? 'ส่งลิงก์นี้ทางแชต อีกฝ่ายเปิดแล้วคะแนนเข้าเอง' : 'คัดลอกรหัสนี้ส่งทางแชต แล้วให้อีกฝ่ายวางในช่องรับผล'}</p><textarea id="out" readonly rows="3" aria-label="ผลของคุณ">${link()}</textarea><div class="row"><button type="button" class="cta" id="copy">${WEB ? 'ส่งลิงก์ผล' : 'คัดลอกรหัสผล'}</button></div><h3>รับผลจากอีกฝ่าย</h3><textarea id="inp" rows="3" aria-label="วางลิงก์หรือรหัสผลของอีกฝ่าย"></textarea><div class="row"><button type="button" id="load">รับผล</button></div>` : ''}<p class="err" id="err" role="status"></p>
    <h3>เริ่มเกมใหม่ทั้งหมด</h3><p>ล้างคะแนนของทั้งสองฝ่ายแล้วเริ่มจากด่าน 1 ผลแมตช์นี้จะเก็บไว้ในสมุดสถิติ</p><div class="row"><button type="button" id="wipe" class="danger">เริ่มเกมใหม่</button></div>`);
  };

  // ---------- เหตุการณ์ ----------
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (b.classList.contains('book')) return stats();
    if (d.room) return enter(d.room);
    if (d.again) { sel = +d.again; use = {}; return start(); }
    if (b.classList.contains('rnd')) { const L = []; for (let n = 1; n <= 100; n++) if (n !== sel && openZone(Math.floor((n - 1) / 10))) L.push(n); return level(L[Math.floor(Math.random() * L.length)]); }
    if (d.n) return level(+d.n); if (d.seat) return P[d.seat] ? sit(d.seat) : signup(d.seat);
    if (d.look) { draft.look = +d.look; document.querySelectorAll('[data-look]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
    if (d.use) { use[d.use] = !use[d.use]; b.setAttribute('aria-pressed', use[d.use]); return; }
    if (d.buy) { if (coins(seat) >= ITEMS[d.buy][1]) { P[seat].buy[d.buy]++; save(); shop(); $(`[data-buy=${d.buy}]`)?.focus(); } return; }
    if (d.hat) { const me = P[seat]; if (d.hat !== 'none' && !me.hats.includes(d.hat)) { if (coins(seat) < HATS[d.hat][1]) return; me.hats.push(d.hat); } me.hat = d.hat; save(); shop(); return; }
    switch (b.id) {
      case 'pick': case 'me': case 'seatbtn': return b.id === 'me' && seat ? settings() : lobby(); case 'solo': if (WEB) return enter('local'); return goLocal();
      case 'leave': return gate();
      case 'mkroom': b.disabled = true; $('#err').textContent = 'กำลังสร้างห้อง'; try { return enter(await Cloud.create()); } catch { b.disabled = false; $('#err').textContent = 'สร้างห้องไม่ได้ ตรวจอินเทอร์เน็ตแล้วกดอีกครั้ง'; return; } case 'start': return start(); case 'coin': return shop(); case 'x': return dlg.close(); case 'quit': return Stage.cur?.quit();
      case 'throw': P[seat].used.prank++; save(); return shop();
      case 'swap': seat = other(seat); if (!P[seat]) { const s = seat; seat = other(s); return signup(s); } store.set({ seat }); return render();
      case 'snd': Sound.on = !Sound.on; ls.set('quest-duel-mute', !Sound.on); return snd();
      case 'copy': case 'send': return share();
      case 'load': { const e = receive($('#inp').value); if (seat || e) $('#err').textContent = e || 'รับผลแล้ว'; return; }
      case 'wipe': if (b.dataset.sure) { try { await archive(); if (mode === 'online') for (const s of SEATS) { await db.doc('players/' + s).delete(); await db.doc('history/' + s).delete(); } } catch { $('#err').textContent = 'ลบไม่สำเร็จ ลองอีกครั้ง'; return; } P = { red: null, blue: null }; H = { red: [], blue: [] }; seat = null; pend = dirty = hDirty = false; store.set({ H: null, hp: null, red: null, blue: null, mine: null, pend: false, seat: null }); render(); return lobby(); } b.dataset.sure = 1; b.textContent = 'กดอีกครั้งเพื่อยืนยัน'; return;
    }
  });
  document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'enter') { const id = roomIn($('#rl').value); if (id) enter(id); else $('#err').textContent = 'ลิงก์ห้องไม่ครบ คัดลอกมาใหม่ทั้งลิงก์'; } if (e.target.id === 'join') { draft.name = $('#nm').value.trim(); take(draft.s); } if (e.target.id === 'unlock') { const n = sel; if ($('#cd').value.trim() === code(n).join('')) { P[seat].res[n].c = 1; save(); Sound.play('win'); level(n); } else { Sound.play('bad'); $('#err').textContent = 'รหัสยังไม่ถูก ถามอีกฝ่ายดูอีกที'; } } });
  const snd = () => { $('#snd').innerHTML = svg(Sound.on ? 'speaker' : 'mute', 28); $('#snd').setAttribute('aria-label', Sound.on ? 'ปิดเสียง' : 'เปิดเสียง'); };
  Sound.on = !ls.get('quest-duel-mute', store.get().mute); snd(); render();
  if (window.claude?.use) { const t = setTimeout(() => { if (mode === 'wait') { late = true; note('กำลังเชื่อมเกมร่วม ใช้เวลานานกว่าปกติ'); render(); } }, 10000); window.claude.use('db').then(d => { clearTimeout(t); if (mode !== 'wait') return; late = false; note(''); d ? goOnline(d) : goLocal(); }, () => { if (mode === 'wait') goLocal(); }); }
  else if (WEB && !location.hash.startsWith('#r=')) { const id = roomIn(location.hash) || ls.get('quest-duel-last', ''); id === 'local' ? goLocal() : /^[0-9a-f]{24}$/.test(id) ? goRoom(id) : gate(location.hash.startsWith('#room=') ? 'ลิงก์ห้องไม่ครบ คัดลอกมาใหม่ทั้งลิงก์' : ''); }
  else goLocal();
  addEventListener('hashchange', () => { const id = roomIn(location.hash); if (WEB && id && id !== ROOM) return enter(id); if (mode === 'local') { dlg.close(); fromHash(); } });
  window.QD = { level, start, state, get P() { return P; } };
}
