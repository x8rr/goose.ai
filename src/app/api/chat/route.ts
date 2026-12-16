import { getCycleTLS, BROWSER_JA3, BROWSER_UA, CHROME_H2, ensureSession, getCookieString, captureResponseCookies, refreshAuth } from '@/lib/cycleclient';
import { getFeVersion } from '@/lib/fe-version';

function randomHex(len: number): string {
  const bytes = new Uint8Array(len / 2);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

function buildFeSignals(): string {
  const signals = {
    start: Date.now(),
    events: [
      { name: 'startNewChat_free', delta: 30 + Math.floor(Math.random() * 50) },
      { name: 'action', delta: 500 + Math.floor(Math.random() * 500), trusted: true },
    ],
    end: 1000 + Math.floor(Math.random() * 2000),
  };
  return btoa(JSON.stringify(signals));
}

export async function POST(req: Request) {
  const { messages, model, vqdHash } = await req.json();

  if (!vqdHash) {
    return new Response(
      `data: ${JSON.stringify({ error: 'Missing VQD hash' })}\n\ndata: [DONE]\n\n`,
      { status: 200, headers: { 'Content-Type': 'text/event-stream' } }
    );
  }

  await ensureSession();
  await refreshAuth();
  const feVersion = await getFeVersion();
  const client = await getCycleTLS();
  const cookies = getCookieString();

  const duckMessages = messages.map((m: { role: string; content: string }) => ({
    role: m.role,
    content: m.role === 'user' ? [{ type: 'text', text: m.content }] : m.content,
  }));

  const requestBody = JSON.stringify({
    model: model || 'gpt-6-luna',
    messages: duckMessages,
    canUseTools: true,
    reasoningEffort: 'none',
    canUseApproxLocation: null,
    canDelegateImageGeneration: null,
    replySuggestionsVersion: 1,
    canShowGreeting: false,
  });

  const requestHeaders = {
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
    'Accept-Language': 'en-US,en;q=0.9',
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
    Origin: 'https://duck.ai',
    Referer: 'https://duck.ai/',
    'X-Vqd-Hash-1': vqdHash,
    'x-duckai-continuation': 'resubmit-context',
    'x-duckai-consent-purposes': 'user-location,image-generation,web-search',
    'x-duckai-tool-approval': 'web-search',
    'x-duckai-response-id': crypto.randomUUID(),
    'x-fe-version': feVersion,
    'x-fe-signals': buildFeSignals(),
    'x-ddg-journey-id': randomHex(32),
    'Sec-Fetch-Dest': 'empty',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Site': 'same-origin',
    'Sec-GPC': '1',
    Priority: 'u=0',
    ...(cookies ? { Cookie: cookies } : {}),
  };

  try {
    const chatRes = await client.post('https://duck.ai/duckchat/v1/chat', {
      body: requestBody,
      ja3: BROWSER_JA3,
      userAgent: BROWSER_UA,
      http2Fingerprint: CHROME_H2,
      timeout: 60000,
      headers: requestHeaders,
    });

    captureResponseCookies(chatRes.headers);

    if (chatRes.status !== 200) {
      const errText = typeof chatRes.data === 'string' ? chatRes.data : JSON.stringify(chatRes.data);
      return new Response(
        `data: ${JSON.stringify({ error: `duck.ai ${chatRes.status}: ${errText?.slice(0, 300) || 'unknown'}` })}\n\ndata: [DONE]\n\n`,
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } }
      );
    }

    const rawVqdHeader = chatRes.headers['x-vqd-hash-1'] || chatRes.headers['X-Vqd-Hash-1'] || '';
    const rawNextVqd = Array.isArray(rawVqdHeader) ? rawVqdHeader[0] : rawVqdHeader;
    const body = typeof chatRes.data === 'string' ? chatRes.data : await chatRes.text();

    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();
        const lines = body.split('\n');

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          const data = trimmed.slice(6).trim();

          if (data === '[DONE]') break;
          if (data.startsWith('[') || !data) continue;

          try {
            const parsed = JSON.parse(data);
            if (parsed.role === 'assistant' && parsed.message) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ message: parsed.message })}\n\n`)
              );
            }
          } catch {}
        }

        if (rawNextVqd) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ nextVqdRaw: rawNextVqd })}\n\n`)
          );
        }
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    console.error('[chat]', err instanceof Error ? err.message : err);
    return new Response(
      `data: ${JSON.stringify({ error: `Failed: ${err instanceof Error ? err.message : String(err)}` })}\n\ndata: [DONE]\n\n`,
      { status: 200, headers: { 'Content-Type': 'text/event-stream' } }
    );
  }
}
