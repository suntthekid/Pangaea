'use strict';
// รัน: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('./logic.js');

const q = o => ({ id: 'q', ref: '1', text: 'คุณสมบัติ', mandatory: true, status: 'pass', need: '', have: '', evidence: 'ก', ...o });
const s = o => ({ id: 's', ref: '2', text: 'งาน', mandatory: true, status: 'full', evidence: 'น.1', ...o });
const c = (weight, score) => ({ id: 'c', ref: '', text: 'เกณฑ์', weight, score });
const mk = o => ({ info: { minTotal: '70' }, quals: [q()], scope: [s()], scores: [c('60', '80'), c('40', '90')], ...o });
const v = o => T.evaluate(mk(o)).verdict;

test('ครบทุกข้อจึงพร้อมยื่น และคะแนนถ่วงน้ำหนักถูกต้อง', () => {
  const r = T.evaluate(mk());
  assert.equal(r.verdict, 'ready');
  assert.equal(r.score.total, 84);
});
test('คุณสมบัติบังคับไม่ผ่านข้อเดียว คะแนนเต็มก็ยื่นไม่ได้', () => {
  assert.equal(v({ quals: [q(), q({ status: 'fail' })], scores: [c('100', '100')] }), 'block');
});
test('ข้อไม่บังคับไม่ขวางการยื่น', () => {
  assert.equal(v({ quals: [q(), q({ status: 'fail', mandatory: false })], scope: [s(), s({ status: '', mandatory: false })] }), 'ready');
});
test('ยังไม่ตรวจหรือไม่มีรายการ ห้ามสรุปว่าพร้อม', () => {
  assert.equal(v({ quals: [q({ status: '' })] }), 'todo');
  assert.equal(v({ quals: [] }), 'todo');
  assert.equal(v({ scope: [] }), 'todo');
});
test('ขอบเขตงานบังคับที่ตอบไม่ครบต้องแก้', () => {
  assert.equal(v({ scope: [s({ status: 'partial' })] }), 'fix');
  assert.equal(v({ scope: [s({ status: 'none' })] }), 'fix');
});
test('เกณฑ์ตัวเลขตัดสินแทนสถานะที่เลือก', () => {
  assert.equal(T.qualStatus(q({ need: '5,000,000', have: '๕,๐๐๐,๐๐๐', status: 'fail' })), 'pass');
  assert.equal(T.qualStatus(q({ need: '5000000', have: '4999999', status: 'pass' })), 'fail');
  assert.equal(T.qualStatus(q({ need: '5000000', have: '', status: 'pass' })), '');
  assert.equal(T.qualStatus(q({ need: '3 ปี', have: '5', status: 'pass' })), '');
});
test('คะแนน: น้ำหนักไม่ครบ ค่าว่าง เกินช่วง และต่ำกว่าเกณฑ์', () => {
  assert.equal(v({ scores: [c('60', '80')] }), 'todo');
  assert.equal(v({ scores: [c('100', '')] }), 'todo');
  assert.equal(v({ scores: [c('100', '120')] }), 'todo');
  assert.equal(v({ scores: [c('100', '69.99')] }), 'fix');
  assert.equal(v({ scores: [c('100', '70')] }), 'ready');
  assert.equal(v({ scores: [] }), 'ready');
  assert.equal(v({ scores: [c('33.3', '70'), c('33.3', '70'), c('33.4', '70')] }), 'ready');
});
test('วางจาก Excel: หัวตาราง เซลล์หลายบรรทัด และข้อไม่บังคับ', () => {
  const r = T.parseRows('quals', 'ข้อ TOR\tข้อกำหนด\tบังคับ\tขั้นต่ำ\tของเรา\r\n3.1\t"บรรทัดแรก\nบรรทัด ""สอง"""\tใช่\t5\t6\r\n3.2\tมี ISO\tไม่\r\n');
  assert.equal(r.length, 2);
  assert.equal(r[0].text, 'บรรทัดแรก\nบรรทัด "สอง"');
  assert.equal(r[0].need, '5');
  assert.equal(r[1].mandatory, false);
});
test('วางข้อความล้วน: แยกเลขข้อเฉพาะที่เป็นเลขข้อจริง', () => {
  const r = T.parseRows('scope', '3.1 จัดทำแผนงาน\n๔.๒) อบรม\n3 ปี ของประสบการณ์');
  assert.deepEqual(r.map(x => [x.ref, x.text]), [['3.1', 'จัดทำแผนงาน'], ['๔.๒)', 'อบรม'], ['', '3 ปี ของประสบการณ์']]);
});
test('ไฟล์สำรอง: ปฏิเสธไฟล์ผิดรูป และล้างค่าที่ไม่รู้จัก', () => {
  assert.equal(T.normalize({}), null);
  assert.equal(T.normalize(null), null);
  const p = T.normalize({ quals: [{ text: 'a', status: 'constructor' }, null], scope: [], scores: [] });
  assert.equal(p.quals.length, 1);
  assert.equal(p.quals[0].status, '');
  assert.equal(p.quals[0].mandatory, true);
});
test('CSV กันสูตรและเครื่องหมายคำพูด', () => {
  const out = T.toCSV(mk({ quals: [q({ text: '=1+1', evidence: 'ก "ข"' })] }));
  assert.ok(out.includes(`"'=1+1"`));
  assert.ok(out.includes('"ก ""ข"""'));
});
