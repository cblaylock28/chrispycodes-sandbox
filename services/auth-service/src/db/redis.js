const Redis = require('ioredis');

const redisHost = process.env.REDIS_HOST || 'localhost';
const redisPort = parseInt(process.env.REDIS_PORT || '6379', 10);
const redisPassword = process.env.REDIS_PASSWORD || undefined;

let redisClient = null;
let isConnected = false;

// In-memory fallback map if Redis is not reachable during local dev
const fallbackStore = new Map();

try {
  redisClient = new Redis({
    host: redisHost,
    port: redisPort,
    password: redisPassword,
    retryStrategy: (times) => {
      if (times > 3) {
        console.warn('[Redis] Connection failed after 3 retries, using in-memory store fallback');
        return null; // Stop retrying
      }
      return Math.min(times * 100, 2000);
    },
    lazyConnect: true
  });

  redisClient.connect().then(() => {
    isConnected = true;
    console.log(`[Redis] Connected to ${redisHost}:${redisPort}`);
  }).catch((err) => {
    console.warn(`[Redis] Cannot connect to ${redisHost}:${redisPort} (${err.message}). Using in-memory fallback.`);
    isConnected = false;
  });

  redisClient.on('error', (err) => {
    isConnected = false;
  });

  redisClient.on('connect', () => {
    isConnected = true;
  });
} catch (e) {
  console.warn('[Redis] Initialization exception. Using in-memory fallback.');
}

async function setSession(sessionId, data, ttlSeconds = 86400) {
  if (isConnected && redisClient) {
    try {
      await redisClient.set(`session:${sessionId}`, JSON.stringify(data), 'EX', ttlSeconds);
      return;
    } catch (err) {
      console.warn('[Redis] setSession error, falling back to memory:', err.message);
    }
  }
  fallbackStore.set(sessionId, { data, expiresAt: Date.now() + ttlSeconds * 1000 });
}

async function getSession(sessionId) {
  if (isConnected && redisClient) {
    try {
      const raw = await redisClient.get(`session:${sessionId}`);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      console.warn('[Redis] getSession error, falling back to memory:', err.message);
    }
  }
  const entry = fallbackStore.get(sessionId);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    fallbackStore.delete(sessionId);
    return null;
  }
  return entry.data;
}

async function deleteSession(sessionId) {
  if (isConnected && redisClient) {
    try {
      await redisClient.del(`session:${sessionId}`);
      return;
    } catch (err) {
      console.warn('[Redis] deleteSession error:', err.message);
    }
  }
  fallbackStore.delete(sessionId);
}

function getRedisStatus() {
  return {
    connected: isConnected,
    host: redisHost,
    port: redisPort,
    mode: isConnected ? 'redis' : 'in-memory-fallback',
    inMemoryKeysCount: fallbackStore.size
  };
}

module.exports = {
  setSession,
  getSession,
  deleteSession,
  getRedisStatus
};
