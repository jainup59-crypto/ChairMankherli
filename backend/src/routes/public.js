const express = require('express');
const rateLimit = require('express-rate-limit');
const { Department, Ward, Complaint, ComplaintUpdate, Setting, QrCode, mapById } = require('../models');
const { upload, checkUploadedImage, storeFile } = require('../middleware/upload');
const { makeTicketNo, clean, cleanMultiline, isMobile, getIp, maskMobile, DAY, daysFromNow, sortWards } = require('../utils/helpers');

const router = express.Router();

const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Bahut zyada shikayatein ek saath. Kripya 1 ghante baad koshish karein.' },
});

const trackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Bahut zyada requests. Thodi der baad koshish karein.' },
});

async function getSettings() {
  const rows = await Setting.find().lean();
  return Object.fromEntries(rows.map((r) => [r._id, r.value]));
}

/** Form ke liye vibhag, ward, chairman details + public counters */
router.get('/meta', async (req, res) => {
  const [departments, wards, total, resolved, open, settings] = await Promise.all([
    Department.find({ is_active: true }, { _id: 0, id: 1, name_hi: 1, name_en: 1, slug: 1, icon: 1, sla_days: 1 })
      .sort({ sort_order: 1, id: 1 })
      .lean(),
    Ward.find({ is_active: true }, { _id: 0, id: 1, ward_no: 1, name: 1 }).lean(),
    Complaint.estimatedDocumentCount(),
    Complaint.countDocuments({ status: { $in: ['resolved', 'closed'] } }),
    Complaint.countDocuments({ status: { $in: ['pending', 'in_progress'] } }),
    getSettings(),
  ]);
  res.json({ settings, departments, wards: sortWards(wards), stats: { total, resolved, open } });
});

const qrLimiter = rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });

/** QR scan hone par: us QR ka ward / vibhag batata hai aur scan ginta hai */
router.get('/qr/:code', qrLimiter, async (req, res) => {
  const code = clean(req.params.code, 12).toUpperCase();
  const q = await QrCode.findOneAndUpdate(
    { code, is_active: true },
    { $inc: { scans: 1 }, last_scan_at: new Date() },
    { returnDocument: 'after' }
  ).lean();
  if (!q) return res.status(404).json({ message: 'Ye QR code band hai. Aap fir bhi niche form bhar sakte hain.' });
  const [ward, dept] = await Promise.all([
    q.ward_id ? Ward.exists({ id: q.ward_id, is_active: true }) : null,
    q.department_id ? Department.exists({ id: q.department_id, is_active: true }) : null,
  ]);
  res.json({
    label: q.label,
    ward_id: ward ? q.ward_id : null,
    department_id: dept ? q.department_id : null,
  });
});

/** Nayi shikayat darj karna (QR scan karke yahi form khulta hai) */
router.post('/complaints', submitLimiter, upload.single('photo'), checkUploadedImage, async (req, res) => {
  const b = req.body || {};
  const data = {
    citizen_name: clean(b.citizen_name, 120),
    citizen_mobile: clean(b.citizen_mobile, 15).replace(/\D/g, '').slice(-10),
    ward_id: b.ward_id ? Number(b.ward_id) : null,
    address: clean(b.address, 500),
    landmark: clean(b.landmark, 200) || null,
    department_id: Number(b.department_id),
    title: clean(b.title, 200),
    description: cleanMultiline(b.description, 3000),
    latitude: b.latitude ? Number(b.latitude) : null,
    longitude: b.longitude ? Number(b.longitude) : null,
    source: b.source === 'qr' ? 'qr' : 'web',
    qr_id: null,
  };

  // kis QR se aayi (code se pehchaan); ward khaali ho to QR wala ward
  const qrCode = clean(b.qr_code, 12).toUpperCase();
  if (qrCode) {
    const q = await QrCode.findOne({ code: qrCode, is_active: true }, { id: 1, ward_id: 1 }).lean();
    if (q) {
      data.qr_id = q.id;
      data.source = 'qr';
      if (!data.ward_id && q.ward_id) data.ward_id = q.ward_id;
    }
  }

  const errors = [];
  if (data.citizen_name.length < 2) errors.push('Naam likhein');
  if (!isMobile(data.citizen_mobile)) errors.push('Sahi 10 ankon ka mobile number likhein');
  if (data.address.length < 5) errors.push('Pura pata likhein');
  if (data.title.length < 3) errors.push('Samasya ka sankshipt vivran likhein');
  if (data.description.length < 10) errors.push('Samasya ka vistar se vivran likhein (kam se kam 10 akshar)');
  if (data.latitude !== null && (isNaN(data.latitude) || Math.abs(data.latitude) > 90)) data.latitude = null;
  if (data.longitude !== null && (isNaN(data.longitude) || Math.abs(data.longitude) > 180)) data.longitude = null;

  const dept = await Department.findOne({ id: data.department_id || 0, is_active: true }, { id: 1, sla_days: 1 }).lean();
  if (!dept) errors.push('Vibhag chunein');
  if (data.ward_id) {
    const ward = Number.isInteger(data.ward_id) && (await Ward.exists({ id: data.ward_id, is_active: true }));
    if (!ward) data.ward_id = null;
  }

  if (!errors.length) {
    const max = Number(process.env.MAX_COMPLAINTS_PER_MOBILE_PER_DAY || 5);
    const c = await Complaint.countDocuments({
      citizen_mobile: data.citizen_mobile,
      created_at: { $gt: new Date(Date.now() - DAY) },
    });
    if (c >= max) errors.push(`Ek mobile number se 24 ghante me ${max} se zyada shikayat nahi kar sakte`);
  }

  if (errors.length) return res.status(400).json({ message: errors[0], errors });

  // Same mobile + vibhag ki khuli shikayat ho to duplicate warning (fir bhi darj hogi)
  const dup = await Complaint.findOne(
    {
      citizen_mobile: data.citizen_mobile,
      department_id: data.department_id,
      status: { $in: ['pending', 'in_progress'] },
      created_at: { $gt: new Date(Date.now() - 3 * DAY) },
    },
    { ticket_no: 1 }
  )
    .sort({ id: -1 })
    .lean();

  const photo = await storeFile(req.file);
  let ticket;
  for (let i = 0; i < 5; i++) {
    ticket = makeTicketNo();
    try {
      const c = await Complaint.create({
        ...data,
        ticket_no: ticket,
        photo,
        due_at: daysFromNow(dept.sla_days),
        ip: getIp(req),
      });
      await ComplaintUpdate.create({
        complaint_id: c.id,
        action: 'created',
        to_status: 'pending',
        remark: 'शिकायत दर्ज हुई और संबंधित विभाग को भेजी गई',
      });
      break;
    } catch (e) {
      if (e.code !== 11000 || !e.keyPattern?.ticket_no || i === 4) throw e;
    }
  }

  res.status(201).json({
    message: 'Shikayat safaltapurvak darj ho gayi',
    ticket_no: ticket,
    sla_days: dept.sla_days,
    duplicate_of: dup ? dup.ticket_no : null,
  });
});

/** Shikayat ki sthiti dekhna: ticket no + mobile dono chahiye (privacy) */
router.get('/track', trackLimiter, async (req, res) => {
  const ticket = clean(req.query.ticket, 20).toUpperCase();
  const mobile = clean(req.query.mobile, 15).replace(/\D/g, '').slice(-10);

  if (!ticket) {
    if (!isMobile(mobile)) return res.status(400).json({ message: 'Ticket number aur mobile number likhein' });
    // sirf mobile se: chhoti list. Ticket number / samasya ka vivran nahi bhejte, warna kisi ka bhi mobile
    // daal kar uska naam-pata (ticket + mobile se) dekha ja sakta tha.
    const rows = await Complaint.find({ citizen_mobile: mobile }, { ticket_no: 1, status: 1, created_at: 1, department_id: 1 })
      .sort({ id: -1 })
      .limit(20)
      .lean();
    const depts = await mapById(Department, rows.map((r) => r.department_id));
    const list = rows.map((r) => ({
      status: r.status,
      created_at: r.created_at,
      dept_hi: depts.get(r.department_id)?.name_hi || null,
      dept_en: depts.get(r.department_id)?.name_en || null,
      dept_icon: depts.get(r.department_id)?.icon || null,
      ticket_hint: `${r.ticket_no.slice(0, 7)}XXXX${r.ticket_no.slice(-2)}`,
    }));
    return res.json({ list });
  }

  const c = await Complaint.findOne({ ticket_no: ticket, citizen_mobile: mobile }).lean();
  if (!c) return res.status(404).json({ message: 'Shikayat nahi mili. Ticket number aur mobile jaanch lein.' });
  const [d, w, updates] = await Promise.all([
    Department.findOne({ id: c.department_id }).lean(),
    c.ward_id ? Ward.findOne({ id: c.ward_id }).lean() : null,
    ComplaintUpdate.find(
      { complaint_id: c.id, is_public: true },
      { _id: 0, action: 1, from_status: 1, to_status: 1, remark: 1, created_at: 1 }
    )
      .sort({ id: 1 })
      .lean(),
  ]);

  res.json({
    complaint: {
      ticket_no: c.ticket_no,
      citizen_name: c.citizen_name,
      citizen_mobile: maskMobile(c.citizen_mobile),
      ward: w ? w.name : null,
      address: c.address,
      department: d ? { name_hi: d.name_hi, name_en: d.name_en, icon: d.icon } : null,
      title: c.title,
      description: c.description,
      photo: c.photo,
      status: c.status,
      resolution_note: c.resolution_note,
      resolution_photo: c.resolution_photo,
      resolved_at: c.resolved_at,
      due_at: c.due_at,
      rating: c.rating,
      feedback: c.feedback,
      created_at: c.created_at,
    },
    updates,
  });
});

/** Samadhan ke baad nagrik ka feedback / rating. Rating 1-2 = asantusht -> shikayat dobara khul jaati hai */
router.post('/complaints/:ticket/feedback', trackLimiter, async (req, res) => {
  const ticket = clean(req.params.ticket, 20).toUpperCase();
  const mobile = clean(req.body?.mobile, 15).replace(/\D/g, '').slice(-10);
  const rating = Math.round(Number(req.body?.rating));
  const feedback = clean(req.body?.feedback, 500) || null;
  const reopen = req.body?.reopen === true || req.body?.reopen === 'true';

  if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ message: '1 se 5 star rating dein' });

  const c = await Complaint.findOne({ ticket_no: ticket, citizen_mobile: mobile }).lean();
  if (!c) return res.status(404).json({ message: 'Shikayat nahi mili' });
  if (c.status !== 'resolved') return res.status(400).json({ message: 'Feedback sirf samadhan hone ke baad de sakte hain' });

  if (reopen && rating <= 2 && c.reopen_count < 2) {
    const d = await Department.findOne({ id: c.department_id }, { sla_days: 1 }).lean();
    await Complaint.updateOne(
      { id: c.id },
      {
        status: 'pending',
        rating: null,
        feedback,
        $inc: { reopen_count: 1 },
        resolved_at: null,
        resolution_note: null,
        resolution_photo: null,
        due_at: daysFromNow(d?.sla_days || 7),
      }
    );
    await ComplaintUpdate.create({
      complaint_id: c.id,
      action: 'reopened',
      from_status: 'resolved',
      to_status: 'pending',
      remark: `नागरिक संतुष्ट नहीं — शिकायत दोबारा खोली गई। ${feedback || ''}`.trim(),
    });
    return res.json({ message: 'Shikayat dobara khol di gayi hai. Vibhag phir se karyavahi karega.' });
  }

  await Complaint.updateOne({ id: c.id }, { rating, feedback, status: 'closed' });
  await ComplaintUpdate.create({
    complaint_id: c.id,
    action: 'feedback',
    from_status: 'resolved',
    to_status: 'closed',
    remark: `नागरिक द्वारा ${rating}★ रेटिंग दी गई${feedback ? ': ' + feedback : ''}`,
  });
  res.json({
    message: reopen && rating <= 2
      ? 'Shikayat pehle hi 2 baar dobara khul chuki hai, isliye ab band kar di gayi. Aapki rating Chairman tak pahunch gayi hai.'
      : 'Dhanyavaad! Aapka feedback darj ho gaya.',
  });
});

module.exports = router;
