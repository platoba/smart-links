import UAParser from 'ua-parser-js';

export interface DeviceInfo {
  device: string;  // mobile, tablet, desktop, bot
  os: string;
  browser: string;
}

export function parseUserAgent(ua: string | undefined): DeviceInfo {
  if (!ua) return { device: 'unknown', os: 'unknown', browser: 'unknown' };

  const parser = new UAParser(ua);
  const result = parser.getResult();

  let device = 'desktop';
  if (result.device.type === 'mobile') device = 'mobile';
  else if (result.device.type === 'tablet') device = 'tablet';
  else if (/bot|crawl|spider|slurp/i.test(ua)) device = 'bot';

  return {
    device,
    os: result.os.name || 'unknown',
    browser: result.browser.name || 'unknown',
  };
}
