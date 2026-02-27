import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

// Load .env manually (no dotenv dependency)
function loadEnv() {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, 'utf-8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}
loadEnv();

export const config = {
  port: parseInt(process.env.PORT || '3400'),
  host: process.env.HOST || '0.0.0.0',
  baseUrl: process.env.BASE_URL || 'http://localhost:3400',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/infra-db',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  geoipDbPath: process.env.GEOIP_DB_PATH || './data/GeoLite2-City.mmdb',
  affiliate: {
    partnermatic: {
      token: process.env.PARTNERMATIC_TOKEN || '${process.env.PARTNERMATIC_TOKEN}',
      channel: process.env.PARTNERMATIC_CHANNEL || '${process.env.PARTNERMATIC_CHANNEL}',
    },
    linkhaitao: {
      token: process.env.LINKHAITAO_TOKEN || '${process.env.LINKHAITAO_TOKEN}',
      mediumId: process.env.LINKHAITAO_MEDIUM_ID || '${process.env.LINKHAITAO_MEDIUM_ID}',
    },
  },
};
