/**
 * Photo upload: file memory me aati hai, asli image hai ya nahi check hoti hai,
 * aur zaroorat padne par MongoDB (files collection) me save hoti hai.
 * (Vercel jaise serverless host par disk par rakhi file mit jaati hai.)
 */
const multer = require('multer');
const crypto = require('crypto');
const { File } = require('../models');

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

/** Photo ko DB me save karta hai; naam lautata hai */
async function storeFile(file) {
  if (!file) return null;
  await File.create({ _id: file.filename, mime: file.mimetype, size: file.size, data: file.buffer });
  return file.filename;
}

module.exports = { upload, checkUploadedImage, storeFile, MAX_MB };
