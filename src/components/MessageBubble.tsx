'use client';

import type { Message } from '@/lib/types';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
}

function renderContent(content: string) {
  const parts: React.ReactNode[] = [];
  const lines = content.split('\n');
  let inCodeBlock = false;
  let codeLines: string[] = [];
  let codeLang = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith('```')) {
      if (inCodeBlock) {
        parts.push(
          <pre key={`code-${i}`} className="bg-action-bg rounded-lg p-3 my-2 overflow-x-auto text-sm font-mono">
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
        codeLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
        codeLang = line.slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    // inline formatting
    let formatted = line;
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/`(.+?)`/g, '<code class="bg-action-bg px-1.5 py-0.5 rounded text-sm font-mono">$1</code>');
    formatted = formatted.replace(/\*(.+?)\*/g, '<em>$1</em>');

    if (line.startsWith('# ')) {
      parts.push(<h2 key={i} className="text-lg font-bold mt-3 mb-1" dangerouslySetInnerHTML={{ __html: formatted.slice(2) }} />);
    } else if (line.startsWith('## ')) {
      parts.push(<h3 key={i} className="text-base font-bold mt-2 mb-1" dangerouslySetInnerHTML={{ __html: formatted.slice(3) }} />);
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      parts.push(<li key={i} className="ml-4 list-disc" dangerouslySetInnerHTML={{ __html: formatted.slice(2) }} />);
    } else if (/^\d+\.\s/.test(line)) {
      parts.push(<li key={i} className="ml-4 list-decimal" dangerouslySetInnerHTML={{ __html: formatted.replace(/^\d+\.\s/, '') }} />);
    } else if (line.trim() === '') {
      parts.push(<div key={i} className="h-2" />);
    } else {
      parts.push(<p key={i} className="leading-7" dangerouslySetInnerHTML={{ __html: formatted }} />);
    }
  }

  if (inCodeBlock && codeLines.length > 0) {
    parts.push(
      <pre key="code-end" className="bg-action-bg rounded-lg p-3 my-2 overflow-x-auto text-sm font-mono">
        <code>{codeLines.join('\n')}</code>
      </pre>
    );
  }

  return parts;
}

export default function MessageBubble({ message, isStreaming }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} animate-[fade-in_0.2s_ease-out]`}>
      <div
        className={`max-w-[85%] md:max-w-[75%] ${
          isUser
            ? 'bg-action-bg rounded-2xl rounded-br-sm px-4 py-2.5'
            : 'px-1 py-1'
        }`}
      >
        <div className="text-[15px] text-text-primary">
          {isUser ? (
            <p className="whitespace-pre-wrap leading-7">{message.content}</p>
          ) : (
            <div className="space-y-0">
              {renderContent(message.content)}
              {isStreaming && (
                <span className="inline-block w-[2px] h-5 bg-text-primary ml-0.5 align-text-bottom animate-[blink_1s_ease-in-out_infinite]" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
