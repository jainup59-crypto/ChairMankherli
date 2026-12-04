const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const { Admin, Department, PasswordReset } = require('../models');
const { sendMail } = require('../utils/mailer');
const { signToken, requireAuth } = require('../middleware/auth');
const { clean, audit, getIp, isEmail } = require('../utils/helpers');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Bahut zyada login koshish. 15 minute baad try karein.' },
});

const MAX_FAILS = 5;
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 12);
const LOCK_MINUTES = 15;

router.post('/login', loginLimiter, async (req, res) => {
  const username = clean(req.body?.username, 60).toLowerCase();
  const password = String(req.body?.password || '');
  if (!username || !password) return res.status(400).json({ message: 'Username aur password likhein' });

  const admin = await Admin.findOne({ username }).lean();
  const fail = () => res.status(401).json({ message: 'Username ya password galat hai' });
  if (!admin) {
    await bcrypt.compare(password, DUMMY_HASH); // timing same rakhne ke liye
    return fail();
  }
  if (!admin.is_active) return res.status(403).json({ message: 'Account band hai. Chairman se sampark karein.' });
  if (admin.locked_until && new Date(admin.locked_until) > new Date()) {
    return res.status(423).json({ message: `Account ${LOCK_MINUTES} minute ke liye lock hai (galat password).` });
  }

  const ok = await bcrypt.compare(password, admin.password_hash);
  if (!ok) {
    const fails = admin.failed_logins + 1;
    await Admin.updateOne(
      { id: admin.id },
      {
        failed_logins: fails >= MAX_FAILS ? 0 : fails,
        locked_until: fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MINUTES * 60000) : null,
      }
    );
    await audit(req, 'login_failed', { username }, admin.id);
    return fail();
  }

  await Admin.updateOne({ id: admin.id }, { failed_logins: 0, locked_until: null, last_login: new Date() });
  await audit(req, 'login', { username }, admin.id);
  const dept = admin.department_id ? await Department.findOne({ id: admin.department_id }).lean() : null;

  res.json({
    token: signToken(admin),
    admin: {
      id: admin.id,
      name: admin.name,
      username: admin.username,
      email: admin.email,
      role: admin.role,
      department_id: admin.department_id,
      department: dept ? { name_hi: dept.name_hi, name_en: dept.name_en } : null,
    },
  });
});

router.get('/me', requireAuth, async (req, res) => {
  let department = null;
  if (req.admin.department_id) {
    department = await Department.findOne({ id: req.admin.department_id }, { _id: 0, id: 1, name_hi: 1, name_en: 1, icon: 1 }).lean();
  }
  const { token_version, is_active, ...admin } = req.admin;
  res.json({ admin: { ...admin, department } });
});

router.post('/change-password', requireAuth, async (req, res) => {
  const current = String(req.body?.current_password || '');
  const next = String(req.body?.new_password || '');
  if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) {
    return res.status(400).json({ message: 'Naya password kam se kam 8 akshar ka ho, jisme letter aur number dono hon' });
  }
  const a = await Admin.findOne({ id: req.admin.id }, { password_hash: 1 }).lean();
  if (!(await bcrypt.compare(current, a.password_hash))) {
    return res.status(400).json({ message: 'Purana password galat hai' });
  }
  const hash = await bcrypt.hash(next, 12);
  const fresh = await Admin.findOneAndUpdate(
    { id: req.admin.id },
    { password_hash: hash, $inc: { token_version: 1 } },
    { returnDocument: 'after' }
  ).lean();
  await audit(req, 'password_changed');
  res.json({ message: 'Password badal gaya', token: signToken(fresh) });
});

/* ------------------------------ PROFILE: apna email ------------------------------ */
router.patch('/me', requireAuth, async (req, res) => {
  const email = clean(req.body?.email, 160).toLowerCase() || null;
  const current = String(req.body?.current_password || '');
  if (email && !isEmail(email)) return res.status(400).json({ message: 'Email sahi nahi hai' });
  const a = await Admin.findOne({ id: req.admin.id }, { password_hash: 1 }).lean();
  if (!(await bcrypt.compare(current, a.password_hash))) return res.status(400).json({ message: 'Password galat hai' });
  if (email) {
    const dup = await Admin.exists({ email, id: { $ne: req.admin.id } });
    if (dup) return res.status(400).json({ message: 'Ye email kisi aur account me hai' });
  }
  await Admin.updateOne({ id: req.admin.id }, { email });
  await audit(req, 'email_changed', { email });
  res.json({ message: 'Email save ho gaya' });
});

/* ------------------------------ FORGOT PASSWORD (email OTP) ------------------------------ */
const OTP_MINUTES = 10;
const OTP_MAX_TRIES = 5;
const forgotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Bahut zyada koshish. 15 minute baad try karein.' },
});

// OTP daalne ki alag limit (har OTP par 5 galat koshish ki seema alag se hai)
const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Bahut zyada koshish. 15 minute baad try karein.' },
});

const otpHash = (adminId, otp) =>
  crypto.createHmac('sha256', process.env.JWT_SECRET).update(`${adminId}:${otp}`).digest('hex');

async function findByLogin(login) {
  const l = clean(login, 160).toLowerCase();
  if (!l) return null;
  return Admin.findOne({ $or: [{ username: l }, { email: l }] }, { id: 1, name: 1, username: 1, email: 1, is_active: 1 }).lean();
}

// Jawab hamesha ek jaisa (koi ye pata na kar sake ki kaunsa username asli hai)
const FORGOT_MSG = `Agar ye account mojood hai aur usme email darj hai, to ${OTP_MINUTES} minute ke liye OTP email par bhej diya gaya hai.`;

router.post('/forgot-password', forgotLimiter, async (req, res) => {
  const admin = await findByLogin(req.body?.login);
  if (!admin || !admin.is_active || !admin.email) return res.json({ message: FORGOT_MSG });

  // ek account par 1 ghante me max 3 OTP
  const c = await PasswordReset.countDocuments({ admin_id: admin.id, created_at: { $gt: new Date(Date.now() - 3600000) } });
  if (c >= 3) return res.json({ message: FORGOT_MSG });

  const otp = String(crypto.randomInt(100000, 1000000));
  await PasswordReset.updateMany({ admin_id: admin.id, used_at: null }, { used_at: new Date() });
  await PasswordReset.create({
    admin_id: admin.id,
    otp_hash: otpHash(admin.id, otp),
    expires_at: new Date(Date.now() + OTP_MINUTES * 60000),
    ip: getIp(req),
  });
  try {
    await sendMail({
      to: admin.email,
      subject: 'जन समस्या पोर्टल — पासवर्ड रीसेट OTP',
      text: `नमस्ते ${admin.name},\n\nआपका पासवर्ड रीसेट OTP: ${otp}\nयह ${OTP_MINUTES} मिनट तक मान्य है।\n\nअगर आपने यह नहीं माँगा, तो इस ईमेल को अनदेखा करें — आपका पासवर्ड नहीं बदलेगा।`,
    });
  } catch (e) {
    console.error('OTP email nahi gaya:', e.message);
    return res.status(503).json({ message: 'Email abhi nahi bhej paye. Thodi der baad koshish karein ya Chairman se password reset karvaayein.' });
  }
  await audit(req, 'password_reset_requested', { username: admin.username }, admin.id);
  res.json({ message: FORGOT_MSG });
});

router.post('/reset-password', resetLimiter, async (req, res) => {
  const otp = String(req.body?.otp || '').replace(/\D/g, '');
  const next = String(req.body?.new_password || '');
  const bad = () => res.status(400).json({ message: 'OTP galat hai ya expire ho gaya. Naya OTP mangaayein.' });

  if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) {
    return res.status(400).json({ message: 'Naya password kam se kam 8 akshar ka ho, jisme letter aur number dono hon' });
  }
  const admin = await findByLogin(req.body?.login);
  if (!admin || !admin.is_active || otp.length !== 6) return bad();

  const r = await PasswordReset.findOne({ admin_id: admin.id, used_at: null, expires_at: { $gt: new Date() } })
    .sort({ id: -1 })
    .lean();
  if (!r) return bad();
  if (r.attempts >= OTP_MAX_TRIES) {
    await PasswordReset.updateOne({ id: r.id }, { used_at: new Date() });
    return bad();
  }
  const ok = crypto.timingSafeEqual(Buffer.from(r.otp_hash, 'hex'), Buffer.from(otpHash(admin.id, otp), 'hex'));
  if (!ok) {
    await PasswordReset.updateOne({ id: r.id }, { $inc: { attempts: 1 } });
    return bad();
  }

  const hash = await bcrypt.hash(next, 12);
  // ek hi OTP do baar na chale (do request ek saath aayein tab bhi)
  const used = await PasswordReset.updateOne({ id: r.id, used_at: null }, { used_at: new Date() });
  if (!used.modifiedCount) return bad();
  // purane saare login (token) band + lock hatao
  await Admin.updateOne(
    { id: admin.id },
    { password_hash: hash, $inc: { token_version: 1 }, failed_logins: 0, locked_until: null }
  );
  await audit(req, 'password_reset_otp', { username: admin.username }, admin.id);
  res.json({ message: 'Password badal gaya. Ab naye password se login karein.' });
});

module.exports = router;
