/**
 * Aakhri raasta: kisi bhi admin (Chairman bhi) ka password server se seedha reset karna.
 * Jab email set na ho aur password bhool gaye hon.
 *   npm run reset-password -- chairman
 * Naya random password screen par dikhega; login ke baad turant badlein.
 */
require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { connectDB, mongoose } = require('../config/db');
const { Admin, AuditLog } = require('../models');

async function main() {
  const username = String(process.argv[2] || '').trim().toLowerCase();
  if (!username) {
    console.error('Username dein:  npm run reset-password -- chairman');
    process.exit(1);
  }
  await connectDB();
  const password = `${crypto.randomBytes(6).toString('base64url')}@${crypto.randomInt(1000, 10000)}`;
  const hash = await bcrypt.hash(password, 12);
  const r = await Admin.updateOne(
    { username },
    { password_hash: hash, $inc: { token_version: 1 }, failed_logins: 0, locked_until: null, is_active: true }
  );
  if (!r.matchedCount) {
    console.error(`✖ "${username}" naam ka koi account nahi mila`);
    await mongoose.disconnect();
    process.exit(1);
  }
  await AuditLog.create({ action: 'password_reset_cli', details: JSON.stringify({ username }), ip: 'server' });
  await mongoose.disconnect();
  console.log(`✔ "${username}" ka naya password:  ${password}\n  Login karke turant "पासवर्ड बदलें" se apna password rakhein.`);
}

main().catch((e) => {
  console.error('✖', e.message);
  process.exit(1);
});
