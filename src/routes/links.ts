import { FastifyInstance } from 'fastify';
import { query, queryOne } from '../db';
import { generateCode, isValidUrl, isValidSlug } from '../utils/shortcode';
import { injectAffiliate } from '../services/affiliate';
import { setCachedUrl, invalidateCache } from '../redis';
import { authenticate, AuthUser } from '../middleware/auth';
import { config } from '../config';

interface ShortenBody {
  url: string;
  slug?: string;
}

interface BulkBody {
  urls: string[];
}

export async function linkRoutes(app: FastifyInstance) {
  // POST /api/shorten — Create short link
  app.post<{ Body: ShortenBody }>('/api/shorten', {
    preHandler: authenticate,
  }, async (req, reply) => {
    const { url, slug } = req.body;
    const user = (req as any).user as AuthUser;

    if (!url || !isValidUrl(url)) {
      return reply.code(400).send({ error: 'Invalid URL' });
    }

    if (slug && !isValidSlug(slug)) {
      return reply.code(400).send({ error: 'Invalid slug. Use 3-20 chars: a-z, A-Z, 0-9, _, -' });
    }

    // Check custom slug collision
    if (slug) {
      const existing = await queryOne('SELECT id FROM s2.links WHERE code = $1', [slug]);
      if (existing) {
        return reply.code(409).send({ error: 'Slug already taken' });
      }
    }

    // Generate unique code with collision retry
    let code = slug || generateCode();
    if (!slug) {
      let retries = 0;
      while (retries < 5) {
        const existing = await queryOne('SELECT id FROM s2.links WHERE code = $1', [code]);
        if (!existing) break;
        code = generateCode();
        retries++;
      }
    }

    // Affiliate injection
    const { affiliateUrl, provider } = injectAffiliate(url);
    const redirectUrl = affiliateUrl || url;

    const link = await queryOne(
      `INSERT INTO s2.links (code, original_url, affiliate_url, user_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, code, original_url, affiliate_url, clicks_count, created_at`,
      [code, url, affiliateUrl, user.id]
    );

    // Pre-cache the redirect target
    await setCachedUrl(code, redirectUrl);

    return {
      ...link,
      short_url: `${config.baseUrl}/${code}`,
      affiliate_provider: provider,
    };
  });

  // POST /api/bulk — Bulk create short links
  app.post<{ Body: BulkBody }>('/api/bulk', {
    preHandler: authenticate,
  }, async (req, reply) => {
    const { urls } = req.body;
    const user = (req as any).user as AuthUser;

    if (!Array.isArray(urls) || urls.length === 0) {
      return reply.code(400).send({ error: 'Provide an array of urls' });
    }
    if (urls.length > 100) {
      return reply.code(400).send({ error: 'Max 100 URLs per batch' });
    }

    const results = [];
    for (const url of urls) {
      if (!isValidUrl(url)) {
        results.push({ url, error: 'Invalid URL' });
        continue;
      }

      let code = generateCode();
      let retries = 0;
      while (retries < 5) {
        const existing = await queryOne('SELECT id FROM s2.links WHERE code = $1', [code]);
        if (!existing) break;
        code = generateCode();
        retries++;
      }

      const { affiliateUrl, provider } = injectAffiliate(url);
      const link = await queryOne(
        `INSERT INTO s2.links (code, original_url, affiliate_url, user_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id, code, original_url, affiliate_url, created_at`,
        [code, url, affiliateUrl, user.id]
      );

      await setCachedUrl(code, affiliateUrl || url);
      results.push({ ...link, short_url: `${config.baseUrl}/${code}`, affiliate_provider: provider });
    }

    return { created: results.filter(r => !('error' in r)).length, results };
  });

  // GET /api/links — List user's links (paginated)
  app.get<{ Querystring: { page?: string; limit?: string } }>('/api/links', {
    preHandler: authenticate,
  }, async (req) => {
    const user = (req as any).user as AuthUser;
    const page = Math.max(1, parseInt(req.query.page || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20')));
    const offset = (page - 1) * limit;

    const links = await query(
      `SELECT id, code, original_url, affiliate_url, clicks_count, created_at
       FROM s2.links WHERE user_id = $1
       ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [user.id, limit, offset]
    );

    const [{ count }] = await query(
      'SELECT COUNT(*)::int as count FROM s2.links WHERE user_id = $1',
      [user.id]
    );

    return {
      links: links.map(l => ({ ...l, short_url: `${config.baseUrl}/${l.code}` })),
      pagination: { page, limit, total: count, pages: Math.ceil(count / limit) },
    };
  });

  // GET /api/links/:id/stats — Link statistics
  app.get<{ Params: { id: string } }>('/api/links/:id/stats', {
    preHandler: authenticate,
  }, async (req, reply) => {
    const user = (req as any).user as AuthUser;
    const linkId = parseInt(req.params.id);

    const link = await queryOne(
      'SELECT * FROM s2.links WHERE id = $1 AND user_id = $2',
      [linkId, user.id]
    );
    if (!link) return reply.code(404).send({ error: 'Link not found' });

    // Clicks by day (last 30 days)
    const byDay = await query(
      `SELECT DATE(created_at) as date, COUNT(*)::int as clicks
       FROM s2.clicks WHERE link_id = $1 AND created_at > NOW() - INTERVAL '30 days'
       GROUP BY DATE(created_at) ORDER BY date`,
      [linkId]
    );

    // Clicks by hour (last 24h)
    const byHour = await query(
      `SELECT EXTRACT(HOUR FROM created_at)::int as hour, COUNT(*)::int as clicks
       FROM s2.clicks WHERE link_id = $1 AND created_at > NOW() - INTERVAL '24 hours'
       GROUP BY hour ORDER BY hour`,
      [linkId]
    );

    // By country
    const byCountry = await query(
      `SELECT country, COUNT(*)::int as clicks
       FROM s2.clicks WHERE link_id = $1
       GROUP BY country ORDER BY clicks DESC LIMIT 20`,
      [linkId]
    );

    // By device
    const byDevice = await query(
      `SELECT device, COUNT(*)::int as clicks
       FROM s2.clicks WHERE link_id = $1
       GROUP BY device ORDER BY clicks DESC`,
      [linkId]
    );

    // By browser
    const byBrowser = await query(
      `SELECT browser, COUNT(*)::int as clicks
       FROM s2.clicks WHERE link_id = $1
       GROUP BY browser ORDER BY clicks DESC LIMIT 10`,
      [linkId]
    );

    // By referrer
    const byReferrer = await query(
      `SELECT referrer, COUNT(*)::int as clicks
       FROM s2.clicks WHERE link_id = $1 AND referrer IS NOT NULL AND referrer != ''
       GROUP BY referrer ORDER BY clicks DESC LIMIT 10`,
      [linkId]
    );

    return {
      link: { ...link, short_url: `${config.baseUrl}/${link.code}` },
      stats: { byDay, byHour, byCountry, byDevice, byBrowser, byReferrer },
    };
  });

  // DELETE /api/links/:id
  app.delete<{ Params: { id: string } }>('/api/links/:id', {
    preHandler: authenticate,
  }, async (req, reply) => {
    const user = (req as any).user as AuthUser;
    const linkId = parseInt(req.params.id);

    const link = await queryOne(
      'SELECT code FROM s2.links WHERE id = $1 AND user_id = $2',
      [linkId, user.id]
    );
    if (!link) return reply.code(404).send({ error: 'Link not found' });

    await query('DELETE FROM s2.links WHERE id = $1', [linkId]);
    await invalidateCache(link.code);

    return { deleted: true };
  });
}
