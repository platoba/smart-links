# SmartLinks ⚡

> Intelligent URL shortener with automatic affiliate link injection and real-time click analytics.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)](https://www.typescriptlang.org/)

## What It Does

SmartLinks isn't just a URL shortener. It automatically detects e-commerce URLs and injects affiliate tracking parameters — turning every shared link into a potential revenue source.

**Shorten any URL → Auto-detect e-commerce links → Inject affiliate params → Track every click**

## Features

- 🔗 **Smart Shortening** — Base62 encoded short codes (6 chars = 56B combinations)
- 💰 **Affiliate Auto-Injection** — Detects Amazon, AliExpress, Shopify links and adds tracking
- 📊 **Real-time Analytics** — Geo, device, OS, browser, referrer tracking
- ⚡ **Redis-cached Redirects** — Sub-millisecond 302 redirects for hot links
- 🔑 **API Key Auth** — Rate-limited per plan (Free/Pro/Enterprise)
- 📦 **Bulk Creation** — CSV import or batch API
- 🎨 **Dashboard** — Chart.js powered analytics UI

## Quick Start

```bash
git clone https://github.com/platoba/smart-links.git
cd smart-links

cp .env.example .env
# Edit .env

docker compose up -d
```

## API

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/shorten` | Create short link |
| GET | `/:code` | Redirect (302) + track click |
| GET | `/api/links` | List your links (paginated) |
| GET | `/api/links/:id/stats` | Link analytics |
| POST | `/api/bulk` | Batch create links |
| DELETE | `/api/links/:id` | Delete link |

### Create a Short Link

```bash
curl -X POST http://localhost:3400/api/shorten \
  -H "X-API-Key: your_key" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://amazon.com/dp/B09V3KXJPB", "slug": "my-deal"}'
```

Response:
```json
{
  "code": "my-deal",
  "shortUrl": "http://localhost:3400/my-deal",
  "originalUrl": "https://amazon.com/dp/B09V3KXJPB",
  "affiliateInjected": true
}
```

## How Affiliate Injection Works

```
User submits: amazon.com/dp/B09V3KXJPB
                    ↓
SmartLinks detects: Amazon product URL
                    ↓
Auto-injects: ?tag=your-affiliate-tag-20
                    ↓
Redirects to: amazon.com/dp/B09V3KXJPB?tag=your-affiliate-tag-20
```

Supports: Amazon, AliExpress, PartnerMatic, LinkHaiTao. Easy to extend.

## Tech Stack

- **API**: Fastify + TypeScript
- **Cache**: Redis (redirect targets)
- **Database**: PostgreSQL (links, clicks, users)
- **Analytics**: GeoIP + User-Agent parsing
- **Frontend**: Tailwind CSS + Chart.js

## License

MIT © 2026
