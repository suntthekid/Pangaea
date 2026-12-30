'use strict';
// ตรรกะล้วน ไม่แตะหน้าเว็บ: ใช้ได้ทั้งในเบราว์เซอร์ (window.ScamCore) และใน node --test
(function (root) {
  const THAI_DIGITS = '๐๑๒๓๔๕๖๗๘๙';
  const toArabic = s => String(s).replace(/[๐-๙]/g, d => THAI_DIGITS.indexOf(d));

  // หลักตรวจสอบของเลขประจำตัวประชาชนไทย
  function isCitizenId(d) {
    if (!/^[1-8]\d{12}$/.test(d)) return false;
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += +d[i] * (13 - i);
    return (11 - (sum % 11)) % 10 === +d[12];
  }

  // คืน { type, number, ambiguous?, overseas? }
  // type: mobile | landline | foreign | short | citizen | account | unknown
  function classify(raw) {
    const text = toArabic(raw).trim();
    const plus = /^\s*\(?\+/.test(text);
    let d = text.replace(/\D/g, '');
    if (!d) return { type: 'unknown', number: '' };

    // +697 / +698 คือเครื่องหมายที่ค่ายมือถือไทยใส่ให้สายที่โทรเข้าจากต่างประเทศ
    if (plus && /^69[78]/.test(d)) return { type: 'foreign', number: '+' + d, overseas: true };
    if (d.startsWith('0066')) d = '0' + d.slice(4).replace(/^0/, '');
    else if (plus && d.startsWith('66')) d = '0' + d.slice(2).replace(/^0/, '');
    else if (plus) return { type: d.length >= 8 && d.length <= 15 ? 'foreign' : 'unknown', number: '+' + d };
    else if (/^66[689]\d{8}$/.test(d)) d = '0' + d.slice(2);

    // เลขบัญชี 10 หลักที่ขึ้นต้นด้วย 06/08/09 หน้าตาเหมือนเบอร์มือถือทุกประการ
    if (/^0[689]\d{8}$/.test(d)) return { type: 'mobile', number: d, ambiguous: true };
    if (/^0[2-7]\d{7}$/.test(d)) return { type: 'landline', number: d };
    if (/^\d{3,5}$/.test(d)) return { type: 'short', number: d };
    if (isCitizenId(d)) return { type: 'citizen', number: d, ambiguous: true };
    if (/^\d{10,15}$/.test(d)) return { type: 'account', number: d };
    return { type: 'unknown', number: d };
  }

  // ดึงเลขที่น่าจะเป็นเบอร์หรือบัญชีออกจากข้อความแชต ตัดจำนวนเงินทิ้ง
  function extract(text) {
    const found = [];
    const add = raw => {
      const c = classify(raw);
      if (!['unknown', 'short'].includes(c.type) && !found.some(f => f.number === c.number)) found.push(c);
      return c;
    };
    const usable = raw => !['unknown', 'short'].includes(classify(raw).type);
    for (const run of toArabic(text).match(/\+?\d(?:[ \-.()]{0,2}\d)*/g) || []) {
      const parts = run.split(/ +/);
      if (parts.some(usable)) { parts.forEach(add); continue; }
      // เบอร์ที่เว้นวรรค เช่น "500 081 234 5678": หาเบอร์มือถือที่ซ่อนอยู่ก่อน
      let hit = false;
      for (let i = 0; i < parts.length && !hit; i++)
        for (let j = i + 2; j <= parts.length && !hit; j++) {
          const w = parts.slice(i, j).join(' ');
          if (classify(w).type === 'mobile') { add(w); hit = true; }
        }
      if (!hit) add(run);
    }
    return found;
  }

  function format(c) {
    const n = c.number;
    if (c.type === 'mobile') return n.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
    if (c.type === 'landline') return n.startsWith('02') ? n.replace(/(\d{2})(\d{3})(\d{4})/, '$1-$2-$3') : n.replace(/(\d{3})(\d{3})(\d{3})/, '$1-$2-$3');
    if (c.type === 'account' && n.length === 10) return n.replace(/(\d{3})(\d)(\d{5})(\d)/, '$1-$2-$3-$4');
    return n;
  }

  // กฎหลัก: ไม่มีเส้นทางใดที่คืนคำว่า "ปลอดภัย"
  // input: { classified, sources: {id: 'found'|'clear'}, sourceCount, flags: [{level,text}], saved, flagsReviewed }
  function assess({ classified, sources = {}, sourceCount, flags = [], saved = null, flagsReviewed = false }) {
    const stop = [], warn = [];
    const results = Object.values(sources);
    const found = results.filter(r => r === 'found').length;
    const checked = results.filter(r => r === 'found' || r === 'clear').length;

    if (found) stop.push(`พบรายงานใน ${found} แหล่ง`);
    if (saved && saved.status === 'scam') stop.push('อยู่ในสมุดเตือนภัยของคุณ (มิจฉาชีพ)');
    if (saved && saved.status === 'suspect') warn.push('อยู่ในสมุดเตือนภัยของคุณ (น่าสงสัย)');
    for (const f of flags) (f.level === 'stop' ? stop : warn).push(f.text);
    if (classified.overseas) warn.push('เบอร์ขึ้นต้น +697 หรือ +698 คือสายที่โทรเข้ามาจากต่างประเทศ');
    else if (classified.type === 'foreign') warn.push('เป็นเบอร์ต่างประเทศ');

    if (stop.length) return { level: 'stop', reasons: [...stop, ...warn] };
    if (warn.length) return { level: 'warn', reasons: warn };
    const left = [];
    if (checked < sourceCount) left.push(`ยังไม่ได้เช็กอีก ${sourceCount - checked} แหล่ง`);
    if (!flagsReviewed) left.push('ยังไม่ได้ตอบคำถามเรื่องสถานการณ์');
    if (left.length) return { level: 'pending', reasons: left };
    return { level: 'none', reasons: [] };
  }

  const STATUSES = ['scam', 'suspect'];
  // ตรวจไฟล์นำเข้าก่อนใช้: รับเฉพาะเลขและฟิลด์ที่รู้จัก
  function cleanList(data) {
    if (!Array.isArray(data)) throw new Error('รูปแบบไฟล์ไม่ถูกต้อง');
    const out = new Map();
    for (const e of data.slice(0, 5000)) {
      if (!e || typeof e.number !== 'string' || !/^\+?\d{3,15}$/.test(e.number) || !STATUSES.includes(e.status)) continue;
      const t = typeof e.date === 'string' && !isNaN(Date.parse(e.date)) ? new Date(e.date) : new Date();
      out.set(e.number, { number: e.number, status: e.status, note: String(e.note ?? '').slice(0, 200), date: t.toISOString() });
    }
    return [...out.values()];
  }

  // รวมสองรายการ ถ้าเลขซ้ำให้คงระดับที่เตือนแรงกว่า
  function mergeList(mine, incoming) {
    const m = new Map(mine.map(e => [e.number, e]));
    for (const e of incoming) {
      const old = m.get(e.number);
      if (!old || (old.status === 'suspect' && e.status === 'scam')) m.set(e.number, e);
    }
    return [...m.values()];
  }

  const api = { classify, extract, format, assess, cleanList, mergeList, isCitizenId };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ScamCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
