import type { CycleTLSClient, Cookie } from 'cycletls';
import path from 'path';

export const BROWSER_JA3 =
  '771,4865-4866-4867-49195-49199-49196-49200-52393-52392-49171-49172-156-157-47-53,0-23-65281-10-11-35-16-5-13-18-51-45-43-27-17513,29-23-24,0';

export const BROWSER_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const CHROME_H2 =
  '1:65536,3:1000,4:6291456,6:262144|15663105|0|m,a,s,p';

let clientPromise: Promise<CycleTLSClient> | null = null;

export function getCycleTLS(): Promise<CycleTLSClient> {
  if (!clientPromise) {
    clientPromise = (async () => {
      const initCycleTLS = (await import('cycletls')).default;
      const executablePath = path.join(
        process.cwd(),
        'node_modules',
        'cycletls',
        'dist',
        'index'
      );
      const client = await initCycleTLS({ autoExit: true, executablePath });
      return client;
    })();
  }
  return clientPromise;
}

let sessionCookies: Record<string, string> = {};
let sessionReady = false;
let sessionCreatedAt = 0;
const SESSION_TTL = 5 * 60 * 1000;

function parseCookieHeader(setCookie: string | string[] | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!setCookie) return cookies;
  const values = Array.isArray(setCookie) ? setCookie : [setCookie];
  for (const val of values) {
    const parts = val.split(';')[0];
    const eq = parts.indexOf('=');
    if (eq > 0) {
      cookies[parts.slice(0, eq).trim()] = parts.slice(eq + 1).trim();
    }
  }
  return cookies;
}

function mergeCookies(from: Record<string, string>) {
  Object.assign(sessionCookies, from);
}

export function getCookieString(): string {
  return Object.entries(sessionCookies)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

export async function ensureSession(): Promise<void> {
  if (sessionReady && Date.now() - sessionCreatedAt < SESSION_TTL) return;
  sessionReady = false;
  const client = await getCycleTLS();
  const res = await client.get('https://duck.ai/', {
    ja3: BROWSER_JA3,
    userAgent: BROWSER_UA,
    http2Fingerprint: CHROME_H2,
    headers: {
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Sec-Fetch-User': '?1',
      'Upgrade-Insecure-Requests': '1',
    },
  });
  const sc = res.headers['Set-Cookie'] || res.headers['set-cookie'];
  mergeCookies(parseCookieHeader(sc));
  sessionReady = true;
  sessionCreatedAt = Date.now();
}

export function captureResponseCookies(headers: Record<string, any>) {
  const sc = headers['Set-Cookie'] || headers['set-cookie'];
  mergeCookies(parseCookieHeader(sc));
}

export async function refreshAuth(): Promise<void> {
  const client = await getCycleTLS();
  const cookies = getCookieString();
  const commonHeaders = {
    Accept: '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    Origin: 'https://duck.ai',
    Referer: 'https://duck.ai/',
    'Sec-Fetch-Dest': 'empty',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Site': 'same-origin',
    ...(cookies ? { Cookie: cookies } : {}),
  };

  const tokenRes = await client.get('https://duck.ai/duckchat/v1/auth/token', {
    ja3: BROWSER_JA3,
    userAgent: BROWSER_UA,
    http2Fingerprint: CHROME_H2,
    headers: commonHeaders,
  });
  captureResponseCookies(tokenRes.headers);

  const capRes = await client.get('https://duck.ai/duckchat/v1/capabilities', {
    ja3: BROWSER_JA3,
    userAgent: BROWSER_UA,
    http2Fingerprint: CHROME_H2,
    headers: { ...commonHeaders, Cookie: getCookieString() },
  });
  captureResponseCookies(capRes.headers);
}

export function resetSession() {
  sessionCookies = {};
  sessionReady = false;
  sessionCreatedAt = 0;
}

export async function fullSessionRefresh(): Promise<void> {
  resetSession();
  await ensureSession();
  await refreshAuth();
}
