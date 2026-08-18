const jwt = require('jsonwebtoken');
let newrelic;
try {
  newrelic = require('newrelic');
} catch {
  newrelic = null;
}
const { getSession } = require('../db/redis');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_signing_key_for_chrispycodes_sandbox_32char';

async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Missing Authorization header with Bearer token'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const session = await getSession(decoded.sessionId);

    if (!session) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Session expired or invalidated'
      });
    }

    req.user = session;
    req.sessionId = decoded.sessionId;

    // Attach custom New Relic APM attributes for telemetry
    if (newrelic && typeof newrelic.addCustomAttributes === 'function') {
      newrelic.addCustomAttributes({
        'user.id': session.id,
        'user.email': session.email,
        'user.role': session.role,
        'session.id': decoded.sessionId
      });
    }

    next();
  } catch (err) {
    if (newrelic && typeof newrelic.noticeError === 'function') {
      newrelic.noticeError(err, { customAttribute: 'auth_jwt_verification_failed' });
    }
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid or expired token'
    });
  }
}

module.exports = {
  authenticateToken,
  JWT_SECRET
};
