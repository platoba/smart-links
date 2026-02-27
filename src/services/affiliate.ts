import { config } from '../config';

interface AffiliateResult {
  affiliateUrl: string | null;
  provider: string | null;
}

// Domain patterns for affiliate networks
const AMAZON_DOMAINS = [
  'amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.fr', 'amazon.it',
  'amazon.es', 'amazon.co.jp', 'amazon.ca', 'amazon.com.au', 'amazon.in',
  'amazon.com.br', 'amazon.com.mx', 'amazon.sg', 'amazon.ae', 'amazon.sa',
  'amzn.to',
];

const ALIEXPRESS_DOMAINS = ['aliexpress.com', 'aliexpress.ru', 'aliexpress.us'];

const SHOPIFY_INDICATORS = [
  '/products/', '/collections/', '/cart',
];

// PartnerMatic supported domains (Amazon, major retailers)
const PARTNERMATIC_DOMAINS = [...AMAZON_DOMAINS, 'walmart.com', 'target.com', 'bestbuy.com'];

// LinkHaiTao supported domains (Chinese cross-border e-commerce)
const LINKHAITAO_DOMAINS = [...ALIEXPRESS_DOMAINS, 'banggood.com', 'gearbest.com', 'dhgate.com'];

function getDomain(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function matchesDomain(hostname: string, domains: string[]): boolean {
  return domains.some(d => hostname === d || hostname.endsWith('.' + d));
}

function isShopifySite(url: string): boolean {
  return SHOPIFY_INDICATORS.some(p => url.includes(p));
}

/**
 * Inject PartnerMatic affiliate tracking
 * Uses deep-link format: https://partnermatic.com/deep?token=...&channel=...&url=...
 */
function injectPartnerMatic(originalUrl: string): string {
  const { token, channel } = config.affiliate.partnermatic;
  return `https://partnermatic.com/deep?token=${token}&channel=${channel}&url=${encodeURIComponent(originalUrl)}`;
}

/**
 * Inject LinkHaiTao affiliate tracking
 * Uses redirect format: https://www.linkhaitao.com/tracking?token=...&medium_id=...&url=...
 */
function injectLinkHaiTao(originalUrl: string): string {
  const { token, mediumId } = config.affiliate.linkhaitao;
  return `https://www.linkhaitao.com/tracking?token=${token}&medium_id=${mediumId}&url=${encodeURIComponent(originalUrl)}`;
}

/**
 * Detect e-commerce URL and inject appropriate affiliate tracking
 */
export function injectAffiliate(originalUrl: string): AffiliateResult {
  const domain = getDomain(originalUrl);
  if (!domain) return { affiliateUrl: null, provider: null };

  // PartnerMatic: Amazon + major US retailers
  if (matchesDomain(domain, PARTNERMATIC_DOMAINS)) {
    return {
      affiliateUrl: injectPartnerMatic(originalUrl),
      provider: 'partnermatic',
    };
  }

  // LinkHaiTao: AliExpress + Chinese cross-border
  if (matchesDomain(domain, LINKHAITAO_DOMAINS)) {
    return {
      affiliateUrl: injectLinkHaiTao(originalUrl),
      provider: 'linkhaitao',
    };
  }

  // Shopify stores — use PartnerMatic as default
  if (isShopifySite(originalUrl)) {
    return {
      affiliateUrl: injectPartnerMatic(originalUrl),
      provider: 'partnermatic',
    };
  }

  return { affiliateUrl: null, provider: null };
}
