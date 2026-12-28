'use strict';
// ตรรกะล้วน ไม่แตะหน้าจอ ใช้ร่วมกันระหว่างหน้าเว็บกับชุดทดสอบ
(function (root) {
  const QUAL = { pass: 'ผ่าน', fix: 'ต้องแก้', fail: 'ไม่ผ่าน' };
  const SCOPE = { full: 'ครบ', partial: 'บางส่วน', none: 'ไม่มี' };
  const TABS = ['quals', 'scope', 'scores'];

  // รับเลขไทย เครื่องหมายคั่นหลักพัน และช่องว่าง คืน null เมื่อไม่ใช่ตัวเลข
  function num(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    const s = String(v ?? '').replace(/[๐-๙]/g, d => '๐๑๒๓๔๕๖๗๘๙'.indexOf(d)).replace(/[,\s%]/g, '');
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
  }
  const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const filled = v => String(v ?? '').trim() !== '';

  // ถ้ามีเกณฑ์ตัวเลขขั้นต่ำ ให้ตัดสินจากตัวเลข ไม่ใช้ค่าที่เลือกเอง
  function qualStatus(q) {
    if (!filled(q.need)) return QUAL[q.status] ? q.status : '';
    const need = num(q.need), have = num(q.have);
    if (need === null || have === null) return '';
    return have >= need ? 'pass' : 'fail';
  }

  function scoring(p) {
    const rows = p.scores;
    const valid = v => v !== null && v >= 0 && v <= 100;
    const weight = round(rows.reduce((s, r) => s + (num(r.weight) ?? 0), 0));
    const missing = rows.filter(r => !valid(num(r.score)) || !valid(num(r.weight)));
    const complete = rows.length > 0 && !missing.length && weight === 100;
    const total = round(rows.reduce((s, r) => {
      const w = num(r.weight), x = num(r.score);
      return valid(w) && valid(x) ? s + w * x / 100 : s;
    }, 0));
    return { weight, missing, complete, total, min: num(p.info.minTotal) };
  }

  // ระดับ: block = ขาดคุณสมบัติ, fix = ต้องแก้, todo = ยังตรวจไม่ครบ, tip = ควรทำแต่ไม่ขวางการยื่น
  function issues(p) {
    const out = [];
    const add = (level, tab, r, why) => out.push({ level, tab, id: r?.id, ref: r?.ref || '', text: r?.text || '', why });
    const must = (r, level) => (r.mandatory ? level : 'tip');

    if (!p.quals.length) add('todo', 'quals', null, 'ยังไม่มีรายการคุณสมบัติจาก TOR');
    for (const q of p.quals) {
      const s = qualStatus(q), auto = filled(q.need);
      if (!filled(q.text)) add('todo', 'quals', q, 'ยังไม่ได้กรอกข้อความคุณสมบัติ');
      else if (s === 'fail') add(must(q, 'block'), 'quals', q, auto ? `มี ${q.have} ต่ำกว่าเกณฑ์ ${q.need}` : 'ไม่ผ่านคุณสมบัติ');
      else if (s === 'fix') add(must(q, 'fix'), 'quals', q, 'ต้องแก้หรือหาเอกสารเพิ่ม');
      else if (s === '') add(must(q, 'todo'), 'quals', q, auto ? 'กรอกตัวเลขเกณฑ์และตัวเลขของเราให้ครบ' : 'ยังไม่ได้ตรวจ');
      else if (!filled(q.evidence)) add('tip', 'quals', q, 'ผ่านแล้ว แต่ยังไม่ระบุหลักฐาน');
    }
    if (!p.scope.length) add('todo', 'scope', null, 'ยังไม่มีรายการขอบเขตงานจาก TOR');
    for (const r of p.scope) {
      if (!filled(r.text)) add('todo', 'scope', r, 'ยังไม่ได้กรอกข้อความขอบเขตงาน');
      else if (r.status === 'none') add(must(r, 'fix'), 'scope', r, 'ข้อเสนอยังไม่ตอบข้อนี้');
      else if (r.status === 'partial') add(must(r, 'fix'), 'scope', r, 'ข้อเสนอตอบเพียงบางส่วน');
      else if (r.status !== 'full') add(must(r, 'todo'), 'scope', r, 'ยังไม่ได้ตรวจ');
      else if (!filled(r.evidence)) add('tip', 'scope', r, 'ครบแล้ว แต่ยังไม่ระบุหน้าในข้อเสนอ');
    }
    // TOR ที่ตัดสินด้วยราคาอย่างเดียวไม่มีตารางคะแนน จึงไม่ถือว่าขาด
    if (p.scores.length) {
      const s = scoring(p);
      for (const r of s.missing) add('todo', 'scores', r, 'น้ำหนักและคะแนนต้องเป็นตัวเลข 0 ถึง 100');
      if (s.weight !== 100) add('todo', 'scores', null, `น้ำหนักรวมได้ ${s.weight} ต้องเป็น 100`);
      if (s.complete && s.min !== null && s.total < s.min) add('fix', 'scores', null, `คะแนนรวม ${s.total} ต่ำกว่าเกณฑ์ผ่าน ${s.min}`);
    }
    return out;
  }

  function evaluate(p) {
    const list = issues(p);
    const n = { block: 0, fix: 0, todo: 0, tip: 0 };
    for (const i of list) n[i.level]++;
    const verdict = n.block ? 'block' : n.fix ? 'fix' : n.todo ? 'todo' : 'ready';
    const must = p.quals.filter(q => q.mandatory);
    const pts = { full: 1, partial: 0.5 };
    return {
      verdict, count: n, issues: list, score: scoring(p),
      quals: { pass: must.filter(q => qualStatus(q) === 'pass').length, total: must.length },
      // ข้อที่ยังไม่ตรวจนับเป็นศูนย์ เพื่อไม่ให้ตัวเลขดูดีเกินจริง
      scopePct: p.scope.length ? Math.round(p.scope.reduce((s, r) => s + (pts[r.status] || 0), 0) / p.scope.length * 100) : null,
    };
  }

  // แยกข้อความที่คัดลอกจาก Excel (คั่นด้วยแท็บ) รองรับเซลล์ที่ขึ้นบรรทัดใหม่
  function parseTSV(text) {
    const s = String(text).replace(/\r\n?/g, '\n');
    const rows = [];
    let row = [], i = 0;
    while (i <= s.length) {
      const quoted = /^"((?:[^"]|"")*)"(?=\t|\n|$)/.exec(s.slice(i));
      let cell;
      if (quoted) { cell = quoted[1].replace(/""/g, '"'); i += quoted[0].length; }
      else { const m = /^[^\t\n]*/.exec(s.slice(i)); cell = m[0]; i += cell.length; }
      row.push(cell.trim());
      if (s[i] !== '\t') { rows.push(row); row = []; }
      i++;
    }
    return rows.filter(r => r.some(Boolean));
  }

  const COLS = {
    quals: ['ref', 'text', 'mandatory', 'need', 'have', 'evidence'],
    scope: ['ref', 'text', 'mandatory', 'evidence'],
    scores: ['ref', 'text', 'weight', 'score'],
  };
  const HEAD = { ref: 'ข้อ TOR', text: 'ข้อกำหนด', mandatory: 'บังคับ', need: 'ขั้นต่ำ', have: 'ของเรา', evidence: 'หลักฐาน', weight: 'น้ำหนัก', score: 'คะแนน' };
  // ชื่อหัวตารางที่พบบ่อย ใช้จับคู่คอลัมน์แทนการเดาจากลำดับ
  const ALIAS = {
    ref: ['ข้อtor', 'ข้อ', 'เลขข้อ', 'ข้อที่', 'ลำดับ', 'ลำดับที่', 'ที่'],
    text: ['ข้อกำหนด', 'คุณสมบัติ', 'รายการ', 'รายละเอียด', 'ขอบเขตงาน', 'เกณฑ์', 'เกณฑ์การพิจารณา', 'เกณฑ์การให้คะแนน'],
    mandatory: ['บังคับ', 'ข้อบังคับ', 'บังคับ/ไม่บังคับ'],
    need: ['ขั้นต่ำ', 'เกณฑ์ขั้นต่ำ', 'ตัวเลขขั้นต่ำ'],
    have: ['ของเรา', 'ตัวเลขของเรา', 'ของบริษัท'],
    evidence: ['หลักฐาน', 'เอกสาร', 'เอกสารหลักฐาน', 'หน้า', 'หน้าในข้อเสนอ', 'หน้าในข้อเสนอหรือหลักฐาน'],
    weight: ['น้ำหนัก', 'คะแนนเต็ม'],
    score: ['คะแนน', 'คะแนนที่คาด', 'คะแนนที่ได้'],
  };
  const NO = /^(ไม่|ไม่ใช่|ไม่บังคับ|no|n|false|0)$/i, YES = /^(|ใช่|บังคับ|yes|y|true|1)$/i;

  // หัวที่ขึ้นต้นด้วยคำเหล่านี้ เช่น "คุณสมบัติของผู้ยื่นข้อเสนอ" หรือ "ขั้นต่ำ ล้านบาท"
  const PREFIX = { need: ['ขั้นต่ำ', 'เกณฑ์ขั้นต่ำ'], have: ['ของเรา', 'ตัวเลขของเรา'], text: ['คุณสมบัติ', 'ข้อกำหนด', 'รายละเอียด', 'ขอบเขต', 'เกณฑ์'] };
  const SCALE = { สิบ: 10, ร้อย: 100, พัน: 1e3, หมื่น: 1e4, แสน: 1e5, ล้าน: 1e6 };
  // หน่วยในหัวตาราง เช่น "(ล้านบาท)" ถ้าทิ้งไป 3 ล้านจะกลายเป็น 3 และตัดสินผ่านผิด
  function headerUnit(cell) {
    const m = /(?:สิบ|ร้อย|พัน|หมื่น|แสน|ล้าน)+/.exec(cell);
    return m && { name: m[0], by: m[0].match(/สิบ|ร้อย|พัน|หมื่น|แสน|ล้าน/g).reduce((a, w) => a * SCALE[w], 1) };
  }

  function headerMap(tab, cells) {
    const keys = cells.map(c => {
      const n = c.replace(/\([^)]*\)|\s/g, '').toLowerCase(), cols = COLS[tab];
      return cols.find(k => ALIAS[k].includes(n))
        || ['need', 'have', 'text'].find(k => cols.includes(k) && PREFIX[k].some(p => n.startsWith(p))) || null;
    });
    const hits = new Set(keys.filter(Boolean));
    if (!hits.has('text') || (cells.filter(Boolean).length > 1 && hits.size < 2)) return null;
    return keys.map((k, i) => (keys.indexOf(k) === i ? k : null));
  }

  // คืนรายการพร้อมจุดที่น่าสงสัย เพื่อให้คนเห็นก่อนเพิ่มว่าค่าลงถูกช่องหรือไม่
  function parsePaste(tab, text) {
    let lines = parseTSV(text), keys = COLS[tab], ignored = [], map = null, skip = 0;
    const units = {}, notes = [], warnings = [], rows = [];
    // ตารางราชการมักมีแถวชื่อเรื่องอยู่เหนือหัวตาราง จึงหาหัวใน 3 แถวแรก
    for (let i = 0; i < Math.min(3, lines.length) && !map; i++) {
      const m = headerMap(tab, lines[i]);
      if (m && (i === 0 || m.filter(Boolean).length > 1)) { map = m; skip = i + 1; }
    }
    if (map) {
      const head = lines[skip - 1];
      ignored = head.filter((c, i) => c && !map[i]);
      if (skip > 1) notes.push(`ข้าม ${skip - 1} แถวที่อยู่เหนือหัวตาราง`);
      for (const k of ['need', 'have']) {
        const i = map.indexOf(k), u = i >= 0 ? headerUnit(head[i]) : null;
        if (u) { units[k] = u; notes.push(`คอลัมน์${HEAD[k]}ระบุหน่วย${u.name} แปลงเป็นจำนวนเต็มให้แล้ว ตรวจตัวเลขในตารางอีกครั้ง`); }
      }
      keys = map; lines = lines.slice(skip);
    }
    const mixed = map && map.includes('need') && map.includes('have') && !units.need !== !units.have;
    lines.forEach((cells, n) => {
      let ks = keys;
      if (!map && cells.length === 1) {
        // บรรทัดเดียวจาก Word หรือ PDF เช่น "3.1 เป็นนิติบุคคล" ต้องมีจุดหรือวงเล็บจึงนับเป็นเลขข้อ
        const m = /^((?:ข้อ\s*)?[\d๐-๙]+(?:\.[\d๐-๙]+)+[.)]?|(?:ข้อ\s*)?[\d๐-๙]+[.)])\s+(.+)$/s.exec(cells[0]);
        ks = ['ref', 'text']; cells = m ? [m[1], m[2]] : ['', cells[0]];
      }
      const o = Object.fromEntries(COLS[tab].map(k => [k, '']));
      ks.forEach((k, i) => { if (k) o[k] = cells[i] ?? ''; });
      const line = n + skip + 1, warn = (k, why) => warnings.push({ row: rows.length, key: k, msg: `แถว ${line}: ${why}` });
      if (!o.text) { warnings.push({ row: -1, key: 'text', msg: `แถว ${line}: ไม่มีข้อความข้อกำหนด จึงไม่ถูกเพิ่ม` }); return; }
      if (tab !== 'scores') {
        if (!NO.test(o.mandatory) && !YES.test(o.mandatory)) warn('mandatory', `ช่องบังคับต้องเป็น ใช่ หรือ ไม่ แต่พบ "${o.mandatory}"`);
        o.mandatory = !NO.test(o.mandatory); o.status = '';
      }
      for (const k of ['need', 'have', 'weight', 'score']) {
        if (o[k] && num(o[k]) === null) warn(k, `ช่อง${HEAD[k]}ต้องเป็นตัวเลขล้วน แต่พบ "${o[k]}"`);
      }
      if (mixed && o.need && o.have) warn(units.need ? 'have' : 'need', `หัวคอลัมน์${units.need ? HEAD.have : HEAD.need}ไม่ระบุหน่วย แต่อีกคอลัมน์เป็นหน่วย${(units.need || units.have).name} ตรวจว่าเป็นหน่วยเดียวกัน`);
      for (const k of Object.keys(units)) {
        const v = num(o[k]);
        if (v !== null) o[k] = round(v * units[k].by).toLocaleString('en-US');
      }
      rows.push(o);
    });
    return { rows, warnings, ignored, notes };
  }

  let seq = 0;
  const uid = () => `r${Date.now().toString(36)}${(seq++).toString(36)}`;

  // ปรับข้อมูลจากไฟล์สำรองหรือที่เก็บในเครื่องให้มีโครงครบและเป็นชนิดที่ถูกต้อง
  function normalize(d) {
    if (!d || typeof d !== 'object' || !TABS.every(t => Array.isArray(d[t]))) return null;
    const str = v => (v === null || v === undefined || typeof v === 'object' ? '' : String(v));
    const info = {};
    for (const k of ['name', 'agency', 'bidder', 'deadline', 'minTotal']) info[k] = str(d.info?.[k]);
    const p = { info, sample: d.sample === true, touched: d.touched === true };
    for (const t of TABS) {
      p[t] = d[t].filter(r => r && typeof r === 'object').map(r => {
        const o = { id: uid() };
        for (const k of COLS[t]) o[k] = str(r[k]);
        if (t !== 'scores') {
          o.mandatory = r.mandatory !== false;
          o.status = Object.hasOwn(t === 'quals' ? QUAL : SCOPE, r.status) ? r.status : '';
        }
        return o;
      });
    }
    return p;
  }

  function toCSV(p) {
    // เติม ' หน้าเซลล์ที่ Excel จะตีความเป็นสูตร
    const q = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
    const yes = r => (r.mandatory ? 'ใช่' : 'ไม่');
    const rows = [['หมวด', 'ข้อ TOR', 'ข้อกำหนด', 'บังคับ', 'ขั้นต่ำ', 'ของเรา', 'ผล', 'น้ำหนัก', 'คะแนน', 'หลักฐาน']];
    for (const r of p.quals) rows.push(['คุณสมบัติ', r.ref, r.text, yes(r), r.need, r.have, QUAL[qualStatus(r)] || 'ยังไม่ตรวจ', '', '', r.evidence]);
    for (const r of p.scope) rows.push(['ขอบเขตงาน', r.ref, r.text, yes(r), '', '', SCOPE[r.status] || 'ยังไม่ตรวจ', '', '', r.evidence]);
    for (const r of p.scores) rows.push(['คะแนน', r.ref, r.text, '', '', '', '', r.weight, r.score, '']);
    return '\uFEFF' + rows.map(r => r.map(q).join(',')).join('\r\n');
  }

  const api = { QUAL, SCOPE, TABS, COLS, HEAD, num, qualStatus, scoring, evaluate, parsePaste, normalize, toCSV, uid };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TOR = api;
})(globalThis);
