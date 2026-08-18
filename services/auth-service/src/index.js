// ============================================================================
// CRITICAL: New Relic Node.js Agent must be required as the absolute first line!
// ============================================================================
let nr;
try {
  nr = require('newrelic');
  console.log('[New Relic] Node.js Agent initialized');
} catch (e) {
  console.warn('[New Relic] Agent could not be loaded or skipped:', e.message);
}

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const http = require('http');
const jwt = require('jsonwebtoken');

const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@apollo/server/express4');

// Attempt to load New Relic Apollo Server plugin if available
let createNewRelicPlugin;
try {
  createNewRelicPlugin = require('@newrelic/apollo-server-plugin');
} catch (e) {
  console.warn('[New Relic] Apollo plugin optional load notice:', e.message);
}

const authRoutes = require('./routes/auth');
const healthRoutes = require('./routes/health');
const errorHandler = require('./middleware/errorHandler');
const typeDefs = require('./graphql/schema');
const resolvers = require('./graphql/resolvers');
const { getSession } = require('./db/redis');
const { JWT_SECRET } = require('./middleware/auth');

const app = express();
const httpServer = http.createServer(app);
const PORT = process.env.PORT || 3001;

// Global Express Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'traceparent', 'tracestate', 'newrelic']
}));
app.use(express.json());
app.use(morgan('dev'));

// REST API Routes
app.use('/', healthRoutes);
app.use('/api/auth', authRoutes);

// Apollo Server Configuration with New Relic Plugin
async function startApolloServer() {
  const plugins = [];
  if (createNewRelicPlugin && typeof createNewRelicPlugin === 'function') {
    plugins.push(createNewRelicPlugin());
    console.log('[New Relic] Apollo Server Plugin attached');
  }

  const apolloServer = new ApolloServer({
    typeDefs,
    resolvers,
    plugins
  });

  await apolloServer.start();

  app.use(
    '/graphql',
    expressMiddleware(apolloServer, {
      context: async ({ req }) => {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;
        if (!token) return {};

        try {
          const decoded = jwt.verify(token, JWT_SECRET);
          const session = await getSession(decoded.sessionId);
          return { user: session, sessionId: decoded.sessionId };
        } catch {
          return {};
        }
      }
    })
  );

  // Global Error Handler
  app.use(errorHandler);

  httpServer.listen(PORT, () => {
    console.log(`[Auth Service] Running on http://localhost:${PORT}`);
    console.log(`[Auth Service] Healthcheck: http://localhost:${PORT}/health`);
    console.log(`[Auth Service] GraphQL:     http://localhost:${PORT}/graphql`);
  });
}

startApolloServer().catch((err) => {
  console.error('[Auth Service] Fatal startup error:', err);
  process.exit(1);
});
