'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./core.js');
const type = s => C.classify(s).type, num = s => C.classify(s).number;

test('เบอร์มือถือทุกรูปแบบได้เลขเดียวกัน', () => {
  for (const s of ['081-234-5678', '+66 81 234 5678', '+66 (0)81 234 5678', '66812345678', '0066812345678', '๐๘๑๒๓๔๕๖๗๘'])
    assert.deepEqual([type(s), num(s)], ['mobile', '0812345678'], s);
});
test('แยกประเภทเลข', () => {
  assert.equal(type('02-123-4567'), 'landline');
  assert.equal(type('123-4-56789-0'), 'account');
  assert.equal(type('020123456789'), 'account');
  assert.equal(type('1441'), 'short');
  assert.equal(type('1234567'), 'unknown');
  assert.equal(type('1234567890123456'), 'unknown');
  assert.equal(type(''), 'unknown');
  assert.equal(C.classify('+697 1234567').overseas, true);
  assert.equal(type('+85512345678'), 'foreign');
});
test('เลข 10 หลักขึ้นต้น 08 แจ้งว่ากำกวม', () => assert.equal(C.classify('0812345678').ambiguous, true));
test('หลักตรวจสอบเลขประชาชน', () => {
  assert.equal(C.isCitizenId('1234567890121'), true);
  assert.equal(C.isCitizenId('1234567890122'), false);
});
test('ดึงเลขจากข้อความแชต', () => {
  const nums = s => C.extract(s).map(c => c.number);
  assert.deepEqual(nums('โอน 1,500 บาท กสิกร 123-4-56789-0 โทร 081 234 5678'), ['1234567890', '0812345678']);
  assert.deepEqual(nums('1234567890 500 บาท'), ['1234567890']);
  assert.deepEqual(nums('ยอด 500 081 234 5678'), ['0812345678']);
  assert.deepEqual(nums('สวัสดี ราคา 500 บาท'), []);
});
test('จัดรูปแบบ', () => {
  assert.equal(C.format(C.classify('1234567890')), '123-4-56789-0');
  assert.equal(C.format(C.classify('021234567')), '02-123-4567');
});
test('ระดับคำเตือน', () => {
  const base = { classified: C.classify('1234567890'), sourceCount: 3, flagsReviewed: true };
  const clear = { a: 'clear', b: 'clear', c: 'clear' };
  assert.equal(C.assess({ ...base }).level, 'pending');
  assert.equal(C.assess({ ...base, sources: { a: 'clear' } }).level, 'pending');
  assert.equal(C.assess({ ...base, sources: clear, flagsReviewed: false }).level, 'pending');
  assert.equal(C.assess({ ...base, sources: clear }).level, 'none');
  assert.equal(C.assess({ ...base, sources: { ...clear, a: 'found' } }).level, 'stop');
  assert.equal(C.assess({ ...base, sources: clear, flags: [{ level: 'stop', text: 'x' }] }).level, 'stop');
  assert.equal(C.assess({ ...base, sources: clear, flags: [{ level: 'warn', text: 'x' }] }).level, 'warn');
  assert.equal(C.assess({ ...base, sources: clear, saved: { status: 'scam' } }).level, 'stop');
  assert.equal(C.assess({ ...base, sources: clear, classified: C.classify('+6971234567') }).level, 'warn');
});
test('ไฟล์นำเข้าคัดของเสียทิ้ง', () => {
  assert.throws(() => C.cleanList({}));
  const r = C.cleanList([null, { number: '<img>', status: 'scam' }, { number: '0812345678', status: 'safe' }, { number: '0812345678', status: 'scam', note: 5, date: 'zz' }]);
  assert.equal(r.length, 1);
  assert.equal(r[0].note, '5');
});
test('รวมรายการแล้วคงระดับที่แรงกว่า', () => {
  const a = [{ number: '1', status: 'scam' }, { number: '2', status: 'suspect' }];
  const r = C.mergeList(a, [{ number: '1', status: 'suspect' }, { number: '2', status: 'scam' }, { number: '3', status: 'scam' }]);
  assert.deepEqual(r.map(e => e.status), ['scam', 'scam', 'scam']);
});
