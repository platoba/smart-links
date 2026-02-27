import { existsSync } from 'fs';
import { config } from '../config';

let reader: any = null;

export interface GeoInfo {
  country: string;
  city: string;
}

export async function initGeoIP(): Promise<void> {
  if (!existsSync(config.geoipDbPath)) {
    console.warn('[GeoIP] MaxMind DB not found at', config.geoipDbPath, '— geo lookup disabled');
    return;
  }
  try {
    const maxmind = await import('maxmind');
    reader = await maxmind.open(config.geoipDbPath);
    console.log('[GeoIP] Loaded MaxMind DB');
  } catch (err) {
    console.warn('[GeoIP] Failed to load:', err);
  }
}

export function lookupIP(ip: string): GeoInfo {
  if (!reader) return { country: '--', city: '--' };
  try {
    // Strip IPv6 prefix
    const cleanIp = ip.replace(/^::ffff:/, '');
    const result = reader.get(cleanIp);
    if (!result) return { country: '--', city: '--' };
    return {
      country: result.country?.iso_code || '--',
      city: result.city?.names?.en || '--',
    };
  } catch {
    return { country: '--', city: '--' };
  }
}
