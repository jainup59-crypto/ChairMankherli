/**
 * Database setup: MongoDB collections + indexes + default data (vibhag, ward, chairman) banata hai.
 * Chalayen:  npm run db:init
 * Ye script dobara chalana safe hai (existing data delete nahi hota).
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDB, mongoose } = require('../config/db');
const {
  Counter, Department, Ward, Admin, Complaint, ComplaintUpdate, Setting, AuditLog, QrCode, PasswordReset, File,
} = require('../models');

const DEPARTMENTS = [
  ['बिजली विभाग', 'Electricity', 'bijli', 'zap', 3],
  ['जल आपूर्ति (पानी)', 'Water Supply', 'pani', 'droplet', 3],
  ['सफाई व्यवस्था', 'Sanitation & Garbage', 'safai', 'brush', 2],
  ['सड़क एवं निर्माण', 'Roads & Construction', 'sadak', 'route', 15],
  ['नाली एवं सीवरेज', 'Drainage & Sewerage', 'naali', 'waves', 5],
  ['स्ट्रीट लाइट', 'Street Lights', 'streetlight', 'lightbulb', 3],
  ['स्वास्थ्य', 'Health', 'swasthya', 'heart', 5],
  ['सरकारी योजनाएं (पेंशन/राशन/आवास)', 'Govt. Schemes', 'yojana', 'clipboard', 10],
  ['अतिक्रमण', 'Encroachment', 'atikraman', 'construction', 10],
  ['आवारा पशु', 'Stray Animals', 'pashu', 'paw', 5],
  ['अन्य', 'Other', 'anya', 'pin', 7],
];

const SETTINGS = {
  org_name: 'नगर पालिका खेरली',
  org_name_en: 'Nagar Palika Kherli',
  district: 'खेरली, अलवर (राजस्थान)',
  chairman_name: 'माननीय चेयरमैन',
  chairman_designation: 'अध्यक्ष, नगर पालिका',
  chairman_photo: '',
  chairman_message:
    'आपकी हर समस्या हमारी जिम्मेदारी है। QR कोड स्कैन करें, अपनी समस्या दर्ज करें — संबंधित विभाग तुरंत कार्यवाही करेगा।',
  tagline: 'सबका साथ, सबका विकास, सबका विश्वास, सबका प्रयास',
  // English website ke liye
  district_en: 'Kherli, Alwar (Rajasthan)',
  chairman_name_en: 'Hon. Chairman',
  chairman_designation_en: 'Chairman, Municipal Board',
  chairman_message_en:
    'Every problem of yours is our responsibility. Scan the QR code and file your complaint — the concerned department will act on it promptly.',
  tagline_en: 'Sabka Saath, Sabka Vikas, Sabka Vishwas, Sabka Prayas',
  helpline: '',
  whatsapp: '',
};

async function main() {
  await connectDB();
  // collections + indexes (unique username, ticket_no, QR code ...)
  for (const M of [Counter, Department, Ward, Admin, Complaint, ComplaintUpdate, Setting, AuditLog, QrCode, PasswordReset, File]) {
    await M.init();
  }
  console.log('✔ Collections ready');

  if ((await Department.countDocuments()) === 0) {
    let order = 1;
    for (const [name_hi, name_en, slug, icon, sla_days] of DEPARTMENTS) {
      await Department.create({ name_hi, name_en, slug, icon, sla_days, sort_order: order++ });
    }
    console.log(`✔ ${DEPARTMENTS.length} departments added`);
  }

  if ((await Ward.countDocuments()) === 0) {
    for (let i = 1; i <= 25; i++) await Ward.create({ ward_no: String(i), name: `वार्ड नंबर ${i}` });
    console.log('✔ 25 wards added (Admin panel se naam badal sakte hain)');
  }

  for (const [k, v] of Object.entries(SETTINGS)) {
    await Setting.updateOne({ _id: k }, { $setOnInsert: { value: v } }, { upsert: true });
  }
  console.log('✔ Settings ready');

  if (!(await Admin.exists({ role: 'chairman' }))) {
    const username = (process.env.CHAIRMAN_USERNAME || 'chairman').toLowerCase();
    const password = process.env.CHAIRMAN_PASSWORD || 'Chairman@123';
    await Admin.create({
      name: process.env.CHAIRMAN_NAME || 'Chairman',
      username,
      password_hash: await bcrypt.hash(password, 12),
      role: 'chairman',
    });
    console.log(`✔ Chairman account bana: username="${username}"  (login ke baad password turant badlein)`);
  }

  await mongoose.disconnect();
  console.log('\nDatabase setup complete ✅');
}

main().catch(async (e) => {
  console.error('✖ DB init failed:', e.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
