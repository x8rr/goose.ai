export interface StreamEvent {
  message?: string;
  error?: string;
  done?: boolean;
  nextVqdHash?: string;
  nextVqdRaw?: string;
}

export async function* streamChat(
  reader: ReadableStreamDefaultReader<Uint8Array>
): AsyncGenerator<StreamEvent> {
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data: ')) continue;
      const data = trimmed.slice(6);
      if (data === '[DONE]') {
        yield { done: true };
        return;
      }
      try {
        yield JSON.parse(data);
      } catch {
        // skip malformed events
      }
    }
  }
}
