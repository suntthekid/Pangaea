'use strict';
// เซิร์ฟเวอร์ในเครื่อง: เก็บคีย์ไว้ฝั่งนี้และคุมโควตา ไม่ใช้แพ็กเกจภายนอก
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { classify } = require('./core.js');

const FILES = { '/': ['index.html', 'text/html'], '/index.html': ['index.html', 'text/html'], '/style.css': ['style.css', 'text/css'], '/core.js': ['core.js', 'text/javascript'], '/app.js': ['app.js', 'text/javascript'] };

function createServer({ provider, key, usageFile, dailyLimit = 20, port = 8080, now = () => new Date() }) {
  const cache = new Map(); // อยู่ในหน่วยความจำเท่านั้น ไม่เขียนเลขที่ค้นลงดิสก์
  const inflight = new Map();
  const today = () => now().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
  const used = () => {
    let u;
    try { u = JSON.parse(fs.readFileSync(usageFile, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return 0; throw e; }
    return u.day === today() ? u.count : 0;
  };
  const status = () => ({ ready: Boolean(key && provider.ready), left: Math.max(0, dailyLimit - used()) });

  async function query(c) {
    // นับก่อนเรียก เพราะคำขอที่ล้มเหลวก็อาจถูกหักเครดิต
    fs.writeFileSync(usageFile, JSON.stringify({ day: today(), count: used() + 1 }));
    const r = await provider.lookup({ number: c.number, type: c.type, key });
    if (!r || typeof r.found !== 'boolean') throw new Error('รูปแบบคำตอบไม่ถูกต้อง');
    const out = { found: r.found, count: Number.isInteger(r.count) ? r.count : null };
    cache.set(`${today()}|${c.type}|${c.number}`, out);
    return out;
  }

  return http.createServer(async (req, res) => {
    const json = (code, body) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };
    try {
      // กันเว็บอื่นแอบเรียกจนเครดิตหมด (CSRF และ DNS rebinding)
      const actual = req.socket.localPort || port;
      const hosts = [`localhost:${actual}`, `127.0.0.1:${actual}`];
      if (!hosts.includes(req.headers.host)) return json(403, { error: 'ไม่อนุญาต' });
      const url = new URL(req.url, 'http://localhost').pathname;

      if (req.method === 'GET' && url === '/api/status') return json(200, status());
      if (req.method === 'POST' && url === '/api/check') {
        if (req.headers.origin !== `http://${req.headers.host}` || !/^application\/json/.test(req.headers['content-type'] || '')) return json(403, { error: 'ไม่อนุญาต' });
        let body = '';
        for await (const chunk of req) { body += chunk; if (body.length > 1000) return json(413, { error: 'ข้อมูลยาวเกินไป' }); }
        let input;
        try { input = JSON.parse(body); } catch { return json(400, { error: 'ข้อมูลไม่ถูกต้อง' }); }
        const c = classify(String(input?.number ?? ''));
        if (input?.type === 'account' && /^\d{10,15}$/.test(c.number)) c.type = 'account';
        if (['unknown', 'short', 'foreign'].includes(c.type)) return json(400, { error: 'เลขนี้ค้นไม่ได้' });
        const s = status();
        if (!s.ready) return json(503, { error: 'ยังไม่ได้เชื่อม API' });
        const id = `${today()}|${c.type}|${c.number}`;
        if (cache.has(id)) return json(200, { ...cache.get(id), left: s.left });
        if (!inflight.has(id)) {
          if (!s.left) return json(429, { error: 'ใช้ครบโควตาวันนี้แล้ว เช็กผ่านเว็บแทน' });
          inflight.set(id, query(c).finally(() => inflight.delete(id)));
        }
        const r = await inflight.get(id);
        return json(200, { ...r, left: status().left });
      }
      if (req.method === 'GET' && FILES[url]) {
        const [file, type] = FILES[url];
        res.writeHead(200, { 'content-type': `${type}; charset=utf-8`, 'x-content-type-options': 'nosniff' });
        return res.end(fs.readFileSync(path.join(__dirname, file)));
      }
      json(404, { error: 'ไม่พบหน้า' });
    } catch (e) {
      console.error('check failed:', e.name); // ไม่บันทึกเลขหรือคีย์
      if (!res.headersSent) json(502, { error: 'ค้นไม่สำเร็จ ยังสรุปไม่ได้ เช็กผ่านเว็บแทน' });
    }
  });
}

module.exports = { createServer };
if (require.main === module) {
  const port = Number(process.env.PORT) || 8080;
  createServer({ provider: require('./blacklistseller.js'), key: process.env.BLACKLISTSELLER_API_KEY, usageFile: path.join(__dirname, '.usage.json'), port })
    .listen(port, '127.0.0.1', () => console.log(`เปิด http://localhost:${port}`));
}
