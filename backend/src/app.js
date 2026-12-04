/**
 * Express app (local server aur Vercel dono isi ko use karte hain).
 */
require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const multer = require('multer');
const { connectDB } = require('./config/db');
const { File } = require('./models');
const { MAX_MB } = require('./middleware/upload');
const { langMiddleware } = require('./utils/i18n');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET .env / Vercel env me set karein (kam se kam 32 characters)');
}

const app = express();
app.set('trust proxy', Number(process.env.TRUST_PROXY || 1)); // Next.js proxy = 1 hop; Nginx bhi ho to 2
app.disable('x-powered-by');

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (process.env.CLIENT_URL || 'http://localhost:3000').split(',').map((s) => s.trim()),
  })
);
app.use(langMiddleware); // X-Lang: en -> English messages
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

// har request se pehle DB connection (serverless me cache se turant milta hai)
app.use(async (req, res, next) => {
  await connectDB();
  next();
});

/** Photos DB se */
app.get('/uploads/:name', async (req, res) => {
  const name = String(req.params.name).slice(0, 80);
  if (!/^[\w.-]+$/.test(name)) return res.status(404).end();
  const f = await File.findById(name).lean();
  if (!f) return res.status(404).end();
  res.setHeader('Content-Type', f.mime);
  res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(Buffer.from(f.data.buffer || f.data));
});

app.get('/api/health', async (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.use('/api/public', require('./routes/public'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin/complaints', require('./routes/complaints'));
app.use('/api/admin', require('./routes/manage'));

app.use('/api', (req, res) => res.status(404).json({ message: 'API route nahi mila' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? `Photo ${MAX_MB}MB se chhoti honi chahiye` : 'Photo upload me dikkat';
    return res.status(400).json({ message: msg });
  }
  if (err && err.message && err.message.startsWith('Sirf JPG')) return res.status(400).json({ message: err.message });
  if (err && err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Galat request' });
  console.error(err);
  res.status(500).json({ message: 'Server me dikkat aayi, thodi der baad koshish karein' });
});

module.exports = app;
