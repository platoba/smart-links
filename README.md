# SmartLinks ⚡

> Intelligent URL shortener with automatic affiliate link injection and real-time click analytics.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)](https://www.typescriptlang.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg)](https://www.docker.com/)

## 🎮 Live Demo

**Try it → [sl.omellody.com](https://sl.omellody.com)**

---

## What It Does

SmartLinks isn't just a URL shortener. It automatically detects e-commerce URLs and injects affiliate tracking parameters — turning every shared link into a potential revenue source.

```
Input:  https://www.amazon.com/dp/B09V3KXJPB
Output: https://sl.omellody.com/a3Kx9p  (with your affiliate tag injected)
```

Every click is tracked: geo, device, browser, referrer — all in real-time.

## Features

- 🔗 **Smart Shortening** — Base62 encoded, 6-char codes (56B+ combinations)
- 💰 **Auto Affiliate Injection** — Detects Amazon/AliExpress/Shopify and adds tracking
- 📊 **Real-time Analytics** — Geo, device, OS, browser, referrer tracking
- ⚡ **Redis-cached Redirects** — Sub-millisecond 302 redirects
- 🔑 **API Key Auth** — Rate-limited per plan (Free/Pro/Enterprise)
- 📦 **Bulk Creation** — CSV import or batch API
- 🎨 **Dashboard** — Chart.js powered analytics UI

## Quick Start

```bash
git clone https://github.com/platoba/smart-links.git
cd smart-links
cp .env.example .env
docker compose up -d
```

## API

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/shorten` | Create short link |
| `GET` | `/:code` | Redirect (302) + track click |
| `GET` | `/api/links` | List your links (paginated) |
| `GET` | `/api/links/:id/stats` | Link analytics |
| `POST` | `/api/bulk` | Batch create links |
| `DELETE` | `/api/links/:id` | Delete link |

### Create a Short Link

```bash
curl -X POST https://sl.omellody.com/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.amazon.com/dp/B09V3KXJPB"}'

# Response:
# {"short_url": "https://sl.omellody.com/a3Kx9p", "code": "a3Kx9p"}
```

## Use Cases

- **Affiliate Marketers** — Auto-monetize every link you share
- **Social Media Managers** — Track clicks across platforms
- **Newsletter Authors** — Measure engagement per link
- **E-commerce Teams** — A/B test different product URLs

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js 20 + TypeScript |
| API | Fastify |
| Database | PostgreSQL 16 |
| Cache | Redis 7 |
| Analytics | Chart.js |
| Deploy | Docker Compose |

## License

MIT © 2026

---

**⭐ Star this repo if you find it useful!**

Made with ❤️ by [platoba](https://github.com/platoba)
