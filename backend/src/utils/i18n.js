/**
 * API messages ka English roop.
 * Website har request ke saath `X-Lang: en` / `X-Lang: hi` bhejti hai.
 * English par `res.json` ke `message` / `errors` yahan se badal jaate hain — routes me kuch badalna nahi padta.
 * Naya message jodein to uska English yahan bhi likhein (na likha to Hinglish hi jaayega).
 */
const EXACT = {
  '1 se 5 star rating dein': 'Give a rating from 1 to 5 stars',
  'API route nahi mila': 'API route not found',
  'Aapko koi vibhag assign nahi hai. Chairman se sampark karein.': 'No department is assigned to you. Please contact the Chairman.',
  'Account band hai. Chairman se sampark karein.': 'This account is disabled. Please contact the Chairman.',
  'Asvikar karne ka karan likhein': 'Write the reason for rejection',
  'Bahut zyada koshish. 15 minute baad try karein.': 'Too many attempts. Try again after 15 minutes.',
  'Bahut zyada login koshish. 15 minute baad try karein.': 'Too many login attempts. Try again after 15 minutes.',
  'Bahut zyada requests. Thodi der baad koshish karein.': 'Too many requests. Please try again in a while.',
  'Bahut zyada shikayatein ek saath. Kripya 1 ghante baad koshish karein.': 'Too many complaints at once. Please try again after 1 hour.',
  'Band shikayat ko sirf Chairman badal sakte hain': 'Only the Chairman can change a closed complaint',
  'Dhanyavaad! Aapka feedback darj ho gaya.': 'Thank you! Your feedback has been recorded.',
  'Dobara koshish karein': 'Please try again',
  'Email abhi nahi bhej paye. Thodi der baad koshish karein ya Chairman se password reset karvaayein.':
    'Could not send the email right now. Try again later or ask the Chairman to reset your password.',
  'Email sahi nahi hai': 'Email is not valid',
  'Email save ho gaya': 'Email saved',
  'Feedback sirf samadhan hone ke baad de sakte hain': 'Feedback can be given only after the complaint is resolved',
  'Galat request': 'Invalid request',
  'Har QR ka naam / jagah likhein': 'Write a name / place for every QR',
  'Hindi aur English naam dono likhein': 'Write both the Hindi and English names',
  'Is kaam ki anumati nahi hai': 'You are not allowed to do this',
  'Kam se kam ek QR ki jaankari dein': 'Give details for at least one QR',
  'Login zaroori hai': 'Login required',
  'Mobile number sahi nahi': 'Mobile number is not valid',
  'Naam / jagah likhein': 'Write a name / place',
  'Naam likhein': 'Write the name',
  'Naya password kam se kam 8 akshar ka ho, jisme letter aur number dono hon':
    'The new password must be at least 8 characters with both letters and numbers',
  'Note jud gaya': 'Note added',
  'Note likhein': 'Write a note',
  'OTP galat hai ya expire ho gaya. Naya OTP mangaayein.': 'The OTP is wrong or expired. Request a new OTP.',
  'Password 8+ akshar, letter + number dono': 'Password: 8+ characters with both letters and numbers',
  'Password badal gaya': 'Password changed',
  'Password badal gaya. Ab naye password se login karein.': 'Password changed. Log in with your new password.',
  'Password galat hai': 'Wrong password',
  'Password reset ho gaya': 'Password has been reset',
  'Photo chunein': 'Choose a photo',
  'Photo file sahi nahi hai': 'The photo file is not valid',
  'Photo update ho gayi': 'Photo updated',
  'Photo upload me dikkat': 'Problem uploading the photo',
  'Priority sahi nahi': 'Invalid priority',
  'Priority update ho gayi': 'Priority updated',
  'Pura pata likhein': 'Write the full address',
  'Purana password galat hai': 'Current password is wrong',
  'QR delete ho gaya': 'QR code deleted',
  'QR nahi mila': 'QR not found',
  'QR update ho gaya': 'QR updated',
  'Sahi 10 ankon ka mobile number likhein': 'Enter a valid 10-digit mobile number',
  'Samadhan ka vivran likhein': 'Describe the resolution',
  'Samasya ka sankshipt vivran likhein': 'Write a short title for the problem',
  'Samasya ka vistar se vivran likhein (kam se kam 10 akshar)': 'Describe the problem in detail (at least 10 characters)',
  'Server me dikkat aayi, thodi der baad koshish karein': 'Server error, please try again in a while',
  'Session expire ho gaya, dobara login karein': 'Session expired, please log in again',
  'Session invalid hai, dobara login karein': 'Session is invalid, please log in again',
  'Settings save ho gayi': 'Settings saved',
  'Shikayat delete ho gayi': 'Complaint deleted',
  'Shikayat dobara khol di gayi hai. Vibhag phir se karyavahi karega.': 'The complaint has been reopened. The department will act on it again.',
  'Shikayat nahi mili': 'Complaint not found',
  'Shikayat nahi mili. Ticket number aur mobile jaanch lein.': 'Complaint not found. Check the ticket number and mobile.',
  'Shikayat pehle hi 2 baar dobara khul chuki hai, isliye ab band kar di gayi. Aapki rating Chairman tak pahunch gayi hai.':
    'The complaint has already been reopened twice, so it is now closed. Your rating has reached the Chairman.',
  'Shikayat pehle se isi vibhag me hai': 'The complaint is already in this department',
  'Shikayat safaltapurvak darj ho gayi': 'Complaint filed successfully',
  'Sirf JPG, PNG ya WEBP photo allowed hai': 'Only JPG, PNG or WEBP photos are allowed',
  'Sthiti update ho gayi': 'Status updated',
  'Sub-admin ban gaya': 'Sub-admin created',
  'Sub-admin hata diya gaya': 'Sub-admin deleted',
  'Sub-admin nahi mila': 'Sub-admin not found',
  'Ticket number aur mobile number likhein': 'Enter the ticket number and mobile number',
  'Transfer ka karan likhein': 'Write the reason for the transfer',
  'Update ho gaya': 'Updated',
  'User nahi mila': 'User not found',
  'Username aur password likhein': 'Enter username and password',
  'Username ya password galat hai': 'Wrong username or password',
  'Username: 3+ akshar, sirf a-z 0-9 _ .': 'Username: 3+ characters, only a-z 0-9 _ .',
  'Vibhag chunein': 'Select a department',
  'Vibhag delete ho gaya': 'Department deleted',
  'Vibhag jud gaya': 'Department added',
  'Vibhag nahi mila': 'Department not found',
  'Vibhag sahi nahi hai': 'Invalid department',
  'Vibhag update ho gaya': 'Department updated',
  'Ward delete ho gaya': 'Ward deleted',
  'Ward jud gaya': 'Ward added',
  'Ward nahi mila': 'Ward not found',
  'Ward number aur naam likhein': 'Enter the ward number and name',
  'Ward update ho gaya': 'Ward updated',
  'Ward ya vibhag sahi nahi': 'Invalid ward or department',
  'Ye QR code band hai. Aap fir bhi niche form bhar sakte hain.': 'This QR code is disabled. You can still fill in the form below.',
  'Ye email kisi aur account me hai': 'This email is used by another account',
  'Ye shikayat aapke vibhag ki nahi hai': 'This complaint does not belong to your department',
  'Ye status set karne ki anumati nahi hai': 'You are not allowed to set this status',
  'Ye username pehle se hai': 'This username already exists',
  'Ye vibhag pehle se hai': 'This department already exists',
  'Ye ward number pehle se hai': 'This ward number already exists',
};

// Jin messages me number / naam aata hai
const PATTERNS = [
  [/^Ek mobile number se 24 ghante me (\d+) se zyada shikayat nahi kar sakte$/, (m) => `You cannot file more than ${m[1]} complaints from one mobile number in 24 hours`],
  [/^Account (\d+) minute ke liye lock hai \(galat password\)\.$/, (m) => `Account locked for ${m[1]} minutes (wrong password).`],
  [/^Agar ye account mojood hai aur usme email darj hai, to (\d+) minute ke liye OTP email par bhej diya gaya hai\.$/,
    (m) => `If this account exists and has an email, an OTP valid for ${m[1]} minutes has been sent to it.`],
  [/^(\d+) QR ban gaye$/, (m) => `${m[1]} QR codes created`],
  [/^Is vibhag me (\d+) shikayat hai\. Pehle unhe doosre vibhag me bhejein ya delete karein, ya vibhag ko band \(inactive\) kar dein\.$/,
    (m) => `This department has ${m[1]} complaint(s). Transfer or delete them first, or make the department inactive.`],
  [/^Is vibhag me (\d+) adhikari hai\. Pehle unhe hatayein ya doosre vibhag me daalein\.$/,
    (m) => `This department has ${m[1]} officer(s). Remove them or move them to another department first.`],
  [/^Photo (\d+)MB se chhoti honi chahiye$/, (m) => `Photo must be smaller than ${m[1]}MB`],
];

function toEnglish(msg) {
  if (typeof msg !== 'string') return msg;
  if (EXACT[msg]) return EXACT[msg];
  for (const [rx, fn] of PATTERNS) {
    const m = rx.exec(msg);
    if (m) return fn(m);
  }
  return msg;
}

/** Express middleware: req.lang set karta hai aur English me message badalta hai */
function langMiddleware(req, res, next) {
  req.lang = String(req.get('x-lang') || '').toLowerCase() === 'en' ? 'en' : 'hi';
  if (req.lang === 'en') {
    const json = res.json.bind(res);
    res.json = (body) => {
      if (body && typeof body === 'object' && !Array.isArray(body)) {
        if (typeof body.message === 'string') body = { ...body, message: toEnglish(body.message) };
        if (Array.isArray(body.errors)) body = { ...body, errors: body.errors.map(toEnglish) };
      }
      return json(body);
    };
  }
  next();
}

module.exports = { langMiddleware, toEnglish };
