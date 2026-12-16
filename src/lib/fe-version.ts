import { BROWSER_UA } from './cycleclient';

let cachedFeVersion: string | null = null;
let cachedAt = 0;
const CACHE_TTL = 10 * 60 * 1000;

export async function getFeVersion(): Promise<string> {
  if (cachedFeVersion && Date.now() - cachedAt < CACHE_TTL) {
    return cachedFeVersion;
  }

  try {
    const res = await fetch('https://duck.ai/', {
      headers: { Accept: 'text/html', 'User-Agent': BROWSER_UA },
    });
    const html = await res.text();

    const versionMatch = html.match(/data-version-tag="([^"]+)"/);
    if (versionMatch) {
      cachedFeVersion = versionMatch[1];
      cachedAt = Date.now();
      return cachedFeVersion;
    }

    const serpMatch = html.match(/serp_\d{8}_\d{6}_ET-[a-f0-9]+/);
    if (serpMatch) {
      cachedFeVersion = serpMatch[0];
      cachedAt = Date.now();
      return cachedFeVersion;
    }
  } catch {}

  cachedFeVersion =
    'serp_20261215_161530_ET-855157a07906113c27055f46112647fd353af42f';
  cachedAt = Date.now();
  return cachedFeVersion;
}
