'use strict';
const STORE = 'tor-checklist.v1';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => n.toLocaleString('th-TH', { maximumFractionDigits: 2 });
const TONE = { pass: 'ok', fix: 'warn', fail: 'bad', full: 'ok', partial: 'warn', none: 'bad' };
const NAME = { quals: 'คุณสมบัติ', scope: 'ขอบเขตงาน', scores: 'คะแนน' };

// ตัวอย่างสมมติทั้งหมด ไม่ได้มาจาก TOR ฉบับจริง
const SAMPLE = {
  sample: true,
  info: { name: 'จ้างพัฒนาระบบฐานข้อมูลภูมิสารสนเทศ (ตัวอย่างสมมติ)', agency: 'หน่วยงานตัวอย่าง', bidder: 'บริษัทตัวอย่าง จำกัด', deadline: '', minTotal: '70' },
  quals: [
    { ref: '3.1', text: 'เป็นนิติบุคคลที่มีอาชีพรับจ้างงานที่ประกวดราคา', status: 'pass', evidence: 'หนังสือรับรองนิติบุคคล' },
    { ref: '3.2', text: 'ไม่เป็นบุคคลล้มละลาย และไม่อยู่ระหว่างเลิกกิจการ', status: 'pass', evidence: 'หนังสือรับรองตนเอง' },
    { ref: '3.3', text: 'ไม่ถูกแจ้งเวียนชื่อเป็นผู้ทิ้งงานของหน่วยงานรัฐ', status: 'pass', evidence: 'ผลค้นจากระบบ e-GP' },
    { ref: '3.4', text: 'ลงทะเบียนในระบบ e-GP แล้ว', status: 'fix', evidence: '' },
    { ref: '3.5', text: 'มีผลงานประเภทเดียวกันในสัญญาเดียว (บาท)', need: '5,000,000', have: '6,200,000', evidence: 'หนังสือรับรองผลงาน' },
    { ref: '3.6', text: 'มีทุนจดทะเบียนชำระแล้ว (บาท)', need: '3,000,000', have: '2,000,000', evidence: 'หนังสือรับรองนิติบุคคล' },
    { ref: '3.7', text: 'ได้รับรองมาตรฐาน ISO/IEC 27001', mandatory: false, status: '' },
  ],
  scope: [
    { ref: '4.1', text: 'จัดทำแผนการดำเนินงานและโครงสร้างทีมงาน', status: 'full', evidence: 'ข้อเสนอเทคนิค หน้า 12' },
    { ref: '4.2', text: 'ออกแบบและพัฒนาฐานข้อมูลภูมิสารสนเทศ', status: 'full', evidence: 'ข้อเสนอเทคนิค หน้า 18' },
    { ref: '4.3', text: 'เชื่อมโยงข้อมูลกับระบบเดิมของหน่วยงาน', status: 'partial', evidence: 'หน้า 25 ยังไม่ระบุวิธีเชื่อมต่อ' },
    { ref: '4.4', text: 'อบรมผู้ใช้งานและส่งมอบคู่มือ', status: '' },
  ],
  scores: [
    { ref: '7.1', text: 'ผลงานและประสบการณ์', weight: '30', score: '80' },
    { ref: '7.2', text: 'แนวทางและวิธีดำเนินงาน', weight: '40', score: '75' },
    { ref: '7.3', text: 'บุคลากรหลัก', weight: '30', score: '85' },
  ],
};
const BLANK = { info: { minTotal: '' }, quals: [], scope: [], scores: [] };

let state, tab = 'quals', saveFailed = false, undoState = null, toastTimer;
try { state = TOR.normalize(JSON.parse(localStorage.getItem(STORE))); } catch { /* ข้อมูลเดิมอ่านไม่ได้ */ }
state ||= TOR.normalize(SAMPLE);

function save() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); saveFailed = false; }
  catch {
    if (!saveFailed) toast('เบราว์เซอร์นี้บันทึกข้อมูลไม่ได้ ให้กดบันทึกไฟล์สำรองก่อนปิดหน้า');
    saveFailed = true;
  }
}
const find = id => TOR.TABS.flatMap(t => state[t]).find(r => r.id === id);
const inp = (r, k, label, extra = '') => `<label>${label}<input data-k="${k}" value="${esc(r[k])}" ${extra}></label>`;
const statusOf = (t, r) => (t === 'quals' ? TOR.qualStatus(r) : r.status);

function seg(t, r) {
  const auto = t === 'quals' && r.need.trim() !== '', cur = statusOf(t, r);
  const opts = Object.entries(t === 'quals' ? TOR.QUAL : TOR.SCOPE);
  return `<fieldset class="seg" ${auto ? 'disabled' : ''}><legend>ผลตรวจ</legend>${opts.map(([v, l]) =>
    `<label><input type="radio" name="s-${r.id}" value="${v}" ${cur === v ? 'checked' : ''}><span class="s-${TONE[v]}">${l}</span></label>`).join('')}</fieldset>
    ${auto ? '<p class="auto">ตัดสินจากตัวเลขให้อัตโนมัติ</p>' : ''}`;
}

function item(t, r) {
  const text = label => `<label>${label}<textarea data-k="text" rows="1">${esc(r.text)}</textarea></label>`;
  const del = `<button type="button" class="del" data-del aria-label="ลบข้อ ${esc(r.ref || r.text)}">ลบ</button>`;
  const ref = `<div class="ref">${inp(r, 'ref', 'ข้อ TOR')}</div>`;
  if (t === 'scores') return `<div class="item score" data-id="${r.id}">${ref}<div class="mid">${text('เกณฑ์')}</div>
    ${inp(r, 'weight', 'น้ำหนัก (%)', 'inputmode="decimal"')}${inp(r, 'score', 'คะแนน (0-100)', 'inputmode="decimal"')}<div class="got"></div>${del}</div>`;
  return `<div class="item is-${TONE[statusOf(t, r)] || 'new'}" data-id="${r.id}">${ref}
    <div class="mid">${text('ข้อกำหนด')}
      <div class="nums ${t}">${t === 'quals' ? `${inp(r, 'need', 'ตัวเลขขั้นต่ำ (ถ้ามี)', 'inputmode="decimal"')}${inp(r, 'have', 'ตัวเลขของเรา', 'inputmode="decimal"')}` : ''}
      ${inp(r, 'evidence', t === 'quals' ? 'หลักฐาน' : 'หน้าในข้อเสนอหรือหลักฐาน')}</div></div>
    <div class="side"><div class="segbox">${seg(t, r)}</div>
      <div class="row2"><label class="check"><input type="checkbox" data-k="mandatory" ${r.mandatory ? 'checked' : ''}>ข้อบังคับ</label>${del}</div></div></div>`;
}

const HELP = {
  quals: 'ข้อบังคับที่ไม่ผ่านแม้ข้อเดียวจะยื่นไม่ได้ ถ้าใส่ตัวเลขขั้นต่ำ ระบบจะเทียบกับตัวเลขของเราให้',
  scope: 'เทียบขอบเขตงานใน TOR กับข้อเสนอทีละข้อ ตอบบางส่วนนับครึ่งข้อ',
  scores: 'ประเมินคะแนนที่น่าจะได้ตามเกณฑ์ใน TOR ถ้า TOR ตัดสินด้วยราคาอย่างเดียว ให้เว้นหมวดนี้ว่าง',
};
const LEVELS = { block: 'ขาดคุณสมบัติ ยื่นไม่ได้', fix: 'ต้องแก้ก่อนยื่น', todo: 'ยังตรวจไม่ครบ', tip: 'ควรทำ แต่ไม่ขวางการยื่น' };

function renderPanel() {
  $('panel').setAttribute('aria-labelledby', `t-${tab}`);
  if (tab === 'issues') return renderIssues();
  const acts = '<div class="acts"><button type="button" class="main" data-paste>วางจาก Excel</button><button type="button" data-add>เพิ่มทีละข้อ</button></div>';
  const rows = state[tab];
  $('panel').innerHTML = rows.length
    ? `<div class="head"><p>${HELP[tab]}</p>${acts}</div>${rows.map(r => item(tab, r)).join('')}${tab === 'scores' ? '<p class="sum" id="sum"></p>' : ''}`
    : `<div class="head"><p>${HELP[tab]}</p></div><div class="empty"><p>ยังไม่มีรายการ${NAME[tab]} คัดลอกจากตาราง TOR มาวาง หรือเพิ่มทีละข้อ</p>${acts}</div>`;
}

function renderIssues() {
  const { issues } = TOR.evaluate(state);
  $('panel').innerHTML = Object.entries(LEVELS).map(([lv, title]) => {
    const list = issues.filter(i => i.level === lv);
    return list.length ? `<h2 class="group">${title} (${list.length})</h2><ul class="todo lv-${lv}">${list.map(i =>
      `<li><div><p><b>${NAME[i.tab]}${i.ref ? ` ข้อ ${esc(i.ref)}` : ''}</b> ${esc(i.text)}</p><p class="why">${esc(i.why)}</p></div>
       <button type="button" data-go="${i.tab}" data-target="${i.id || ''}">ไปที่ข้อนี้</button></li>`).join('')}</ul>` : '';
  }).join('') || '<div class="empty"><p>ไม่มีเรื่องค้าง ตรวจทานกับ TOR ฉบับจริงอีกครั้งก่อนยื่น</p></div>';
}

function verdictText(e) {
  const c = e.count, rest = [];
  if (e.verdict === 'block' && c.fix) rest.push(`ต้องแก้อีก ${c.fix} เรื่อง`);
  if (e.verdict !== 'todo' && c.todo) rest.push(`ยังตรวจไม่ครบ ${c.todo} เรื่อง`);
  const more = rest.length ? ` และ${rest.join(' ')}` : '';
  return {
    block: [`ยังยื่นไม่ได้\nขาดคุณสมบัติบังคับ ${c.block} ข้อ`, `คะแนนสูงแค่ไหนก็ชดเชยข้อนี้ไม่ได้${more}`],
    fix: [`ต้องแก้ ${c.fix} เรื่องก่อนยื่น`, `ยังไม่พบข้อที่ขาดคุณสมบัติ${rest.length ? ` แต่${rest.join(' ')}` : ''}`],
    todo: ['ยังสรุปไม่ได้', `เหลือ ${c.todo} เรื่องที่ต้องกรอกหรือตรวจให้ครบ`],
    ready: ['พร้อมยื่นตามข้อมูลที่กรอก', 'ข้อบังคับผ่านครบ ตรวจทานกับ TOR ฉบับจริงอีกครั้งก่อนยื่น'],
  }[e.verdict];
}
function scoreText(s) {
  if (!state.scores.length) return ['ไม่มี', 'ยังไม่ได้ใส่เกณฑ์คะแนน'];
  if (!s.complete) return ['รอข้อมูล', s.weight !== 100 ? `น้ำหนักรวม ${fmt(s.weight)} จาก 100` : 'กรอกคะแนนให้ครบทุกเกณฑ์'];
  return [fmt(s.total), s.min === null ? 'จาก 100 ยังไม่ได้ตั้งเกณฑ์ผ่าน' : `จาก 100 เกณฑ์ผ่าน ${fmt(s.min)}`];
}

function refresh() {
  const e = TOR.evaluate(state), [title, sub] = verdictText(e), [sc, scn] = scoreText(e.score);
  // ตั้งค่าเฉพาะเมื่อเปลี่ยน เพื่อไม่ให้โปรแกรมอ่านหน้าจออ่านซ้ำทุกครั้งที่พิมพ์
  const set = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
  set('vTitle', title); set('vSub', sub); set('fScore', sc); set('fScoreNote', scn);
  set('fQual', `${e.quals.pass} จาก ${e.quals.total} ข้อ`);
  set('fScope', e.scopePct === null ? 'ยังไม่มีรายการ' : `${e.scopePct}%`);
  set('infoName', state.info.name || 'ยังไม่ได้ตั้งชื่อ');
  $('sampleNote').hidden = !state.sample;
  for (const b of document.querySelectorAll('[data-tab]')) {
    const t = b.dataset.tab, on = t === tab;
    b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
    b.querySelector('span').textContent = t === 'issues' ? e.count.block + e.count.fix + e.count.todo : state[t].length;
  }
  if (tab === 'scores' && $('sum')) {
    for (const el of document.querySelectorAll('.item.score')) {
      const r = find(el.dataset.id), w = TOR.num(r.weight), x = TOR.num(r.score);
      el.querySelector('.got').innerHTML = `<small>ได้คะแนน</small>${w === null || x === null ? 'รอข้อมูล' : fmt(w * x / 100)}`;
    }
    $('sum').innerHTML = `<span>น้ำหนักรวม ${fmt(e.score.weight)} จาก 100</span><span>คะแนนรวม ${sc}</span>`;
  }
  save();
}
function renderAll() {
  for (const i of document.querySelectorAll('[data-info]')) i.value = state.info[i.dataset.info];
  renderPanel(); refresh();
}
function go(t, id) {
  tab = t; renderPanel(); refresh();
  const el = id && document.querySelector(`[data-id="${id}"]`);
  if (!el) return $(`t-${t}`).focus();
  el.scrollIntoView({ block: 'center' });
  el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600);
  el.querySelector('textarea').focus({ preventScroll: true });
}
function toast(msg, prev = null) {
  undoState = prev;
  $('toast').querySelector('span').textContent = msg;
  $('toast').querySelector('button').hidden = !prev;
  $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 8000);
}
const snapshot = () => structuredClone(state);

$('toast').querySelector('button').addEventListener('click', () => {
  if (undoState) { state = undoState; undoState = null; renderAll(); }
  $('toast').hidden = true;
});
document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
document.querySelector('.tabs').addEventListener('keydown', e => {
  const all = ['quals', 'scope', 'scores', 'issues'], d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (d) { e.preventDefault(); go(all[(all.indexOf(tab) + d + 4) % 4]); }
});
$('infoBox').addEventListener('input', e => { state.info[e.target.dataset.info] = e.target.value; refresh(); });

$('panel').addEventListener('input', e => {
  const el = e.target.closest('[data-id]'); if (!el) return;
  const r = find(el.dataset.id), k = e.target.dataset.k;
  if (e.target.type === 'radio') r.status = e.target.value;
  else if (k === 'mandatory') r.mandatory = e.target.checked;
  else if (k) r[k] = e.target.value;
  if (tab !== 'scores') {
    if (k === 'need' || k === 'have') el.querySelector('.segbox').innerHTML = seg(tab, r);
    el.className = `item is-${TONE[statusOf(tab, r)] || 'new'}`;
  }
  refresh();
});
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) return go(b.dataset.go, b.dataset.target);
  if ('paste' in b.dataset) return openPaste();
  if ('add' in b.dataset) {
    const r = Object.fromEntries(TOR.COLS[tab].map(k => [k, '']));
    Object.assign(r, { id: TOR.uid() }, tab === 'scores' ? {} : { mandatory: true, status: '' });
    state[tab].push(r); return go(tab, r.id);
  }
  if ('del' in b.dataset) {
    const prev = snapshot(), id = b.closest('[data-id]').dataset.id;
    state[tab] = state[tab].filter(r => r.id !== id);
    go(tab); toast('ลบรายการแล้ว', prev);
  }
});

let pasted = [];
function openPaste() {
  $('pTitle').textContent = `วางรายการ${NAME[tab]}`;
  $('pCols').textContent = TOR.COLS[tab].map(k => TOR.HEAD[k]).join(' | ');
  $('pText').value = ''; preview(); $('paste').showModal(); $('pText').focus();
}
function preview() {
  pasted = TOR.parseRows(tab, $('pText').value);
  $('pAdd').disabled = !pasted.length;
  $('pAdd').textContent = pasted.length ? `เพิ่ม ${pasted.length} รายการ` : 'เพิ่มรายการ';
  $('pPreview').innerHTML = pasted.length
    ? `<b>อ่านได้ ${pasted.length} รายการ</b><ul>${pasted.slice(0, 5).map(r => `<li>${r.ref ? `ข้อ ${esc(r.ref)}: ` : ''}${esc(r.text)}${r.mandatory === false ? ' (ไม่บังคับ)' : ''}</li>`).join('')}</ul>${pasted.length > 5 ? `และอีก ${pasted.length - 5} รายการ` : ''}`
    : $('pText').value.trim() ? 'อ่านรายการไม่ได้ ตรวจว่าคอลัมน์ที่สองเป็นข้อความข้อกำหนด' : '';
}
$('pText').addEventListener('input', preview);
$('pAdd').addEventListener('click', () => {
  const prev = snapshot(), n = pasted.length;
  state[tab].push(...pasted.map(r => ({ ...r, id: TOR.uid() })));
  $('paste').close(); go(tab); toast(`เพิ่มแล้ว ${n} รายการ`, prev);
});

function download(name, data, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const fileName = ext => `${(state.info.name || 'tor-checklist').replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 60)}.${ext}`;
$('csv').addEventListener('click', () => download(fileName('csv'), TOR.toCSV(state), 'text/csv;charset=utf-8'));
$('backup').addEventListener('click', () => download(fileName('json'), JSON.stringify(state, null, 2), 'application/json'));
$('restore').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  const f = $('file').files[0]; $('file').value = ''; if (!f) return;
  let next = null;
  try { next = TOR.normalize(JSON.parse(await f.text())); } catch { /* แจ้งด้านล่าง */ }
  if (!next) return toast('เปิดไฟล์นี้ไม่ได้ ต้องเป็นไฟล์ .json ที่บันทึกจากหน้านี้');
  const prev = snapshot(); state = next; renderAll(); toast('เปิดไฟล์สำรองแล้ว', prev);
});
$('blank').addEventListener('click', () => {
  const prev = snapshot(); state = TOR.normalize(BLANK); tab = 'quals';
  renderAll(); $('infoBox').open = true; document.querySelector('[data-info=name]').focus();
  toast('เริ่ม TOR ใหม่แล้ว', prev);
});

// รายงานสำหรับพิมพ์ สร้างใหม่ทุกครั้งเพื่อให้ตรงกับข้อมูลล่าสุด
function buildReport() {
  const e = TOR.evaluate(state), [title, sub] = verdictText(e), [sc, scn] = scoreText(e.score), i = state.info;
  const table = (heads, rows) => `<table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const must = r => (r.mandatory ? 'บังคับ' : 'ไม่บังคับ');
  const date = i.deadline ? new Date(`${i.deadline}T00:00`).toLocaleDateString('th-TH', { dateStyle: 'long' }) : 'ไม่ได้ระบุ';
  $('report').innerHTML = `<h1>${esc(title)}</h1><p>${esc(sub)}</p>
    ${state.sample ? '<p><b>ข้อมูลตัวอย่างสมมติ</b></p>' : ''}
    <p>โครงการ: ${esc(i.name || 'ไม่ได้ระบุ')}</p><p>หน่วยงาน: ${esc(i.agency || 'ไม่ได้ระบุ')} ผู้ยื่น: ${esc(i.bidder || 'ไม่ได้ระบุ')} วันยื่น: ${date}</p>
    <p>คะแนนที่คาด: ${sc} (${scn}) คุณสมบัติบังคับผ่าน ${e.quals.pass} จาก ${e.quals.total} ข้อ</p>
    ${e.issues.length ? `<h2>สิ่งที่ต้องทำ</h2>${table(['ระดับ', 'หมวด', 'ข้อ', 'รายการ', 'เหตุผล'], Object.keys(LEVELS).flatMap(l => e.issues.filter(x => x.level === l)).map(x => [LEVELS[x.level], NAME[x.tab], x.ref, x.text, x.why]))}` : ''}
    <h2>คุณสมบัติ</h2>${table(['ข้อ', 'ข้อกำหนด', 'ประเภท', 'ขั้นต่ำ', 'ของเรา', 'ผล', 'หลักฐาน'], state.quals.map(r => [r.ref, r.text, must(r), r.need, r.have, TOR.QUAL[TOR.qualStatus(r)] || 'ยังไม่ตรวจ', r.evidence]))}
    <h2>ขอบเขตงาน</h2>${table(['ข้อ', 'ข้อกำหนด', 'ประเภท', 'ผล', 'หลักฐาน'], state.scope.map(r => [r.ref, r.text, must(r), TOR.SCOPE[r.status] || 'ยังไม่ตรวจ', r.evidence]))}
    ${state.scores.length ? `<h2>คะแนน</h2>${table(['ข้อ', 'เกณฑ์', 'น้ำหนัก', 'คะแนน'], state.scores.map(r => [r.ref, r.text, r.weight, r.score]))}` : ''}`;
}
window.addEventListener('beforeprint', buildReport);
$('print').addEventListener('click', () => window.print());

renderAll();
