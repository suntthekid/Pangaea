'use strict';
const C = window.ScamCore;
const $ = id => document.getElementById(id);
const STORE = 'scamcheck.list';

// ค้นอัตโนมัติได้เฉพาะ Blacklistseller และเฉพาะเมื่อรันผ่าน server.js แหล่งอื่นเปิดเว็บให้เช็กเอง
let api = { ready: false, left: 0 };
const SOURCES = [
  { id: 'checkgon', name: 'เช็กก่อน', by: 'ตำรวจไซเบอร์ · บัญชีและเบอร์โทร', url: 'https://checkgon.go.th/' },
  { id: 'chaladohn', name: 'ฉลาดโอน', by: 'โครงการร่วมกับ กสทช. และตำรวจ · บัญชี พร้อมเพย์ ชื่อ', url: 'https://www.chaladohn.com/' },
  { id: 'blacklistseller', name: 'Blacklistseller', by: 'รายงานจากผู้เสียหาย · บัญชีและชื่อผู้ขาย', url: 'https://www.blacklistseller.com/report/report_search_page' },
];
const FLAGS = [
  { level: 'stop', text: 'อ้างเป็นตำรวจ ธนาคาร หรือหน่วยงานรัฐ แล้วให้โอนเงินไปตรวจสอบ' },
  { level: 'stop', text: 'ให้โอนก่อนจึงจะถอนเงิน กู้เงิน รับรางวัล หรือเริ่มงานได้' },
  { level: 'stop', text: 'ขอรหัส OTP ให้ติดตั้งแอปจากลิงก์ หรือให้แชร์หน้าจอ' },
  { level: 'stop', text: 'ชวนลงทุนโดยรับประกันกำไร' },
  { level: 'warn', text: 'ชื่อบัญชีไม่ตรงกับร้านหรือคนที่คุยด้วย' },
  { level: 'warn', text: 'เร่งให้รีบโอน หรือห้ามบอกคนอื่น' },
  { level: 'warn', text: 'ราคาถูกผิดปกติ หรือไม่ยอมให้เก็บเงินปลายทางหรือนัดรับ' },
  { level: 'warn', text: 'คนรู้จักทักมายืมเงิน แต่ยังไม่ได้โทรคุยยืนยันด้วยเบอร์เดิม' },
];
const BANKS = [
  ['กสิกรไทย', '02-888-8888', 'กด 001'], ['ไทยพาณิชย์', '02-777-7575', ''], ['กรุงศรีอยุธยา', '1572', 'กด 5'],
  ['กรุงเทพ', '02-645-5555', 'กด *3'], ['กรุงไทย', '02-111-1111', 'กด 108'], ['ทหารไทยธนชาต', '1428', 'กด 03'],
  ['ออมสิน', '1115', 'กด 6'], ['ซีไอเอ็มบี ไทย', '02-626-7777', 'กด 12'],
];
const TYPES = { mobile: 'เบอร์มือถือ', landline: 'เบอร์บ้านหรือสำนักงาน', foreign: 'เบอร์ต่างประเทศ', short: 'เบอร์สั้น', citizen: 'พร้อมเพย์ (เลขประชาชน)', account: 'เลขบัญชี' };
const VERDICTS = {
  stop: ['หยุด อย่าโอน', 'มีสัญญาณที่ตรงกับการหลอกลวง'],
  warn: ['ชะลอไว้ก่อน', 'มีจุดน่าสงสัย ยืนยันตัวตนผู้รับผ่านช่องทางอื่นก่อนโอน'],
  pending: ['ยังสรุปไม่ได้', 'ทำขั้นตอนด้านล่างให้ครบก่อนตัดสินใจ'],
  none: ['ไม่พบสัญญาณเตือน', 'แต่ไม่ได้แปลว่าปลอดภัย บัญชีใหม่อาจยังไม่มีใครแจ้ง ตรวจชื่อบัญชีบนหน้าจอยืนยันให้ตรงกับผู้รับก่อนกดโอน'],
};

function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
}

let list = [];
try { list = C.cleanList(JSON.parse(localStorage.getItem(STORE) || '[]')); } catch { /* ข้อมูลเสียหรือถูกปิดกั้น: เริ่มใหม่ */ }
function persist() {
  try { localStorage.setItem(STORE, JSON.stringify(list)); return true; } catch { return false; }
}

let cur = null; // { classified, sources }

function start(classified) {
  cur = { classified, sources: {} };
  $('picks').hidden = true;
  $('result').hidden = false;
  document.querySelectorAll('#flags input').forEach(i => { i.checked = false; });
  $('noFlags').checked = false;
  $('sNote').value = '';
  renderSources();
  update();
  $('verdict').focus({ preventScroll: true });
  $('verdict').scrollIntoView({ block: 'start' });
}

function update() {
  if (!cur) return;
  const c = cur.classified;
  const flags = [...document.querySelectorAll('#flags input:checked')].map(i => FLAGS[i.value]);
  const saved = list.find(e => e.number === c.number) || null;
  const r = C.assess({ classified: c, sources: cur.sources, sourceCount: SOURCES.length, flags, saved, flagsReviewed: flags.length > 0 || $('noFlags').checked });
  $('verdict').dataset.level = r.level;
  $('vType').textContent = TYPES[c.type];
  $('vNum').textContent = C.format(c);
  [$('vTitle').textContent, $('vText').textContent] = VERDICTS[r.level];
  const reasons = [...r.reasons];
  if (saved && saved.note) reasons.push(`ที่คุณจดไว้: ${saved.note}`);
  if (['landline', 'short', 'mobile'].includes(c.type) && r.level !== 'stop')
    reasons.push('เบอร์ที่โชว์ตอนโทรเข้าปลอมได้ ถ้าอ้างเป็นหน่วยงาน ให้วางสายแล้วโทรกลับเบอร์ทางการเอง');
  $('vReasons').replaceChildren(...reasons.map(t => el('li', { textContent: t })));
  $('swap').hidden = !c.ambiguous;
  $('swap').textContent = 'ที่จริงเป็นเลขบัญชี';
}

function renderSources() {
  $('sources').replaceChildren(...SOURCES.map(s => {
    const msg = el('span', { className: 'muted' });
    const open = el('a', { className: 'btn', href: s.url, target: '_blank', rel: 'noopener noreferrer', textContent: 'คัดลอกเลขและเปิดเว็บ' });
    open.addEventListener('click', () => {
      const n = cur.classified.number;
      const failed = () => { msg.textContent = `คัดลอกไม่ได้ พิมพ์เลขนี้เอง: ${n}`; };
      if (!navigator.clipboard) return failed();
      navigator.clipboard.writeText(n).then(() => { msg.textContent = 'คัดลอกแล้ว'; }, failed);
    });
    const opts = [['clear', 'ไม่พบ'], ['found', 'พบรายงาน']].map(([v, t]) => {
      const i = el('input', { type: 'radio', name: `src-${s.id}`, value: v });
      i.addEventListener('change', () => { cur.sources[s.id] = v; update(); });
      return el('label', { className: `opt ${v}` }, i, el('span', { textContent: t }));
    });
    if (s.id === 'blacklistseller' && api.ready && ['mobile', 'landline', 'citizen', 'account'].includes(cur.classified.type)) {
      const auto = el('button', { type: 'button', textContent: `ค้นอัตโนมัติ (วันนี้เหลือ ${api.left})`, disabled: !api.left });
      auto.addEventListener('click', () => autoCheck(s.id, auto, msg, opts));
      opts.unshift(auto);
    }
    return el('fieldset', { className: 'source' },
      el('legend', { textContent: s.name }), el('p', { className: 'muted', textContent: s.by }),
      el('div', { className: 'srow' }, open, ...opts), msg);
  }));
}

async function autoCheck(id, button, msg, opts) {
  const mine = cur; // ผู้ใช้อาจเปลี่ยนเลขระหว่างรอ
  const { number, type } = mine.classified;
  button.disabled = true;
  msg.textContent = 'กำลังส่งเลขไปค้นที่ Blacklistseller';
  try {
    const res = await fetch('api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ number, type }) });
    const r = await res.json();
    if (!res.ok || typeof r.found !== 'boolean') throw new Error(r.error || 'ค้นไม่สำเร็จ เช็กผ่านเว็บแทน');
    api.left = r.left;
    if (mine !== cur || mine.classified.type !== type) return;
    const v = r.found ? 'found' : 'clear';
    cur.sources[id] = v;
    opts.find(o => o.classList.contains(v)).querySelector('input').checked = true;
    msg.textContent = r.found ? `พบรายงาน${r.count ? ` ${r.count} รายการ` : ''}` : 'ไม่พบรายงานในฐานข้อมูลนี้';
    update();
  } catch (e) {
    msg.textContent = e instanceof TypeError || e instanceof SyntaxError ? 'ค้นไม่สำเร็จ เช็กผ่านเว็บแทน' : e.message;
  }
  button.textContent = `ค้นอัตโนมัติ (วันนี้เหลือ ${api.left})`;
  button.disabled = !api.left;
}

function renderList() {
  $('listEmpty').hidden = list.length > 0;
  $('export').hidden = !list.length;
  $('list').replaceChildren(...[...list].sort((a, b) => b.date.localeCompare(a.date)).map(e => {
    const shown = C.format(C.classify(e.number));
    const del = el('button', { type: 'button', className: 'link', textContent: 'ลบ' });
    del.setAttribute('aria-label', `ลบ ${shown}`);
    del.addEventListener('click', () => {
      if (!confirm(`ลบ ${shown} ออกจากสมุด?`)) return;
      list = list.filter(x => x.number !== e.number);
      saveAll('ลบแล้ว');
    });
    return el('li', {}, el('span', { className: `tag ${e.status}`, textContent: e.status === 'scam' ? 'มิจฉาชีพ' : 'น่าสงสัย' }),
      el('span', { className: 'grow' }, el('b', { textContent: shown }), el('small', { textContent: [e.note, new Date(e.date).toLocaleDateString('th-TH')].filter(Boolean).join(' · ') })), del);
  }));
}
function saveAll(msg) {
  $('listMsg').textContent = persist() ? msg : 'เบราว์เซอร์ไม่ยอมให้บันทึก รายการจะหายเมื่อปิดหน้านี้';
  renderList();
  update();
}

$('form').addEventListener('submit', ev => {
  ev.preventDefault();
  const text = $('q').value;
  const single = C.classify(text);
  const onlyNumber = !/[^\d๐-๙\s+().-]/.test(text);
  let hits = C.extract(text);
  if (!hits.length && onlyNumber && single.type === 'short') hits = [single];
  $('qErr').textContent = '';
  $('picks').hidden = true;
  $('result').hidden = true;
  cur = null;
  if (!hits.length) {
    $('qErr').textContent = text.trim() ? 'ไม่พบเลขบัญชี (10–15 หลัก) หรือเบอร์โทร ลองตรวจว่าพิมพ์ครบทุกหลัก' : 'ใส่เลขบัญชีหรือเบอร์โทรก่อน';
    $('q').focus();
    return;
  }
  if (hits.length === 1) return start(hits[0]);
  $('picks').replaceChildren(el('p', { textContent: `พบ ${hits.length} เลข เลือกเลขที่จะตรวจ` }), ...hits.map(h => {
    const b = el('button', { type: 'button', textContent: `${TYPES[h.type]} ${C.format(h)}` });
    b.addEventListener('click', () => start(h));
    return b;
  }));
  $('picks').hidden = false;
});
$('q').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('form').requestSubmit(); }
});
$('swap').addEventListener('click', () => { cur.classified = { type: 'account', number: cur.classified.number }; cur.sources = {}; renderSources(); update(); });

$('flags').append(...FLAGS.map((f, i) => {
  const box = el('input', { type: 'checkbox', value: i });
  box.addEventListener('change', () => { if (box.checked) $('noFlags').checked = false; update(); });
  return el('label', { className: 'check' }, box, el('span', { textContent: f.text }));
}));
$('noFlags').addEventListener('change', () => {
  if ($('noFlags').checked) document.querySelectorAll('#flags input').forEach(i => { i.checked = false; });
  update();
});

$('saveForm').addEventListener('submit', ev => {
  ev.preventDefault();
  const number = cur.classified.number;
  list = list.filter(e => e.number !== number);
  list.push({ number, status: $('sStatus').value, note: $('sNote').value.trim(), date: new Date().toISOString() });
  saveAll('บันทึกแล้ว');
});

$('export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' }));
  el('a', { href: url, download: 'scam-list.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$('importBtn').addEventListener('click', () => $('import').click());
$('import').addEventListener('change', async () => {
  const f = $('import').files[0];
  $('import').value = '';
  if (!f) return;
  try {
    const incoming = C.cleanList(JSON.parse(await f.text()));
    const before = list.length;
    list = C.mergeList(list, incoming);
    saveAll(`อ่านได้ ${incoming.length} เลข เพิ่มใหม่ ${list.length - before} เลข`);
  } catch { $('listMsg').textContent = 'อ่านไฟล์ไม่ได้ ต้องเป็นไฟล์ที่ส่งออกจากหน้านี้'; }
});

$('banks').append(...BANKS.map(([n, tel, ext]) =>
  el('li', {}, el('span', { textContent: n }), el('a', { href: `tel:${tel.replace(/-/g, '')}`, textContent: tel }), el('small', { textContent: ext }))));
renderList();

if (location.protocol.startsWith('http')) {
  fetch('api/status').then(r => (r.ok ? r.json() : null)).then(s => {
    if (!s || !s.ready) return;
    api = s;
    if (cur && !Object.keys(cur.sources).length) renderSources();
  }).catch(() => { /* เปิดแบบไม่มีเซิร์ฟเวอร์: ใช้เช็กเองตามเดิม */ });
}
