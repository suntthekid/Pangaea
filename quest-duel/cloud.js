// ห้องเล่นบน Supabase: ใครมีลิงก์ห้องก็อ่านและบันทึกในห้องนั้นได้ คีย์นี้เป็นคีย์สาธารณะ เปิดเผยได้
const Cloud = (() => {
  const URL_ = 'https://ovmmbyqxzwspchuktfmd.supabase.co', KEY = 'sb_publishable_8rqSCI2jqjxSX8VLp-OuWg_SiyvoS00', EVERY = 6000;
  const rpc = async (fn, body = {}) => {
    const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
    const t = await r.text(); let v = null; try { v = t ? JSON.parse(t) : null; } catch { }
    if (!r.ok) throw Object.assign(new Error(v?.message || 'HTTP ' + r.status), { code: v?.message === 'no_room' ? 'no_room' : 'unavailable' });
    return v;
  };
  // หน้าตาเดียวกับ db ของ Claude artifact เพื่อให้ app.js ใช้โค้ดชุดเดียว
  const open = (room, onState) => {
    let docs = null, rev = -1, writes = 0, busy = false, timer = 0; const subs = [];
    const snap = p => ({ exists: !!docs[p], data: () => docs[p] && structuredClone(docs[p]), metadata: { fromCache: false } });
    const list = c => ({ docs: Object.keys(docs).filter(p => p.startsWith(c + '/')).sort().reverse().map(p => ({ id: p.slice(c.length + 1), data: () => structuredClone(docs[p]) })), metadata: { fromCache: false } });
    const emit = s => s.f(s.p ? snap(s.p) : list(s.c)), sub = s => { subs.push(s); if (docs) emit(s); };
    const poll = async () => {
      if (busy) return; busy = true; clearTimeout(timer); const w = writes; let again = EVERY;
      try {
        const v = await rpc('quest_read', { p_room: room, p_rev: rev });
        if (!v) { onState('gone'); return; }
        if (w !== writes) again = 50; // มีการเขียนแทรกระหว่างอ่าน ผลนี้อาจเก่ากว่าที่เพิ่งบันทึก
        else if (v.docs) { const old = docs; docs = v.docs; rev = v.rev; const ch = p => !old || JSON.stringify(old[p]) !== JSON.stringify(docs[p]); subs.forEach(s => { if (s.p ? ch(s.p) : !old || [...new Set([...Object.keys(old), ...Object.keys(docs)])].some(p => p.startsWith(s.c + '/') && ch(p))) emit(s); }); }
        onState('ok');
      } catch { onState('lost'); } finally { busy = false; }
      if (!document.hidden) timer = setTimeout(poll, again);
    };
    const write = async (path, data) => { writes++; try { await rpc('quest_write', { p_room: room, p_path: path, p_data: data }); if (docs) { if (data) docs[path] = structuredClone(data); else delete docs[path]; } } finally { writes++; } };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); }); addEventListener('online', poll);
    const col = c => ({ orderBy: () => col(c), limit: () => col(c), onSnapshot: f => sub({ c, f }) });
    return { doc: p => ({ set: d => write(p, d), delete: () => write(p, null), onSnapshot: f => sub({ p, f }) }), collection: col, start: poll, latest: async p => (await rpc('quest_read', { p_room: room }))?.docs?.[p],
      claim: async (seat, data) => { writes++; try { return await rpc('quest_claim', { p_room: room, p_seat: seat, p_data: data }); } finally { writes++; poll(); } } };
  };
  return { create: () => rpc('quest_create_room'), open };
})();
