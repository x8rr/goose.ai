import { getCycleTLS, BROWSER_JA3, BROWSER_UA, CHROME_H2, ensureSession, getCookieString, captureResponseCookies, refreshAuth, fullSessionRefresh } from '@/lib/cycleclient';
import { getFeVersion } from '@/lib/fe-version';

async function fetchStatus() {
  const client = await getCycleTLS();
  return client.get('https://duck.ai/duckchat/v1/status', {
    ja3: BROWSER_JA3,
    userAgent: BROWSER_UA,
    http2Fingerprint: CHROME_H2,
    headers: {
      'x-vqd-accept': '1',
      'Cache-Control': 'no-store',
      Accept: '*/*',
      Cookie: getCookieString(),
    },
  });
}

export async function GET() {
  try {
    await ensureSession();
    await refreshAuth();
    const feVersion = await getFeVersion();

    let res = await fetchStatus();
    captureResponseCookies(res.headers);

    if (res.status === 418 || res.status === 403) {
      console.log(`[vqd] got ${res.status}, resetting session and retrying...`);
      await fullSessionRefresh();
      res = await fetchStatus();
      captureResponseCookies(res.headers);
    }

    if (res.status !== 200) {
      return Response.json(
        { error: `Status fetch failed: ${res.status}` },
        { status: 502 }
      );
    }

    const rawChallenge = res.headers['x-vqd-hash-1'] || res.headers['X-Vqd-Hash-1'];
    const challengeB64 = Array.isArray(rawChallenge) ? rawChallenge[0] : rawChallenge;
    if (!challengeB64) {
      return Response.json(
        { error: 'No VQD hash in response', keys: Object.keys(res.headers).join(',') },
        { status: 502 }
      );
    }

    return Response.json({ challengeB64, feVersion, ua: BROWSER_UA });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch VQD' },
      { status: 500 }
    );
  }
}
