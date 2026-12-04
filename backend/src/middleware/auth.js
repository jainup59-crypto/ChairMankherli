const jwt = require('jsonwebtoken');
const { Admin } = require('../models');

function signToken(admin) {
  return jwt.sign(
    { sub: admin.id, role: admin.role, dept: admin.department_id, tv: admin.token_version },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

/**
 * JWT verify karta hai + DB se check karta hai ki account active hai
 * aur token_version match karta hai (password change / deactivate par purane token band).
 */
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Login zaroori hai' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Session expire ho gaya, dobara login karein' });
  }

  const admin = await Admin.findOne(
    { id: Number(payload.sub) },
    { _id: 0, id: 1, name: 1, username: 1, mobile: 1, email: 1, role: 1, department_id: 1, is_active: 1, token_version: 1 }
  ).lean();
  if (!admin || !admin.is_active || admin.token_version !== payload.tv) {
    return res.status(401).json({ message: 'Session invalid hai, dobara login karein' });
  }
  if (admin.role === 'subadmin' && !admin.department_id) {
    return res.status(403).json({ message: 'Aapko koi vibhag assign nahi hai. Chairman se sampark karein.' });
  }
  req.admin = admin;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return res.status(403).json({ message: 'Is kaam ki anumati nahi hai' });
    }
    next();
  };
}

module.exports = { signToken, requireAuth, requireRole };
