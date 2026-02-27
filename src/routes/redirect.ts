import { FastifyInstance } from 'fastify';
import { query, queryOne } from '../db';
import { getCachedUrl, setCachedUrl } from '../redis';
import { lookupIP } from '../utils/geoip';
import { parseUserAgent } from '../utils/useragent';

export async function redirectRoute(app: FastifyInstance) {
  // GET /:code — 302 redirect + record click
  app.get<{ Params: { code: string } }>('/:code', async (req, reply) => {
    const { code } = req.params;

    // Skip API and static paths
    if (code.startsWith('api') || code === 'favicon.ico' || code === 'dashboard') {
      return reply.code(404).send({ error: 'Not found' });
    }

    // Try Redis cache first
    let redirectUrl = await getCachedUrl(code);

    if (!redirectUrl) {
      // Fallback to DB
      const link = await queryOne<{ id: number; original_url: string; affiliate_url: string | null }>(
        'SELECT id, original_url, affiliate_url FROM s2.links WHERE code = $1',
        [code]
      );

      if (!link) {
        return reply.code(404).send({ error: 'Short link not found' });
      }

      redirectUrl = link.affiliate_url || link.original_url;
      // Cache for next time
      await setCachedUrl(code, redirectUrl);
    }

    // Record click asynchronously (don't block redirect)
    recordClick(code, req.ip, req.headers['user-agent'], req.headers['referer'] || req.headers['referrer']).catch(() => {});

    return reply.redirect(302, redirectUrl);
  });
}

async function recordClick(code: string, ip: string, ua: string | undefined, referrer: string | string[] | undefined) {
  try {
    const link = await queryOne<{ id: number }>('SELECT id FROM s2.links WHERE code = $1', [code]);
    if (!link) return;

    const geo = lookupIP(ip);
    const device = parseUserAgent(ua);
    const ref = Array.isArray(referrer) ? referrer[0] : (referrer || '');

    await query(
      `INSERT INTO s2.clicks (link_id, ip, country, city, device, os, browser, referrer)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [link.id, ip, geo.country, geo.city, device.device, device.os, device.browser, ref]
    );

    // Increment click counter
    await query('UPDATE s2.links SET clicks_count = clicks_count + 1 WHERE id = $1', [link.id]);
  } catch (err) {
    console.error('[Click] Failed to record:', err);
  }
}
