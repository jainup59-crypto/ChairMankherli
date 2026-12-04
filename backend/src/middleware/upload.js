/**
 * Photo upload: file memory me aati hai, asli image hai ya nahi check hoti hai,
 * aur zaroorat padne par save hoti hai:
 *   - CLOUDINARY_URL set ho to Cloudinary par (DB me poora https URL jaata hai)
 *   - warna MongoDB (files collection) me (DB me sirf file ka naam)
 * (Vercel jaise serverless host par disk par rakhi file mit jaati hai.)
 */
const multer = require('multer');
const crypto = require('crypto');
const { File } = require('../models');

const useCloudinary = Boolean(process.env.CLOUDINARY_URL);
const cloudinary = useCloudinary ? require('cloudinary').v2 : null; // CLOUDINARY_URL khud padh leta hai
const CLOUD_FOLDER = process.env.CLOUDINARY_FOLDER || 'jan-samasya';

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const MAX_MB = 4; // Vercel par request ki seema ~4.5MB hai; browser photo pehle hi chhoti kar deta hai

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED[file.mimetype]) return cb(null, true);
    cb(new Error('Sirf JPG, PNG ya WEBP photo allowed hai'));
  },
});

/** File ke pehle bytes check karta hai ki sach me image hai (fake extension se bachav) */
function isRealImage(buf) {
  if (!buf || buf.length < 12) return false;
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP';
  return isJpg || isPng || isWebp;
}

/** multer ke baad lagayein: invalid image ho to error; sahi ho to file ka naam tay karta hai (save baad me) */
function checkUploadedImage(req, res, next) {
  if (!req.file) return next();
  if (!isRealImage(req.file.buffer)) return res.status(400).json({ message: 'Photo file sahi nahi hai' });
  req.file.filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ALLOWED[req.file.mimetype]}`;
  next();
}

/** Photo save karta hai; Cloudinary ka https URL ya MongoDB file ka naam lautata hai */
async function storeFile(file) {
  if (!file) return null;
  if (useCloudinary) {
    const publicId = file.filename.replace(/\.[a-z]+$/, '');
    const r = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: CLOUD_FOLDER, public_id: publicId, resource_type: 'image', overwrite: false }, (err, out) =>
          err ? reject(err) : resolve(out)
        )
        .end(file.buffer);
    });
    return r.secure_url;
  }
  await File.create({ _id: file.filename, mime: file.mimetype, size: file.size, data: file.buffer });
  return file.filename;
}

/** Cloudinary URL se public_id: .../upload/v123/jan-samasya/abc.jpg -> jan-samasya/abc */
function cloudinaryId(url) {
  const m = /\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i.exec(url);
  return m ? m[1] : null;
}

/** Purani photos hatata hai (Cloudinary ya MongoDB, jahan bhi hon). Fail hone par request nahi rukti. */
async function removeFiles(names) {
  const list = (names || []).filter(Boolean);
  const urls = list.filter((n) => /^https?:\/\//.test(n));
  const local = list.filter((n) => !/^https?:\/\//.test(n));
  if (local.length) await File.deleteMany({ _id: { $in: local } });
  if (urls.length && cloudinary) {
    const ids = urls.map(cloudinaryId).filter(Boolean);
    if (ids.length) await cloudinary.api.delete_resources(ids).catch((e) => console.error('Cloudinary delete:', e.message || e));
  }
}

module.exports = { upload, checkUploadedImage, storeFile, removeFiles, MAX_MB };
