const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
let newrelic;
try {
  newrelic = require('newrelic');
} catch {
  newrelic = null;
}
const { setSession, getSession, deleteSession } = require('../db/redis');
const { authenticateToken, JWT_SECRET } = require('../middleware/auth');

// Seed Mock Users
const USERS = [
  { id: 'usr_001', email: 'admin@chrispycodes.io', password: 'password123', name: 'Chris Admin', role: 'admin' },
  { id: 'usr_002', email: 'user@chrispycodes.io', password: 'password123', name: 'Alice Developer', role: 'developer' },
  { id: 'usr_003', email: 'guest@chrispycodes.io', password: 'password123', name: 'Bob Guest', role: 'viewer' }
];

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        error: 'BadRequest',
        message: 'email and password are required'
      });
    }

    // Match seed user or dynamic user for testing
    let user = USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      // Allow dynamic login for quick testing
      user = {
        id: 'usr_' + crypto.randomBytes(4).toString('hex'),
        email: email.toLowerCase(),
        password: password,
        name: email.split('@')[0],
        role: 'user'
      };
    } else if (user.password !== password) {
      if (newrelic && typeof newrelic.recordCustomEvent === 'function') {
        newrelic.recordCustomEvent('AuthFailed', {
          email,
          reason: 'invalid_password',
          timestamp: Date.now()
        });
      }
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password'
      });
    }

    const sessionId = 'sess_' + crypto.randomBytes(16).toString('hex');
    const userSession = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      loginAt: new Date().toISOString()
    };

    // Save session in Redis / in-memory store (expires in 24 hours)
    await setSession(sessionId, userSession, 86400);

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
        sessionId
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Record custom New Relic custom attributes and events
    if (newrelic) {
      if (typeof newrelic.addCustomAttributes === 'function') {
        newrelic.addCustomAttributes({
          'auth.user_id': user.id,
          'auth.email': user.email,
          'auth.role': user.role,
          'auth.session_id': sessionId
        });
      }
      if (typeof newrelic.recordCustomEvent === 'function') {
        newrelic.recordCustomEvent('UserLoggedIn', {
          userId: user.id,
          email: user.email,
          role: user.role,
          sessionId: sessionId,
          timestamp: Date.now()
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      sessionId,
      user: userSession
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/session
 * Header: Authorization: Bearer <token>
 */
router.get('/session', authenticateToken, async (req, res) => {
  return res.status(200).json({
    authenticated: true,
    sessionId: req.sessionId,
    user: req.user
  });
});

/**
 * POST /api/auth/logout
 * Header: Authorization: Bearer <token>
 */
router.post('/logout', authenticateToken, async (req, res, next) => {
  try {
    await deleteSession(req.sessionId);

    if (newrelic && typeof newrelic.recordCustomEvent === 'function') {
      newrelic.recordCustomEvent('UserLoggedOut', {
        userId: req.user.id,
        sessionId: req.sessionId,
        timestamp: Date.now()
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Session successfully invalidated'
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
