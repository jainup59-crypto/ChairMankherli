# जन समस्या निवारण पोर्टल (Jan Samasya Nivaran Portal)

Chairman ke liye shikayat (complaint) portal — **QR code scan karo → apni samasya darj karo → sahi vibhag ke adhikari tak pahunche → samadhan + feedback**.

- **Frontend:** Next.js 16 (App Router) + Tailwind CSS 4 — bhagwa / hara (tiranga) theme, Hindi UI, mobile-first
- **Backend:** Node.js + Express 5
- **Database:** MongoDB (Mongoose) — local ya MongoDB Atlas (free)
- **Email:** Nodemailer + Gmail SMTP (free) — forgot password OTP
- **Hosting:** Vercel (frontend + backend do alag project, ek hi GitHub repo se)
- **Auth:** JWT (Chairman + Sub-admin), bcrypt password hash

---

## Kaun kya kar sakta hai

| | Nagrik (Public) | Sub-admin (Vibhag adhikari) | Chairman |
|---|---|---|---|
| Shikayat darj karna (QR / website) | ✅ | | |
| Ticket + mobile se sthiti dekhna | ✅ | | |
| Samadhan par rating, asantusht ho to dobara kholna | ✅ | | |
| Shikayatein dekhna | | **sirf apne vibhag ki** | sabhi |
| Status: Pragati par / Samadhan (photo ke saath) / Asvikar | | ✅ | ✅ |
| Galat vibhag me aayi shikayat transfer karna | | ✅ | ✅ |
| Andaruni (internal) note | | ✅ | ✅ |
| Priority / samay-seema badalna, Band karna, Delete | | | ✅ |
| Dashboard + Excel (CSV) report | apne vibhag ka | | sabka |
| Sub-admin banana / band karna / password reset | | | ✅ |
| Vibhag, Ward, Website settings, Chairman photo | | | ✅ |
| Bahut saare QR ek saath banana, scan / shikayat ginti, poster print, ZIP download | | | ✅ |
| Password bhool gaye → email OTP se reset | | ✅ | ✅ |
| Activity (audit) log | | | ✅ |

## Features (research ke baad jode gaye)

- **Auto-routing:** nagrik jo vibhag chunta hai, shikayat sirf usi vibhag ke sub-admin ko dikhti hai (server-side enforce, URL badal kar bhi bypass nahi hota)
- **Bahut saare QR:** Admin → QR कोड me ek click me har ward ka QR, ya jagah ke naam (bus stand, bazaar, tanki...) likh kar 200 tak QR ek saath. Har QR ka apna code (`/complaint?q=CODE`) → kitni baar scan hua, kitni shikayat aayi, us QR ki shikayaton ki list. QR band / chalu kar sakte hain. Chune hue QR ke poster ek saath print (har poster alag page) ya ZIP me PNG download. Domain badalne par wahi QR code dobara print kar sakte hain
- **हिंदी / English:** har page par bhasha badalne ka button (website header, login page, admin sidebar). Pasand cookie me yaad rehti hai. Vibhag ke naam, website settings (`_en` wale khane), status, tarikh aur server ke error messages bhi English me. Naya text jodte samay `t('हिंदी', 'English')` likhein (`frontend/lib/i18n.js`); naya server message ho to uska English `backend/src/utils/i18n.js` me
- **Nagrik ko login nahi:** QR scan → seedha form. Login sirf Chairman / vibhag adhikari ke liye (JWT)
- **SLA / samay-seema:** har vibhag ke liye din tay (bijli 3, sadak 15...). Samay paar hone par laal "⏰ समय-सीमा पार" alert
- **Photo:** nagrik samasya ki photo, adhikari kaam poora hone ki photo (saboot) daalta hai. Photo browser me hi chhoti ho jaati hai (gaon ke kam internet ke liye)
- **GPS location** + Google Maps link
- **Feedback loop:** samadhan ke baad nagrik 1–5★ deta hai; 1–2★ par "हल नहीं हुई" daba kar shikayat dobara khul jaati hai (max 2 baar)
- **Timeline:** har kaarvaahi ka itihaas; internal note nagrik ko nahi dikhte
- **WhatsApp:** nagrik ticket WhatsApp par save kar sakta hai; adhikari ek click me nagrik ko status bhej sakta hai (free, koi API nahi)
- **Mobile number privacy:** public tracking me number chhupa (98XXXXXX10). Poori jaankari ke liye ticket + mobile dono chahiye; sirf mobile daalne par bas vibhag + sthiti dikhti hai (ticket number / samasya nahi). Link me mobile number nahi jaata — isi phone se darj shikayatein track page par apne-aap dikhti hain
- **Spam rok:** IP rate-limit, ek mobile se 24 ghante me max 5 shikayat, duplicate warning, chairman spam delete kar sakta hai
- **Forgot password:** login page par "पासवर्ड भूल गए?" → username/email → email par 6 ank ka OTP (10 minute, 5 galat koshish ke baad bekaar, ek baar hi chalega) → naya password; purane saare login turant band. Email "पासवर्ड बदलें" page par set hota hai (sub-admin ka email Chairman bhi daal sakta hai)
- **Security:** bcrypt, JWT + token_version (password badalne / account band karne par purane login turant band), 5 galat password par 15 min lock, helmet headers, image ki asli file-type jaanch (fake .png me virus nahi chalega), CSV formula-injection se bachav, NoSQL injection se bachav (har input string me badla jaata hai, search me regex escape), audit log

---

## Setup (Windows)

### 1. Zaroori software
- Node.js 20+ (aapke paas v24 hai ✅)
- MongoDB Community Server (aapke paas installed hai ✅, service **MongoDB** chal rahi hai)
  — ya local install ki jagah seedha **MongoDB Atlas** (free) ka connection string use karein (niche "Live" dekhein)

### 2. Backend
```powershell
cd D:\ChairmanKherli\backend
npm install
```
`backend\.env` me `MONGODB_URI` pehle se local MongoDB (`mongodb://127.0.0.1:27017`) par set hai; database `jan_samasya` apne-aap banta hai. JWT_SECRET pehle se random bana hua hai. Phir:
```powershell
npm run db:init
npm run dev
```
API chalega: http://localhost:5000

### 3. Frontend (naya terminal)
```powershell
cd D:\ChairmanKherli\frontend
npm install
npm run dev
```
Website: http://localhost:3000 · Admin: http://localhost:3000/admin/login

### 4. Forgot password ka email (free)
`backend\.env` me Gmail SMTP daalein (Gmail → Google Account → Security → 2-Step Verification on → **App passwords** → naya password banayein):
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=aapka@gmail.com
SMTP_PASS=16-akshar-ka-app-password
MAIL_FROM=Jan Samasya Portal <aapka@gmail.com>
```
SMTP khaali ho to (development me) OTP backend terminal me print hota hai.
**Email bhi set nahi aur Chairman password bhool gaye?** Server par: `npm run reset-password -- chairman` → naya password screen par aayega.

### 5. Pehla login
- Username: `chairman` · Password: `Chairman@123` (`.env` me `CHAIRMAN_PASSWORD` se badal sakte hain, `db:init` se pehle)
- **Login ke turant baad "पासवर्ड बदलें" se password badlein.**
- Phir: पासवर्ड बदलें page par apna **recovery email** daalein → Website setting (naam, photo, sandesh) → Ward ke naam → har vibhag ka Sub-admin (email ke saath) → QR कोड page par QR banakar poster print karein.

---

## Live (production) karna — GitHub + Vercel + MongoDB Atlas (sab free)

Ek hi GitHub repo se Vercel par **do project** bante hain: `backend` (API) aur `frontend` (website).
Website `/api/...` aur `/uploads/...` ko backend project ki taraf bhejti hai, isliye browser ko ek hi domain dikhta hai.

### A. MongoDB Atlas (free database)
1. https://www.mongodb.com/cloud/atlas par account → **Create** → **M0 Free** cluster (region: Mumbai)
2. **Database Access** → user + password banayein
3. **Network Access** → `0.0.0.0/0` allow karein (Vercel ka IP fix nahi hota)
4. **Connect → Drivers** se connection string copy karein: `mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net`
5. Apne computer par ek baar seed chalayein (vibhag, ward, chairman account):
   ```powershell
   cd D:\ChairmanKherliackend
   $env:MONGODB_URI="mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net"; npm run db:init
   ```

### B. Backend project (Vercel)
Vercel → **Add New → Project** → GitHub repo chunein → **Root Directory: `backend`** → Environment Variables:

| Naam | Value |
|---|---|
| `MONGODB_URI` | Atlas ka connection string |
| `DB_NAME` | `jan_samasya` |
| `JWT_SECRET` | 64+ akshar ka random (local `.env` wala nahi, naya) |
| `NODE_ENV` | `production` |
| `TRUST_PROXY` | `2` |
| `CLIENT_URL` | frontend ka URL (jaise `https://kherli-seva.vercel.app`) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `MAIL_FROM` | Gmail App Password (upar step 4) — production me iske bina forgot password nahi chalega |
| `CLOUDINARY_URL` | Cloudinary dashboard → API Keys → "API environment variable" (`cloudinary://KEY:SECRET@CLOUD_NAME`). Photos Cloudinary par jaayengi; khali chhodne par MongoDB me |

Deploy ke baad `https://<backend>.vercel.app/api/health` kholkar `{"ok":true}` dekhein.

### C. Frontend project (Vercel)
Dobara **Add New → Project** → wahi repo → **Root Directory: `frontend`** → Environment Variable:
`API_URL` = backend ka URL (jaise `https://kherli-api.vercel.app`, aakhir me `/` nahi) → Deploy.
(`API_URL` badalne par frontend ko **Redeploy** karna padta hai.)

### D. Aakhri kaam
- Admin → QR कोड page par apna live domain daal kar QR dobara download / print karein (localhost wala QR dusron ke phone par nahi khulega)
- Photos MongoDB me hi save hoti hain (Vercel par disk nahi rehti). Ek photo max 4MB — browser pehle hi chhoti kar deta hai. Atlas free = 512MB, yaani hazaaron shikayatein.
- Rate-limit (spam rok) Vercel par har server-instance ki memory me hai — prototype ke liye theek; bade istemal par Upstash Redis jaisa store lagayein.
- Atlas me **Backup** dekhte rahein (free tier me `mongodump` se khud backup lein).

**VPS par chalana ho to:** `npm run db:init` → `pm2 start src/server.js --name js-api`, frontend `npm run build` → `pm2 start npm --name js-web -- start`, Nginx + Let's Encrypt HTTPS (bina HTTPS ke mobile par GPS / camera nahi chalega).

## Aage jode ja sakte hain (paid service chahiye)
- **SMS / WhatsApp Business API** (MSG91, Gupshup, Twilio) — shikayat darj/samadhan par nagrik ko automatic message, sub-admin ko nayi shikayat ka alert
- **OTP verification** mobile number ka (fake shikayat aur kam)
- **Rajasthan Sampark / CM Helpline** ke saath link

## Folder structure
```
backend/
  src/app.js               Express app (local + Vercel dono)
  src/server.js            Local / VPS par chalane ke liye (app.listen)
  api/index.js, vercel.json  Vercel serverless entry
  src/config/db.js         MongoDB connection (serverless me cache)
  src/models/index.js      Collections: departments, wards, admins, complaints, complaint_updates, settings,
                           audit_logs, qr_codes, password_resets, files (photos), counters (numeric id)
  src/db/init.js           Indexes + default vibhag/ward/chairman banata hai (dobara chalana safe)
  src/db/reset-password.js Chairman/adhikari ka password server se reset
  src/middleware/          auth.js (JWT, role), upload.js (photo → MongoDB)
  src/routes/              public.js, auth.js, complaints.js, manage.js
  src/utils/mailer.js      Nodemailer (OTP email)
frontend/
  app/page.js              Mukhya prishth
  app/complaint/           Shikayat form (QR yahi kholta hai)
  app/track/               Sthiti + feedback
  app/admin/login/         Login
  app/admin/(panel)/       dashboard, complaints, users, departments, wards, qr, settings, audit, profile
```

- **Icons:** poori website me emoji ki jagah [lucide-react](https://lucide.dev) icons. Har vibhag ka icon Admin → विभाग me icon chun kar badal sakte hain.

> **Logo:** `frontend/public/bjp-logo.svg` — BJP ka official kamal logo, Wikimedia Commons se ("Logo of the Bharatiya Janata Party.svg"). Ye party ka trademark hai; website live karne se pehle party / zila sangathan se istemal ki anumati sunishchit karein. Logo badalna ho to isi naam se nayi file rakh dein. Chairman ki photo Admin → Website setting se upload hoti hai.
