'use strict';
// จุดเดียวที่รู้จักรูปแบบ API ของ Blacklistseller
// TODO: เอกสาร (https://api.blacklistseller.com/api-docs) ต้องล็อกอินก่อน จึงยังไม่ได้เขียน lookup
// เมื่อมีเอกสารแล้ว: เรียก API ด้วย key, คืน { found: boolean, count?: number } แล้วตั้ง ready เป็น true
// ถ้าคำตอบไม่ตรงรูปแบบที่รู้จักต้อง throw ห้ามคืน found: false
module.exports = {
  ready: false,
  async lookup(/* { number, type, key } */) { throw new Error('ยังไม่ได้ตั้งค่าการเรียก API'); },
};
