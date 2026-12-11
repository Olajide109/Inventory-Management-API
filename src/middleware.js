const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing token' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireRole(...roles) {
  return (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res.status(403).json({ error: 'You do not have permission to do this' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const map = {
    '23505': [409, 'A record with that unique value already exists'],
    '23503': [409, 'Referenced record does not exist, or this record is still in use'],
    '22P02': [400, 'Invalid value in request'],
    '23514': [400, 'A value is outside the allowed range'],
  };
  if (map[err.code]) return res.status(map[err.code][0]).json({ error: map[err.code][1] });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
}

module.exports = { authenticate, requireRole, errorHandler }