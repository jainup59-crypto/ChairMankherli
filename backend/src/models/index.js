/**
 * MongoDB models (Mongoose).
 * Har collection me ek numeric `id` hai (auto-increment, `counters` collection se),
 * taaki URL chhote rahein (/admin/complaints/42) aur frontend ko MongoDB ke _id se matlab na ho.
 */
const { Schema, model, models } = require('mongoose');

const opts = (withUpdated = false) => ({
  versionKey: false,
  id: false, // Mongoose ka apna `id` virtual band — hum khud ka numeric id rakhte hain
  timestamps: { createdAt: 'created_at', updatedAt: withUpdated ? 'updated_at' : false },
});

const define = (name, schema) => models[name] || model(name, schema);

/* ------------------------------ auto-increment id ------------------------------ */
const Counter = define(
  'Counter',
  new Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false })
);

/** `count` naye id ek saath reserve karta hai; pehla id lautata hai */
async function nextId(name, count = 1) {
  const c = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: count } },
    { upsert: true, returnDocument: 'after' }
  );
  return c.seq - count + 1;
}

function withId(schema, counterName) {
  schema.add({ id: { type: Number, unique: true } });
  schema.pre('validate', async function () {
    if (this.id == null) this.id = await nextId(counterName);
  });
  return schema;
}

/* ------------------------------ collections ------------------------------ */
const Department = define(
  'Department',
  withId(
    new Schema(
      {
        name_hi: { type: String, required: true, maxlength: 120 },
        name_en: { type: String, required: true, maxlength: 120 },
        slug: { type: String, required: true, unique: true, maxlength: 60 },
        icon: { type: String, default: 'pin', maxlength: 16 },
        sla_days: { type: Number, default: 7 },
        is_active: { type: Boolean, default: true },
        sort_order: { type: Number, default: 0 },
      },
      opts()
    ),
    'departments'
  )
);

const Ward = define(
  'Ward',
  withId(
    new Schema(
      {
        ward_no: { type: String, required: true, unique: true, maxlength: 20 },
        name: { type: String, required: true, maxlength: 150 },
        is_active: { type: Boolean, default: true },
      },
      opts()
    ),
    'wards'
  )
);

const adminSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 120 },
    username: { type: String, required: true, unique: true, maxlength: 60 },
    mobile: { type: String, default: null },
    email: { type: String, default: null },
    password_hash: { type: String, required: true },
    role: { type: String, enum: ['chairman', 'subadmin'], default: 'subadmin' },
    department_id: { type: Number, default: null },
    is_active: { type: Boolean, default: true },
    token_version: { type: Number, default: 0 },
    failed_logins: { type: Number, default: 0 },
    locked_until: { type: Date, default: null },
    last_login: { type: Date, default: null },
  },
  opts()
);
// email ek hi account me ho sakta hai (khaali email par rok nahi)
adminSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } });
const Admin = define('Admin', withId(adminSchema, 'admins'));

const complaintSchema = new Schema(
  {
    ticket_no: { type: String, required: true, unique: true },
    citizen_name: { type: String, required: true },
    citizen_mobile: { type: String, required: true, index: true },
    ward_id: { type: Number, default: null },
    address: { type: String, required: true },
    landmark: { type: String, default: null },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    department_id: { type: Number, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    photo: { type: String, default: null },
    priority: { type: String, enum: ['low', 'normal', 'high', 'urgent'], default: 'normal' },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'resolved', 'rejected', 'closed'],
      default: 'pending',
      index: true,
    },
    resolution_note: { type: String, default: null },
    resolution_photo: { type: String, default: null },
    resolved_at: { type: Date, default: null },
    due_at: { type: Date, default: null },
    rating: { type: Number, default: null },
    feedback: { type: String, default: null },
    reopen_count: { type: Number, default: 0 },
    source: { type: String, enum: ['qr', 'web', 'admin'], default: 'web' },
    qr_id: { type: Number, default: null, index: true },
    ip: { type: String, default: null },
  },
  opts(true)
);
complaintSchema.index({ department_id: 1, status: 1 });
complaintSchema.index({ created_at: -1 });
const Complaint = define('Complaint', withId(complaintSchema, 'complaints'));

const ComplaintUpdate = define(
  'ComplaintUpdate',
  withId(
    new Schema(
      {
        complaint_id: { type: Number, required: true, index: true },
        admin_id: { type: Number, default: null },
        action: { type: String, required: true },
        from_status: { type: String, default: null },
        to_status: { type: String, default: null },
        remark: { type: String, default: null },
        is_public: { type: Boolean, default: true },
      },
      opts()
    ),
    'complaint_updates'
  )
);

// settings: _id = key (org_name, chairman_name ...)
const Setting = define('Setting', new Schema({ _id: String, value: { type: String, default: '' } }, { versionKey: false }));

const auditSchema = new Schema(
  {
    admin_id: { type: Number, default: null },
    action: { type: String, required: true },
    details: { type: String, default: null },
    ip: { type: String, default: null },
  },
  opts()
);
auditSchema.index({ created_at: -1 });
const AuditLog = define('AuditLog', withId(auditSchema, 'audit_logs'));

const QrCode = define(
  'QrCode',
  withId(
    new Schema(
      {
        code: { type: String, required: true, unique: true },
        label: { type: String, required: true, maxlength: 150 },
        ward_id: { type: Number, default: null },
        department_id: { type: Number, default: null },
        is_active: { type: Boolean, default: true },
        scans: { type: Number, default: 0 },
        last_scan_at: { type: Date, default: null },
      },
      opts()
    ),
    'qr_codes'
  )
);

const resetSchema = new Schema(
  {
    admin_id: { type: Number, required: true, index: true },
    otp_hash: { type: String, required: true },
    expires_at: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    used_at: { type: Date, default: null },
    ip: { type: String, default: null },
  },
  opts()
);
resetSchema.index({ created_at: 1 }, { expireAfterSeconds: 2 * 24 * 3600 }); // purane OTP record apne aap hat jaate hain
const PasswordReset = define('PasswordReset', withId(resetSchema, 'password_resets'));

// Photos (shikayat / samadhan / chairman). _id = file ka naam. Vercel par disk nahi rehti, isliye DB me.
const File = define(
  'File',
  new Schema(
    {
      _id: String,
      mime: { type: String, required: true },
      size: Number,
      data: { type: Buffer, required: true },
    },
    { versionKey: false, timestamps: { createdAt: 'created_at', updatedAt: false } }
  )
);

/* ------------------------------ helpers ------------------------------ */
/** lean() docs se MongoDB ka _id hatao (API pehle jaisa hi dikhe) */
function strip(doc) {
  if (Array.isArray(doc)) return doc.map(strip);
  if (!doc || typeof doc !== 'object') return doc;
  const { _id, ...rest } = doc;
  return rest;
}

/** ids -> Map(id => doc) — "JOIN" ke liye */
async function mapById(Model, ids, projection) {
  const list = [...new Set(ids.filter((x) => x != null))];
  if (!list.length) return new Map();
  const rows = await Model.find({ id: { $in: list } }, projection).lean();
  return new Map(rows.map((r) => [r.id, r]));
}

module.exports = {
  Counter,
  nextId,
  Department,
  Ward,
  Admin,
  Complaint,
  ComplaintUpdate,
  Setting,
  AuditLog,
  QrCode,
  PasswordReset,
  File,
  strip,
  mapById,
};
