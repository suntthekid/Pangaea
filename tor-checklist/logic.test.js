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
  const r = T.parsePaste('quals', 'ข้อ TOR\tข้อกำหนด\tบังคับ\tขั้นต่ำ\tของเรา\r\n3.1\t"บรรทัดแรก\nบรรทัด ""สอง"""\tใช่\t5\t6\r\n3.2\tมี ISO\tไม่\r\n').rows;
  assert.equal(r.length, 2);
  assert.equal(r[0].text, 'บรรทัดแรก\nบรรทัด "สอง"');
  assert.equal(r[0].need, '5');
  assert.equal(r[1].mandatory, false);
});
test('วางข้อความล้วน: แยกเลขข้อเฉพาะที่เป็นเลขข้อจริง', () => {
  const r = T.parsePaste('scope', '3.1 จัดทำแผนงาน\n๔.๒) อบรม\n3 ปี ของประสบการณ์').rows;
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
test('วางตารางที่คอลัมน์ไม่ตรง ต้องเตือน ไม่เลื่อนค่าเงียบ', () => {
  const p = T.parsePaste('quals', '3.5\tผลงาน (บาท)\t5000000\t6200000\tหนังสือ');
  assert.deepEqual(p.warnings.map(w => w.key), ['mandatory', 'have']);
});
test('วางพร้อมหัวตาราง: จับคู่ตามชื่อ แม้ลำดับต่างและขาดบางคอลัมน์', () => {
  const p = T.parsePaste('quals', 'ลำดับ\tคุณสมบัติ\tขั้นต่ำ (บาท)\tของเรา\tผู้รับผิดชอบ\n3.5\tผลงาน\t5000000\t6200000\tก');
  assert.equal(p.rows.length, 1);
  assert.equal(p.rows[0].need, '5000000');
  assert.equal(p.rows[0].have, '6200000');
  assert.equal(p.rows[0].mandatory, true);
  assert.deepEqual(p.ignored, ['ผู้รับผิดชอบ']);
  assert.deepEqual(p.warnings, []);
});
test('แถวที่ไม่มีข้อความต้องแจ้งว่าไม่ถูกเพิ่ม', () => {
  const p = T.parsePaste('scope', '4.1\t\tใช่\n4.2\tงาน\tใช่');
  assert.equal(p.rows.length, 1);
  assert.equal(p.warnings.length, 1);
});
test('หน่วยในหัวตาราง: 3 ล้าน ต้องไม่กลายเป็น 3 แล้วตัดสินผ่านผิด', () => {
  const p = T.parsePaste('quals', 'ข้อ\tรายการ\tขั้นต่ำ (ล้านบาท)\n3.6\tทุนจดทะเบียน\t3');
  assert.equal(p.rows[0].need, '3,000,000');
  assert.equal(p.notes.length, 1);
  assert.equal(T.qualStatus({ ...p.rows[0], have: '2,000,000' }), 'fail');
  assert.equal(T.parsePaste('quals', 'รายการ\tขั้นต่ำ ร้อยล้านบาท\nก\t1.5').rows[0].need, '150,000,000');
});
test('หน่วยสองคอลัมน์ไม่ตรงกันต้องเตือน ตรงกันไม่เตือน', () => {
  const head = (a, b) => T.parsePaste('quals', `รายการ\t${a}\t${b}\nทุน\t5\t4`);
  assert.deepEqual(head('ขั้นต่ำ (ล้านบาท)', 'ของเรา').warnings.map(w => w.key), ['have']);
  assert.deepEqual(head('ขั้นต่ำ', 'ของเรา (ล้านบาท)').warnings.map(w => w.key), ['need']);
  const same = head('ขั้นต่ำ (ล้านบาท)', 'ของเรา (แสนบาท)');
  assert.deepEqual(same.warnings, []);
  assert.equal(T.qualStatus(same.rows[0]), 'fail');
});
test('หัวตารางแบบยาวและมีแถวชื่อเรื่องอยู่ด้านบน', () => {
  const p = T.parsePaste('quals', 'ตารางคุณสมบัติผู้ยื่น\t\nลำดับ\tคุณสมบัติของผู้ยื่นข้อเสนอ\n3.1\tเป็นนิติบุคคล');
  assert.deepEqual(p.rows.map(x => [x.ref, x.text]), [['3.1', 'เป็นนิติบุคคล']]);
  assert.equal(p.notes.length, 1);
  // ข้อมูลที่ขึ้นต้นด้วยคำเดียวกับหัวตารางต้องไม่ถูกตัดทิ้ง
  assert.equal(T.parsePaste('quals', '3.1\tคุณสมบัติตามกฎหมาย\tใช่').rows.length, 1);
});
