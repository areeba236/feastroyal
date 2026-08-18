const jwt = require('jsonwebtoken');

// NOTE: In production, set JWT_SECRET as an environment variable instead of
// relying on this default value.
const SECRET = process.env.JWT_SECRET || 'feastroyal_dev_secret_change_me';

function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, SECRET, { expiresIn: '7d' });
}

function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Not authenticated' });
  try {
    const payload = jwt.verify(token, SECRET);
    req.userId = payload.id;
    next();
  } catch (e) {
    return res.status(401).json({ message: 'Invalid or expired session, please sign in again.' });
  }
}

module.exports = { signToken, authRequired, SECRET };
