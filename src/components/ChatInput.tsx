'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import ModelSelector from './ModelSelector';

interface ChatInputProps {
  onSend: (message: string) => void;
  model: string;
  onModelChange: (modelId: string) => void;
  isStreaming: boolean;
  onStop?: () => void;
}

export default function ChatInput({ onSend, model, onModelChange, isStreaming, onStop }: ChatInputProps) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
  }, []);

  useEffect(() => adjustHeight(), [text, adjustHeight]);

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    onSend(trimmed);
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [text, isStreaming, onSend]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  return (
    <div className="w-full px-16 max-md:px-3 box-border">
      <div className="w-full max-w-[640px] mx-auto">
        <div className="flex flex-col gap-3 p-3 bg-input-bg border border-input-border rounded-3xl transition-colors">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message Goose.ai..."
            rows={1}
            className="w-full bg-transparent resize-none outline-none text-text-primary placeholder:text-text-tertiary text-[15px] leading-6 min-h-[24px] max-h-[200px]"
            disabled={isStreaming}
          />
          <div className="flex items-center justify-between h-8">
            <div className="flex items-center gap-1.5">
              <ModelSelector value={model} onChange={onModelChange} />
            </div>
            {isStreaming ? (
              <button
                onClick={onStop}
                className="flex items-center justify-center w-8 h-8 rounded-full bg-accent hover:bg-accent-hover transition-colors"
                aria-label="Stop generating"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <rect x="3" y="3" width="8" height="8" rx="1" fill="white"/>
                </svg>
              </button>
            ) : (
              <button
                onClick={handleSend}
                disabled={!text.trim()}
                className={`flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
                  text.trim()
                    ? 'bg-accent hover:bg-accent-hover'
                    : 'bg-action-bg'
                }`}
                aria-label="Send message"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M8 3L8 13M8 3L4 7M8 3L12 7"
                    stroke={text.trim() ? 'white' : 'var(--text-tertiary)'}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
