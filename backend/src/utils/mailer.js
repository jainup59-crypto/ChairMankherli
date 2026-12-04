/**
 * Email bhejna (forgot password OTP ke liye).
 * .env me SMTP_HOST / SMTP_USER / SMTP_PASS ho to asli email jaata hai (Gmail App Password free me chalta hai).
 * SMTP set nahi hai to (sirf development me) email server ke console me print hota hai.
 */
const nodemailer = require('nodemailer');

let transporter = null;
if (process.env.SMTP_HOST) {
  const port = Number(process.env.SMTP_PORT || 587);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

const isConfigured = () => !!transporter;

async function sendMail({ to, subject, text }) {
  if (!transporter) {
    if (process.env.NODE_ENV === 'production') throw new Error('SMTP set nahi hai');
    console.log(`\n✉  [DEV EMAIL - SMTP set nahi hai]\nTo: ${to}\nSubject: ${subject}\n${text}\n`);
    return;
  }
  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
  });
}

module.exports = { sendMail, isConfigured };
