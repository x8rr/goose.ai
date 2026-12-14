let currentVqdHash: string | null = null;
let solving: Promise<string> | null = null;
let cachedFeVersion: string | null = null;
let cachedUa: string | null = null;

async function sha256Base64(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(hash)));
}

async function solveChallenge(challengeB64: string, feVersion: string, ua: string): Promise<string> {
  const challengeJs = atob(challengeB64);

  const result = await new Function(`return (async () => {
    const __r = await (${challengeJs});
    return __r;
  })()`)();

  result.client_hashes[0] = ua;
  const hashed = await Promise.all(
    result.client_hashes.map((h: string) => sha256Base64(h))
  );
  result.client_hashes = hashed;

  result.meta.origin = 'https://duckduckgo.com';
  result.meta.stack = feVersion;
  result.meta.duration = 5 + Math.floor(Math.random() * 35);

  return btoa(JSON.stringify(result));
}

async function fetchAndSolve(): Promise<string> {
  const res = await fetch('/api/vqd');
  if (!res.ok) throw new Error('Failed to fetch VQD challenge');
  const { challengeB64, feVersion, ua } = await res.json();
  if (!challengeB64) throw new Error('No challenge received');
  cachedFeVersion = feVersion;
  cachedUa = ua;
  return solveChallenge(challengeB64, feVersion, ua);
}

export async function getVqdHash(): Promise<string> {
  if (currentVqdHash) {
    const hash = currentVqdHash;
    currentVqdHash = null;
    return hash;
  }
  if (solving) return solving;
  solving = fetchAndSolve();
  try {
    return await solving;
  } finally {
    solving = null;
  }
}

export async function solveNextVqd(rawB64: string): Promise<string> {
  if (!cachedFeVersion || !cachedUa) {
    const res = await fetch('/api/vqd');
    const data = await res.json();
    cachedFeVersion = data.feVersion;
    cachedUa = data.ua;
  }
  return solveChallenge(rawB64, cachedFeVersion!, cachedUa!);
}

export function setNextVqdHash(hash: string) {
  currentVqdHash = hash;
}

export function clearVqdHash() {
  currentVqdHash = null;
}
