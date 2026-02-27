import Fastify from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import rateLimit from '@fastify/rate-limit';
import { resolve } from 'path';
import { config } from './config';
import { redis } from './redis';
import { pool } from './db';
import { initGeoIP } from './utils/geoip';
import { linkRoutes } from './routes/links';
import { redirectRoute } from './routes/redirect';

const app = Fastify({
  logger: {
    level: 'info',
    transport: {
      target: 'pino-pretty',
      options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
    },
  },
  trustProxy: true,
});

async function start() {
  // Plugins
  await app.register(cors, { origin: true });
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
    keyGenerator: (req) => req.headers['x-api-key'] as string || req.ip,
  });

  // Serve dashboard
  await app.register(fastifyStatic, {
    root: resolve(__dirname, '../web'),
    prefix: '/dashboard',
  });

  // Health check
  app.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  }));

  // API routes
  await app.register(linkRoutes);

  // Redirect route (must be last — catches /:code)
  await app.register(redirectRoute);

  // Init services
  await initGeoIP();
  try {
    await redis.connect();
    console.log('[Redis] Connected');
  } catch (err) {
    console.warn('[Redis] Not available, running without cache');
  }

  // Verify DB connection
  try {
    await pool.query('SELECT 1');
    console.log('[DB] Connected to PostgreSQL');
  } catch (err) {
    console.error('[DB] Connection failed:', err);
    process.exit(1);
  }

  // Start server
  await app.listen({ port: config.port, host: config.host });
  console.log(`\n🔗 S2 Smart Links running on ${config.baseUrl}`);
  console.log(`📊 Dashboard: ${config.baseUrl}/dashboard/`);
}

// Graceful shutdown
const shutdown = async () => {
  console.log('\nShutting down...');
  await app.close();
  await pool.end();
  redis.disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
