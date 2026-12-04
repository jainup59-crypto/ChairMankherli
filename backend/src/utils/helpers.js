const crypto = require('crypto');
const { AuditLog } = require('../models');

const STATUSES = ['pending', 'in_progress', 'resolved', 'rejected', 'closed'];
const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

const STATUS_HI = {
  pending: 'लंबित',
  in_progress: 'कार्य प्रगति पर',
  resolved: 'समाधान हुआ',
  rejected: 'अस्वीकृत',
  closed: 'बंद',
};

/** Ticket number jaise: JS2612-7F3A9C  (year+month + random) */
function makeTicketNo() {
  const d = new Date();
  const ym = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}`;
  return `JS${ym}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function clean(v, max = 500) {
  if (v === undefined || v === null) return '';
  return String(v).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
}

function cleanMultiline(v, max = 3000) {
  if (v === undefined || v === null) return '';
  return String(v).replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').trim().slice(0, max);
}

const isMobile = (m) => /^[6-9]\d{9}$/.test(m);
const isEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 160;

function getIp(req) {
  return (req.ip || '').replace('::ffff:', '').slice(0, 64);
}

async function audit(req, action, details, adminId) {
  try {
    await AuditLog.create({
      admin_id: adminId || (req.admin ? req.admin.id : null),
      action,
      details: details ? JSON.stringify(details).slice(0, 2000) : null,
      ip: getIp(req),
    });
  } catch (e) {
    console.error('audit log failed', e.message);
  }
}

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (n) => new Date(Date.now() + n * DAY);
const IST_OFFSET = 330 * 60 * 1000;
/** Aaj (India time) ki shuruaat, `back` din pehle tak */
function istDayStart(back = 0) {
  const ist = new Date(Date.now() + IST_OFFSET);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - back) - IST_OFFSET);
}
/** "2026-12-04" -> us din ki India time me shuruaat / ant */
const istDate = (s, end = false) => new Date(`${s}T${end ? '23:59:59.999' : '00:00:00.000'}+05:30`);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Ward number ke hisaab se: 1, 2, 3 ... 10 (text nahi, number ki tarah) */
const sortWards = (rows) =>
  rows.sort(
    (a, b) =>
      (parseInt(a.ward_no, 10) || 0) - (parseInt(b.ward_no, 10) || 0) || String(a.ward_no).localeCompare(String(b.ward_no))
  );

/** Mobile number ko public me chhupane ke liye: 98XXXXXX10 */
const maskMobile = (m) => (m && m.length === 10 ? `${m.slice(0, 2)}XXXXXX${m.slice(8)}` : m);

module.exports = {
  STATUSES,
  PRIORITIES,
  STATUS_HI,
  makeTicketNo,
  clean,
  cleanMultiline,
  isMobile,
  isEmail,
  getIp,
  audit,
  maskMobile,
  DAY,
  daysFromNow,
  istDayStart,
  istDate,
  escapeRegex,
  sortWards,
};
