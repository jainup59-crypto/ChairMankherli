const express = require('express');
const { Complaint, ComplaintUpdate, Department, Ward, QrCode, Admin, File, mapById, strip } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');
const { upload, checkUploadedImage, storeFile } = require('../middleware/upload');
const {
  STATUSES, PRIORITIES, STATUS_HI, clean, cleanMultiline, audit, daysFromNow, istDate, escapeRegex,
} = require('../utils/helpers');

const router = express.Router();
router.use(requireAuth);

const OPEN = ['pending', 'in_progress'];
const isOverdue = (c) => OPEN.includes(c.status) && !!c.due_at && new Date(c.due_at) < new Date();
const toId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : -1;
};

/**
 * Filters se MongoDB query banata hai. Sub-admin ko hamesha sirf apne vibhag ki shikayat dikhti hai.
 */
function buildFilters(req) {
  const q = req.query;
  const f = {};

  if (req.admin.role === 'subadmin') f.department_id = req.admin.department_id;
  else if (q.department_id) f.department_id = toId(q.department_id);

  if (q.status === 'open') f.status = { $in: OPEN };
  else if (q.status === 'overdue') {
    f.status = { $in: OPEN };
    f.due_at = { $lt: new Date() };
  } else if (STATUSES.includes(q.status)) f.status = q.status;

  if (PRIORITIES.includes(q.priority)) f.priority = q.priority;
  if (q.qr_id) f.qr_id = toId(q.qr_id);
  if (q.ward_id) f.ward_id = toId(q.ward_id);

  const created = {};
  if (typeof q.from === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(q.from)) created.$gte = istDate(q.from);
  if (typeof q.to === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(q.to)) created.$lte = istDate(q.to, true);
  if (Object.keys(created).length) f.created_at = created;

  const search = clean(q.q, 100);
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    f.$or = ['ticket_no', 'citizen_name', 'citizen_mobile', 'title', 'address'].map((k) => ({ [k]: rx }));
  }
  return f;
}

const LIST_FIELDS = {
  _id: 0, id: 1, ticket_no: 1, citizen_name: 1, citizen_mobile: 1, title: 1, address: 1, status: 1, priority: 1,
  created_at: 1, updated_at: 1, due_at: 1, resolved_at: 1, rating: 1, photo: 1, reopen_count: 1,
  department_id: 1, ward_id: 1,
};

/** List ki rows me vibhag + ward ki jaankari jodta hai (SQL JOIN jaisa) */
async function withNames(rows) {
  const [depts, wards] = await Promise.all([
    mapById(Department, rows.map((r) => r.department_id)),
    mapById(Ward, rows.map((r) => r.ward_id)),
  ]);
  return rows.map((r) => {
    const d = depts.get(r.department_id) || {};
    const w = wards.get(r.ward_id);
    return {
      ...r,
      is_overdue: isOverdue(r),
      dept_hi: d.name_hi || null,
      dept_en: d.name_en || null,
      dept_icon: d.icon || null,
      ward_no: w ? w.ward_no : null,
      ward_name: w ? w.name : null,
    };
  });
}

router.get('/', async (req, res) => {
  const filter = buildFilters(req);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 20));

  const pipeline = [{ $match: filter }];
  if (req.query.sort === 'priority') {
    pipeline.push(
      { $addFields: { _prank: { $indexOfArray: [['urgent', 'high', 'normal', 'low'], '$priority'] } } },
      { $sort: { _prank: 1, id: -1 } }
    );
  } else {
    pipeline.push({ $sort: { id: req.query.sort === 'oldest' ? 1 : -1 } });
  }
  pipeline.push({ $skip: (page - 1) * limit }, { $limit: limit }, { $project: LIST_FIELDS });

  const [total, rows] = await Promise.all([Complaint.countDocuments(filter), Complaint.aggregate(pipeline)]);
  res.json({ data: await withNames(rows), total, page, pages: Math.ceil(total / limit) || 1 });
});

/** CSV export (Excel me khulega) */
router.get('/export.csv', async (req, res) => {
  const rows = await withNames(
    await Complaint.find(buildFilters(req), LIST_FIELDS).sort({ id: -1 }).limit(10000).lean()
  );
  const esc = (v) => {
    let s = v === null || v === undefined ? '' : String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // CSV formula injection se bachav
    return `"${s.replace(/"/g, '""')}"`;
  };
  const fmt = (d) => (d ? new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '');
  const header = ['Ticket', 'Date', 'Name', 'Mobile', 'Ward', 'Department', 'Title', 'Address', 'Status', 'Priority', 'Due', 'Resolved', 'Rating'];
  const lines = rows.map((r) =>
    [r.ticket_no, fmt(r.created_at), r.citizen_name, r.citizen_mobile, r.ward_name || '', r.dept_en, r.title, r.address,
      req.lang === 'en' ? r.status.replace('_', ' ') : STATUS_HI[r.status], r.priority, fmt(r.due_at), fmt(r.resolved_at), r.rating || ''].map(esc).join(',')
  );
  await audit(req, 'export_csv', { count: rows.length });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="complaints-${Date.now()}.csv"`);
  res.send('﻿' + [header.join(','), ...lines].join('\r\n'));
});

async function loadComplaint(req, res) {
  const c = await Complaint.findOne({ id: toId(req.params.id) }, { _id: 0 }).lean();
  if (!c) {
    res.status(404).json({ message: 'Shikayat nahi mili' });
    return null;
  }
  if (req.admin.role === 'subadmin' && c.department_id !== req.admin.department_id) {
    res.status(403).json({ message: 'Ye shikayat aapke vibhag ki nahi hai' });
    return null;
  }
  const [[named], qr] = await Promise.all([
    withNames([c]),
    c.qr_id ? QrCode.findOne({ id: c.qr_id }, { label: 1 }).lean() : null,
  ]);
  return { ...named, qr_label: qr ? qr.label : null };
}

router.get('/:id', async (req, res) => {
  const c = await loadComplaint(req, res);
  if (!c) return;
  const updates = strip(await ComplaintUpdate.find({ complaint_id: c.id }).sort({ id: 1 }).lean());
  const admins = await mapById(Admin, updates.map((u) => u.admin_id), { id: 1, name: 1, role: 1 });
  delete c.ip;
  res.json({
    complaint: c,
    updates: updates.map((u) => ({
      ...u,
      admin_name: admins.get(u.admin_id)?.name || null,
      admin_role: admins.get(u.admin_id)?.role || null,
    })),
  });
});

/**
 * Status update. Sub-admin: in_progress / resolved / rejected.
 * Chairman: koi bhi status (closed sahit).
 * resolved par samadhan note zaroori, photo optional.
 */
router.patch('/:id/status', upload.single('resolution_photo'), checkUploadedImage, async (req, res) => {
  const c = await loadComplaint(req, res);
  if (!c) return;

  const status = req.body?.status;
  const remark = cleanMultiline(req.body?.remark, 2000);
  const allowed = req.admin.role === 'chairman' ? STATUSES : ['in_progress', 'resolved', 'rejected'];

  if (!allowed.includes(status)) {
    return res.status(400).json({ message: 'Ye status set karne ki anumati nahi hai' });
  }
  if (req.admin.role === 'subadmin' && c.status === 'closed') {
    return res.status(400).json({ message: 'Band shikayat ko sirf Chairman badal sakte hain' });
  }
  if ((status === 'resolved' || status === 'rejected') && remark.length < 5) {
    return res.status(400).json({ message: status === 'resolved' ? 'Samadhan ka vivran likhein' : 'Asvikar karne ka karan likhein' });
  }

  const set = { status };
  if (status === 'resolved') {
    set.resolved_at = new Date();
    set.resolution_note = remark;
    if (req.file) set.resolution_photo = await storeFile(req.file);
  } else if (status === 'rejected') {
    // pehle resolve hui thi to purani photo/samay hata do
    Object.assign(set, { resolution_note: remark, resolution_photo: null, resolved_at: null });
  } else if (status === 'pending' || status === 'in_progress') {
    // dobara kholi gayi: purana samadhan nagrik ko "samadhan" ke roop me na dikhe
    Object.assign(set, { resolved_at: null, resolution_note: null, resolution_photo: null, rating: null, feedback: null });
  }
  await Complaint.updateOne({ id: c.id }, set);
  await ComplaintUpdate.create({
    complaint_id: c.id,
    admin_id: req.admin.id,
    action: 'status',
    from_status: c.status,
    to_status: status,
    remark: remark || `स्थिति बदली: ${STATUS_HI[status]}`,
  });
  await audit(req, 'complaint_status', { ticket: c.ticket_no, from: c.status, to: status });
  res.json({ message: 'Sthiti update ho gayi' });
});

/** Andaruni note (nagrik ko nahi dikhega) ya public remark */
router.post('/:id/notes', async (req, res) => {
  const c = await loadComplaint(req, res);
  if (!c) return;
  const remark = cleanMultiline(req.body?.remark, 2000);
  const isPublic = !!req.body?.is_public && req.body.is_public !== 'false' && req.body.is_public !== '0';
  if (remark.length < 2) return res.status(400).json({ message: 'Note likhein' });
  await ComplaintUpdate.create({ complaint_id: c.id, admin_id: req.admin.id, action: 'note', remark, is_public: isPublic });
  res.json({ message: 'Note jud gaya' });
});

/** Galat vibhag me aayi shikayat ko doosre vibhag me bhejna (Chairman + Sub-admin dono) */
router.patch('/:id/transfer', async (req, res) => {
  const c = await loadComplaint(req, res);
  if (!c) return;
  const deptId = toId(req.body?.department_id);
  const remark = clean(req.body?.remark, 500);
  if (deptId === c.department_id) return res.status(400).json({ message: 'Shikayat pehle se isi vibhag me hai' });
  if (remark.length < 3) return res.status(400).json({ message: 'Transfer ka karan likhein' });
  const d = await Department.findOne({ id: deptId, is_active: true }, { id: 1, name_hi: 1, name_en: 1, sla_days: 1 }).lean();
  if (!d) return res.status(400).json({ message: 'Vibhag sahi nahi hai' });

  await Complaint.updateOne({ id: c.id }, { department_id: d.id, status: 'pending', due_at: daysFromNow(d.sla_days) });
  await ComplaintUpdate.create({
    complaint_id: c.id,
    admin_id: req.admin.id,
    action: 'transfer',
    from_status: c.status,
    to_status: 'pending',
    remark: `${c.dept_hi} से ${d.name_hi} को भेजी गई — ${remark}`,
  });
  await audit(req, 'complaint_transfer', { ticket: c.ticket_no, to: d.id });
  res.json({ message: req.lang === 'en' ? `Complaint sent to ${d.name_en}` : `Shikayat ${d.name_hi} ko bhej di gayi` });
});

/** Priority / due date - sirf Chairman */
router.patch('/:id/priority', requireRole('chairman'), async (req, res) => {
  const c = await loadComplaint(req, res);
  if (!c) return;
  const priority = req.body?.priority;
  if (!PRIORITIES.includes(priority)) return res.status(400).json({ message: 'Priority sahi nahi' });
  const due =
    typeof req.body?.due_at === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.due_at) ? istDate(req.body.due_at, true) : null;
  await Complaint.updateOne({ id: c.id }, due ? { priority, due_at: due } : { priority });
  await ComplaintUpdate.create({
    complaint_id: c.id,
    admin_id: req.admin.id,
    action: 'priority',
    remark: `Priority: ${priority}${due ? `, Samay-seema: ${req.body.due_at}` : ''}`,
    is_public: false,
  });
  await audit(req, 'complaint_priority', { ticket: c.ticket_no, priority, due });
  res.json({ message: 'Priority update ho gayi' });
});

router.delete('/:id', requireRole('chairman'), async (req, res) => {
  const c = await loadComplaint(req, res);
  if (!c) return;
  await Complaint.deleteOne({ id: c.id });
  await ComplaintUpdate.deleteMany({ complaint_id: c.id });
  const photos = [c.photo, c.resolution_photo].filter(Boolean);
  if (photos.length) await File.deleteMany({ _id: { $in: photos } });
  await audit(req, 'complaint_deleted', { ticket: c.ticket_no, title: c.title });
  res.json({ message: 'Shikayat delete ho gayi' });
});

module.exports = router;
