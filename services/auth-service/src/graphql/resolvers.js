const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { setSession, getSession, deleteSession, getRedisStatus } = require('../db/redis');
const { JWT_SECRET } = require('../middleware/auth');

let newrelic;
try {
  newrelic = require('newrelic');
} catch {
  newrelic = null;
}

const USERS = [
  { id: 'usr_001', email: 'admin@chrispycodes.io', name: 'Chris Admin', role: 'admin' },
  { id: 'usr_002', email: 'user@chrispycodes.io', name: 'Alice Developer', role: 'developer' },
  { id: 'usr_003', email: 'guest@chrispycodes.io', name: 'Bob Guest', role: 'viewer' }
];

const resolvers = {
  Query: {
    me: async (_parent, _args, context) => {
      if (!context.user) return null;
      return context.user;
    },
    users: async () => {
      return USERS;
    },
    health: async () => {
      const redis = getRedisStatus();
      return {
        status: 'healthy',
        service: 'auth-service (graphql)',
        uptime: Math.floor(process.uptime()),
        redisMode: redis.mode
      };
    }
  },
  Mutation: {
    login: async (_parent, { email, password }) => {
      let user = USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!user) {
        user = {
          id: 'usr_' + crypto.randomBytes(4).toString('hex'),
          email: email.toLowerCase(),
          name: email.split('@')[0],
          role: 'user'
        };
      }

      const sessionId = 'sess_' + crypto.randomBytes(16).toString('hex');
      const userSession = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        loginAt: new Date().toISOString()
      };

      await setSession(sessionId, userSession, 86400);

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role, sessionId },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      if (newrelic && typeof newrelic.recordCustomEvent === 'function') {
        newrelic.recordCustomEvent('GraphQLLogin', {
          userId: user.id,
          email: user.email,
          timestamp: Date.now()
        });
      }

      return {
        success: true,
        token,
        sessionId,
        user: userSession,
        message: 'GraphQL Login successful'
      };
    },
    logout: async (_parent, _args, context) => {
      if (context.sessionId) {
        await deleteSession(context.sessionId);
        return true;
      }
      return false;
    }
  }
};

module.exports = resolvers;
