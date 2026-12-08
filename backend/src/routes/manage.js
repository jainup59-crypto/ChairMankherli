const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const {
  Admin, Department, Ward, Complaint, ComplaintUpdate, QrCode, Setting, AuditLog, nextId, mapById, strip,
} = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');
const { upload, checkUploadedImage, storeFile, removeFiles } = require('../middleware/upload');
const { clean, audit, isMobile, isEmail, istDayStart, sortWards } = require('../utils/helpers');

const router = express.Router();
router.use(requireAuth);
const chairmanOnly = requireRole('chairman');

const toId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};
const isDup = (e) => e && e.code === 11000;
const round1 = (v) => (v === null || v === undefined ? null : Math.round(v * 10) / 10);

/* ------------------------------ DASHBOARD STATS ------------------------------ */
router.get('/stats', async (req, res) => {
  const isSub = req.admin.role === 'subadmin';
  const scope = isSub ? { department_id: req.admin.department_id } : {};
  const now = new Date();

  // aggregation ke chhote tukde
  const isOpen = { $in: ['$status', ['pending', 'in_progress']] };
  const isDone = { $in: ['$status', ['resolved', 'closed']] };
  const overdue = { $and: [isOpen, { $gt: ['$due_at', null] }, { $lt: ['$due_at', now] }] };
  const count = (cond) => ({ $sum: { $cond: [cond, 1, 0] } });
  const statusIs = (s) => count({ $eq: ['$status', s] });

  const [summaryRows, deptRows, wardRows, trendRows, recentRows, departments] = await Promise.all([
    Complaint.aggregate([
      { $match: scope },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: statusIs('pending'),
          in_progress: statusIs('in_progress'),
          resolved: statusIs('resolved'),
          closed: statusIs('closed'),
          rejected: statusIs('rejected'),
          overdue: count(overdue),
          today: count({ $gte: ['$created_at', istDayStart(0)] }),
          urgent_open: count({ $and: [{ $eq: ['$priority', 'urgent'] }, isOpen] }),
          avg_rating: { $avg: '$rating' },
          avg_hours: {
            $avg: {
              $cond: [
                { $gt: ['$resolved_at', null] },
                { $divide: [{ $subtract: ['$resolved_at', '$created_at'] }, 3600000] },
                null,
              ],
            },
          },
        },
      },
    ]),
    Complaint.aggregate([
      { $match: scope },
      {
        $group: {
          _id: '$department_id',
          total: { $sum: 1 },
          open: count(isOpen),
          done: count(isDone),
          overdue: count(overdue),
          avg_rating: { $avg: '$rating' },
        },
      },
    ]),
    Complaint.aggregate([
      { $match: { ...scope, ward_id: { $ne: null } } },
      { $group: { _id: '$ward_id', total: { $sum: 1 }, open: count(isOpen) } },
      { $sort: { total: -1 } },
      { $limit: 10 },
    ]),
    Complaint.aggregate([
      { $match: { ...scope, created_at: { $gte: istDayStart(29) } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at', timezone: 'Asia/Kolkata' } },
          total: { $sum: 1 },
          done: count(isDone),
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Complaint.find(scope, { _id: 0, id: 1, ticket_no: 1, title: 1, status: 1, priority: 1, created_at: 1, department_id: 1 })
      .sort({ id: -1 })
      .limit(8)
      .lean(),
    Department.find(isSub ? { id: req.admin.department_id } : {}, { _id: 0, id: 1, name_hi: 1, name_en: 1, icon: 1 }).lean(),
  ]);

  const s = summaryRows[0] || {};
  const summary = {
    total: s.total || 0,
    pending: s.pending || 0,
    in_progress: s.in_progress || 0,
    resolved: s.resolved || 0,
    closed: s.closed || 0,
    rejected: s.rejected || 0,
    overdue: s.overdue || 0,
    today: s.today || 0,
    urgent_open: s.urgent_open || 0,
    avg_rating: round1(s.avg_rating),
    avg_days: s.avg_hours == null ? null : round1(s.avg_hours / 24),
  };

  const deptStats = new Map(deptRows.map((r) => [r._id, r]));
  const byDept = departments
    .map((d) => {
      const r = deptStats.get(d.id) || {};
      return {
        ...d,
        total: r.total || 0,
        open: r.open || 0,
        done: r.done || 0,
        overdue: r.overdue || 0,
        avg_rating: round1(r.avg_rating),
      };
    })
    .sort((a, b) => b.open - a.open || b.total - a.total);

  const wards = await mapById(Ward, wardRows.map((r) => r._id));
  const byWard = wardRows
    .filter((r) => wards.has(r._id))
    .map((r) => ({ id: r._id, ward_no: wards.get(r._id).ward_no, name: wards.get(r._id).name, total: r.total, open: r.open }));

  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const recentDepts = isSub ? deptMap : await mapById(Department, recentRows.map((r) => r.department_id));
  const recent = recentRows.map(({ department_id, ...r }) => ({
    ...r,
    dept_icon: recentDepts.get(department_id)?.icon || null,
    dept_hi: recentDepts.get(department_id)?.name_hi || null,
    dept_en: recentDepts.get(department_id)?.name_en || null,
  }));

  res.json({
    summary,
    byDept,
    byWard,
    trend: trendRows.map((r) => ({ day: r._id, total: r.total, done: r.done })),
    recent,
  });
});

/* ------------------------------ DEPARTMENTS ------------------------------ */
router.get('/departments', async (req, res) => {
  const [rows, counts] = await Promise.all([
    Department.find({}, { _id: 0 }).sort({ sort_order: 1, id: 1 }).lean(),
    Admin.aggregate([{ $match: { is_active: true, department_id: { $ne: null } } }, { $group: { _id: '$department_id', n: { $sum: 1 } } }]),
  ]);
  const byDept = new Map(counts.map((c) => [c._id, c.n]));
  res.json({ data: rows.map((d) => ({ ...d, admins: byDept.get(d.id) || 0 })) });
});

function deptPayload(b) {
  return {
    name_hi: clean(b.name_hi, 120),
    name_en: clean(b.name_en, 120),
    slug: clean(b.slug || b.name_en, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    icon: clean(b.icon, 16) || 'pin',
    sla_days: Math.min(90, Math.max(1, Number(b.sla_days) || 7)),
    sort_order: Number(b.sort_order) || 0,
    is_active: !(b.is_active === false || b.is_active === 0 || b.is_active === '0'),
  };
}

router.post('/departments', chairmanOnly, async (req, res) => {
  const d = deptPayload(req.body || {});
  if (!d.name_hi || !d.name_en || !d.slug) return res.status(400).json({ message: 'Hindi aur English naam dono likhein' });
  try {
    await Department.create(d);
  } catch (e) {
    if (isDup(e)) return res.status(400).json({ message: 'Ye vibhag pehle se hai' });
    throw e;
  }
  await audit(req, 'department_created', d);
  res.status(201).json({ message: 'Vibhag jud gaya' });
});

router.put('/departments/:id', chairmanOnly, async (req, res) => {
  const d = deptPayload(req.body || {});
  if (!d.name_hi || !d.name_en) return res.status(400).json({ message: 'Hindi aur English naam dono likhein' });
  delete d.slug;
  const r = await Department.updateOne({ id: toId(req.params.id) }, d);
  if (!r.matchedCount) return res.status(404).json({ message: 'Vibhag nahi mila' });
  await audit(req, 'department_updated', { id: req.params.id, ...d });
  res.json({ message: 'Vibhag update ho gaya' });
});

router.delete('/departments/:id', chairmanOnly, async (req, res) => {
  const id = toId(req.params.id);
  const d = await Department.findOne({ id }).lean();
  if (!d) return res.status(404).json({ message: 'Vibhag nahi mila' });
  // shikayat ke liye vibhag zaroori hai, isliye shikayatein hon to pehle unhe hatana / transfer karna hoga
  const [complaints, officers] = await Promise.all([
    Complaint.countDocuments({ department_id: id }),
    Admin.countDocuments({ department_id: id }),
  ]);
  if (complaints) {
    return res.status(400).json({ message: `Is vibhag me ${complaints} shikayat hai. Pehle unhe doosre vibhag me bhejein ya delete karein, ya vibhag ko band (inactive) kar dein.` });
  }
  if (officers) {
    return res.status(400).json({ message: `Is vibhag me ${officers} adhikari hai. Pehle unhe hatayein ya doosre vibhag me daalein.` });
  }
  await QrCode.updateMany({ department_id: id }, { department_id: null });
  await Department.deleteOne({ id });
  await audit(req, 'department_deleted', { id, name: d.name_hi });
  res.json({ message: 'Vibhag delete ho gaya' });
});

/* ------------------------------ WARDS ------------------------------ */
router.get('/wards', async (req, res) => {
  res.json({ data: sortWards(await Ward.find({}, { _id: 0 }).lean()) });
});

router.post('/wards', chairmanOnly, async (req, res) => {
  const ward_no = clean(req.body?.ward_no, 20);
  const name = clean(req.body?.name, 150);
  if (!ward_no || !name) return res.status(400).json({ message: 'Ward number aur naam likhein' });
  try {
    await Ward.create({ ward_no, name });
  } catch (e) {
    if (isDup(e)) return res.status(400).json({ message: 'Ye ward number pehle se hai' });
    throw e;
  }
  await audit(req, 'ward_created', { ward_no, name });
  res.status(201).json({ message: 'Ward jud gaya' });
});

router.put('/wards/:id', chairmanOnly, async (req, res) => {
  const ward_no = clean(req.body?.ward_no, 20);
  const name = clean(req.body?.name, 150);
  const is_active = !(req.body?.is_active === false || req.body?.is_active === 0);
  if (!ward_no || !name) return res.status(400).json({ message: 'Ward number aur naam likhein' });
  try {
    const r = await Ward.updateOne({ id: toId(req.params.id) }, { ward_no, name, is_active });
    if (!r.matchedCount) return res.status(404).json({ message: 'Ward nahi mila' });
  } catch (e) {
    if (isDup(e)) return res.status(400).json({ message: 'Ye ward number pehle se hai' });
    throw e;
  }
  await audit(req, 'ward_updated', { id: Number(req.params.id), ward_no, name, is_active });
  res.json({ message: 'Ward update ho gaya' });
});

router.delete('/wards/:id', chairmanOnly, async (req, res) => {
  const id = toId(req.params.id);
  const w = await Ward.findOne({ id }).lean();
  if (!w) return res.status(404).json({ message: 'Ward nahi mila' });
  // ward vaikalpik hai: purani shikayatein bani rahengi, bas unka ward khaali ho jaayega
  await Complaint.updateMany({ ward_id: id }, { ward_id: null });
  await QrCode.updateMany({ ward_id: id }, { ward_id: null });
  await Ward.deleteOne({ id });
  await audit(req, 'ward_deleted', { id, ward_no: w.ward_no, name: w.name });
  res.json({ message: 'Ward delete ho gaya' });
});


/* ------------------------------ SUB-ADMINS (users) ------------------------------ */
router.get('/users', chairmanOnly, async (req, res) => {
  const rows = await Admin.find(
    {},
    { _id: 0, id: 1, name: 1, username: 1, mobile: 1, email: 1, role: 1, department_id: 1, is_active: 1, last_login: 1, created_at: 1 }
  )
    .sort({ role: 1, id: 1 })
    .lean();
  const depts = await mapById(Department, rows.map((r) => r.department_id));
  res.json({
    data: rows.map((a) => ({
      ...a,
      dept_hi: depts.get(a.department_id)?.name_hi || null,
      dept_en: depts.get(a.department_id)?.name_en || null,
      dept_icon: depts.get(a.department_id)?.icon || null,
    })),
  });
});

async function emailTaken(email, exceptId = 0) {
  return !!(await Admin.exists({ email, id: { $ne: exceptId } }));
}

function validPassword(p) {
  return typeof p === 'string' && p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
}

router.post('/users', chairmanOnly, async (req, res) => {
  const b = req.body || {};
  const name = clean(b.name, 120);
  const username = clean(b.username, 60).toLowerCase();
  const mobile = clean(b.mobile, 15) || null;
  const email = clean(b.email, 160).toLowerCase() || null;
  const department_id = toId(b.department_id);

  if (email && !isEmail(email)) return res.status(400).json({ message: 'Email sahi nahi hai' });
  if (email && (await emailTaken(email))) return res.status(400).json({ message: 'Ye email kisi aur account me hai' });
  if (name.length < 2) return res.status(400).json({ message: 'Naam likhein' });
  if (!/^[a-z0-9_.]{3,60}$/.test(username)) return res.status(400).json({ message: 'Username: 3+ akshar, sirf a-z 0-9 _ .' });
  if (mobile && !isMobile(mobile)) return res.status(400).json({ message: 'Mobile number sahi nahi' });
  if (!validPassword(b.password)) return res.status(400).json({ message: 'Password 8+ akshar, letter + number dono' });
  if (!department_id || !(await Department.exists({ id: department_id }))) {
    return res.status(400).json({ message: 'Vibhag chunein' });
  }

  const hash = await bcrypt.hash(b.password, 12);
  try {
    await Admin.create({ name, username, mobile, email, password_hash: hash, role: 'subadmin', department_id });
  } catch (e) {
    if (isDup(e)) {
      return res.status(400).json({ message: e.keyPattern?.email ? 'Ye email kisi aur account me hai' : 'Ye username pehle se hai' });
    }
    throw e;
  }
  await audit(req, 'subadmin_created', { username, department_id });
  res.status(201).json({ message: 'Sub-admin ban gaya' });
});

router.put('/users/:id', chairmanOnly, async (req, res) => {
  const id = toId(req.params.id);
  const u = await Admin.findOne({ id }, { id: 1, role: 1 }).lean();
  if (!u) return res.status(404).json({ message: 'User nahi mila' });

  const b = req.body || {};
  const name = clean(b.name, 120);
  const mobile = clean(b.mobile, 15) || null;
  const email = clean(b.email, 160).toLowerCase() || null;
  if (name.length < 2) return res.status(400).json({ message: 'Naam likhein' });
  if (mobile && !isMobile(mobile)) return res.status(400).json({ message: 'Mobile number sahi nahi' });
  if (email && !isEmail(email)) return res.status(400).json({ message: 'Email sahi nahi hai' });
  if (email && (await emailTaken(email, id))) return res.status(400).json({ message: 'Ye email kisi aur account me hai' });

  if (u.role === 'chairman') {
    await Admin.updateOne({ id }, { name, mobile, email });
  } else {
    const department_id = toId(b.department_id);
    const is_active = !(b.is_active === false || b.is_active === 0);
    if (!department_id || !(await Department.exists({ id: department_id }))) {
      return res.status(400).json({ message: 'Vibhag chunein' });
    }
    // vibhag badla ya band kiya to purane token turant invalid
    await Admin.updateOne({ id }, { name, mobile, email, department_id, is_active, $inc: { token_version: 1 } });
  }
  await audit(req, 'user_updated', { id, name });
  res.json({ message: 'Update ho gaya' });
});

router.post('/users/:id/reset-password', chairmanOnly, async (req, res) => {
  const id = toId(req.params.id);
  if (!validPassword(req.body?.password)) return res.status(400).json({ message: 'Password 8+ akshar, letter + number dono' });
  const hash = await bcrypt.hash(req.body.password, 12);
  const r = await Admin.updateOne(
    { id, role: 'subadmin' },
    { password_hash: hash, $inc: { token_version: 1 }, failed_logins: 0, locked_until: null }
  );
  if (!r.matchedCount) return res.status(404).json({ message: 'Sub-admin nahi mila' });
  await audit(req, 'password_reset', { id });
  res.json({ message: 'Password reset ho gaya' });
});

router.delete('/users/:id', chairmanOnly, async (req, res) => {
  const id = toId(req.params.id);
  const r = await Admin.deleteOne({ id, role: 'subadmin' });
  if (!r.deletedCount) return res.status(404).json({ message: 'Sub-admin nahi mila' });
  // purane record me adhikari ka naam na rahe (SQL ke "ON DELETE SET NULL" jaisa)
  await ComplaintUpdate.updateMany({ admin_id: id }, { admin_id: null });
  await AuditLog.updateMany({ admin_id: id }, { admin_id: null });
  await audit(req, 'subadmin_deleted', { id });
  res.json({ message: 'Sub-admin hata diya gaya' });
});

/* ------------------------------ QR CODES ------------------------------ */
// Har QR ka apna chhota code hota hai: /complaint?q=CODE. Isse pata chalta hai kaunse QR se kitni shikayat aayi.
const QR_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newQrCode = () => Array.from(crypto.randomBytes(7), (b) => QR_ALPHABET[b % QR_ALPHABET.length]).join('');

/**
 * Poore Kherli ka ek hi QR. Pehla chalu QR hi "main" QR hai; na ho to apne aap ban jaata hai.
 * (Isse scan aur shikayaton ki ginti milti rehti hai.)
 */
router.get('/qr-main', chairmanOnly, async (req, res) => {
  let q = await QrCode.findOne({ is_active: true }).sort({ id: 1 }).lean();
  if (!q) {
    const org = await Setting.findById('org_name').lean();
    const doc = { code: newQrCode(), label: (org && org.value) || 'नगर पालिका', ward_id: null, department_id: null };
    doc.id = await nextId('qr_codes');
    await QrCode.create(doc);
    await audit(req, 'qr_created', { count: 1 });
    q = await QrCode.findOne({ id: doc.id }).lean();
  }
  const complaints = await Complaint.countDocuments({ qr_id: q.id });
  res.json({ data: { id: q.id, code: q.code, scans: q.scans || 0, last_scan_at: q.last_scan_at || null, created_at: q.created_at, complaints } });
});

router.get('/qr-codes', chairmanOnly, async (req, res) => {
  const rows = await QrCode.find({}, { _id: 0 }).sort({ id: -1 }).lean();
  const [wards, depts, counts] = await Promise.all([
    mapById(Ward, rows.map((r) => r.ward_id)),
    mapById(Department, rows.map((r) => r.department_id)),
    Complaint.aggregate([{ $match: { qr_id: { $ne: null } } }, { $group: { _id: '$qr_id', n: { $sum: 1 } } }]),
  ]);
  const perQr = new Map(counts.map((c) => [c._id, c.n]));
  res.json({
    data: rows.map((q) => {
      const w = wards.get(q.ward_id);
      const d = depts.get(q.department_id);
      return {
        ...q,
        ward_name: w ? w.name : null,
        ward_no: w ? w.ward_no : null,
        dept_hi: d ? d.name_hi : null,
        dept_en: d ? d.name_en : null,
        dept_icon: d ? d.icon : null,
        dept_slug: d ? d.slug : null,
        complaints: perQr.get(q.id) || 0,
      };
    }),
  });
});

/**
 * Ek ya bahut saare QR ek saath:
 *  { items: [{ label, department_id }, ...] }   (max 200)
 * QR poore Kherli ke liye hota hai — ward nagrik form me khud chunta hai, isliye QR par ward nahi rakhte.
 */
router.post('/qr-codes', chairmanOnly, async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 200) : [];
  if (!items.length) return res.status(400).json({ message: 'Kam se kam ek QR ki jaankari dein' });

  const depts = await Department.find({}, { id: 1 }).lean();
  const deptIds = new Set(depts.map((d) => d.id));

  const rows = [];
  for (const it of items) {
    const label = clean(it.label, 150);
    if (!label) return res.status(400).json({ message: 'Har QR ka naam / jagah likhein' });
    const department_id = deptIds.has(Number(it.department_id)) ? Number(it.department_id) : null;
    rows.push({ code: newQrCode(), label, ward_id: null, department_id });
  }
  const firstId = await nextId('qr_codes', rows.length); // saare id ek saath
  rows.forEach((r, i) => (r.id = firstId + i));
  try {
    await QrCode.insertMany(rows);
  } catch (e) {
    if (!isDup(e)) throw e;
    await QrCode.deleteMany({ id: { $in: rows.map((r) => r.id) } }); // aadhe-adhure na bachein
    return res.status(409).json({ message: 'Dobara koshish karein' }); // code takrav (bahut kam sambhav)
  }
  await audit(req, 'qr_created', { count: rows.length });
  res.status(201).json({ message: `${rows.length} QR ban gaye`, codes: rows.map((r) => r.code) });
});

router.put('/qr-codes/:id', chairmanOnly, async (req, res) => {
  const label = clean(req.body?.label, 150);
  if (!label) return res.status(400).json({ message: 'Naam / jagah likhein' });
  const department_id = toId(req.body?.department_id);
  const is_active = !(req.body?.is_active === false || req.body?.is_active === 0);
  if (department_id && !(await Department.exists({ id: department_id }))) {
    return res.status(400).json({ message: 'Vibhag sahi nahi hai' });
  }
  const id = toId(req.params.id);
  const r = await QrCode.updateOne({ id }, { label, ward_id: null, department_id, is_active });
  if (!r.matchedCount) return res.status(404).json({ message: 'QR nahi mila' });
  await audit(req, 'qr_updated', { id, label, is_active });
  res.json({ message: 'QR update ho gaya' });
});

router.delete('/qr-codes/:id', chairmanOnly, async (req, res) => {
  const id = toId(req.params.id);
  const q = await QrCode.findOne({ id }).lean();
  if (!q) return res.status(404).json({ message: 'QR nahi mila' });
  // is QR se aayi shikayatein bani rahengi
  await Complaint.updateMany({ qr_id: id }, { qr_id: null });
  await QrCode.deleteOne({ id });
  await audit(req, 'qr_deleted', { id, label: q.label, code: q.code });
  res.json({ message: 'QR delete ho gaya' });
});

/* ------------------------------ SETTINGS ------------------------------ */
// "_en" = English website par dikhne wala roop (khaali ho to Hindi wala)
const SETTING_KEYS = [
  'org_name', 'org_name_en', 'district', 'district_en', 'chairman_name', 'chairman_name_en',
  'chairman_designation', 'chairman_designation_en', 'chairman_message', 'chairman_message_en',
  'tagline', 'tagline_en', 'helpline', 'whatsapp',
];

router.get('/settings', async (req, res) => {
  const rows = await Setting.find().lean();
  res.json({ data: Object.fromEntries(rows.map((r) => [r._id, r.value])) });
});

router.put('/settings', chairmanOnly, async (req, res) => {
  for (const k of SETTING_KEYS) {
    if (req.body && k in req.body) {
      await Setting.updateOne(
        { _id: k },
        { value: clean(req.body[k], k.startsWith('chairman_message') ? 1000 : 200) },
        { upsert: true }
      );
    }
  }
  await audit(req, 'settings_updated');
  res.json({ message: 'Settings save ho gayi' });
});

router.post('/settings/photo', chairmanOnly, upload.single('photo'), checkUploadedImage, async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Photo chunein' });
  const old = await Setting.findById('chairman_photo').lean();
  const file = await storeFile(req.file);
  await Setting.updateOne({ _id: 'chairman_photo' }, { value: file }, { upsert: true });
  if (old && old.value && old.value !== file) await removeFiles([old.value]);
  await audit(req, 'chairman_photo_updated');
  res.json({ message: 'Photo update ho gayi', file });
});

/* ------------------------------ AUDIT LOG ------------------------------ */
router.get('/audit-logs', chairmanOnly, async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const rows = strip(await AuditLog.find().sort({ id: -1 }).skip((page - 1) * 50).limit(50).lean());
  const admins = await mapById(Admin, rows.map((r) => r.admin_id), { id: 1, name: 1, username: 1 });
  res.json({
    data: rows.map((l) => ({
      ...l,
      admin_name: admins.get(l.admin_id)?.name || null,
      username: admins.get(l.admin_id)?.username || null,
    })),
    page,
  });
});

module.exports = router;
