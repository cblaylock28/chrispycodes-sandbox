const express = require('express');
const router = express.Router();
const { getRedisStatus } = require('../db/redis');

router.get('/health', (req, res) => {
  let nrAgentActive = false;
  try {
    const nr = require('newrelic');
    nrAgentActive = !!(nr && nr.agent);
  } catch {
    nrAgentActive = false;
  }

  const redisInfo = getRedisStatus();

  return res.status(200).json({
    status: 'healthy',
    service: 'auth-service',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    memoryUsageMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
    redis: redisInfo,
    newrelic: {
      configured: Boolean(process.env.NEW_RELIC_LICENSE_KEY),
      agentActive: nrAgentActive,
      appName: process.env.NEW_RELIC_APP_NAME || 'chrispycodes-auth-service',
      distributedTracing: process.env.NEW_RELIC_DISTRIBUTED_TRACING_ENABLED !== 'false'
    }
  });
});

module.exports = router;
