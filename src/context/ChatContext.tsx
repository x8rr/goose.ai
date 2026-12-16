'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Conversation, Message } from '@/lib/types';
import { DEFAULT_MODEL } from '@/lib/types';
import { streamChat } from '@/lib/stream';
import { getVqdHash, solveNextVqd, setNextVqdHash, clearVqdHash } from '@/lib/vqd';

interface ChatContextValue {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  isStreaming: boolean;
  model: string;
  setModel: (id: string) => void;
  sendMessage: (content: string) => void;
  stopStreaming: () => void;
  newConversation: () => void;
  setActiveConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

function generateId() {
  return crypto.randomUUID();
}

function loadConversations(): Conversation[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem('gooseai-conversations');
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveConversations(convos: Conversation[]) {
  localStorage.setItem('gooseai-conversations', JSON.stringify(convos));
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [model, setModel] = useState(DEFAULT_MODEL);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    getVqdHash().catch(() => {});
  }, []);

  const activeConversation = conversations.find(c => c.id === activeId) || null;

  const newConversation = useCallback(() => {
    setActiveId(null);
  }, []);

  const setActiveConversation = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const deleteConversation = useCallback((id: string) => {
    setConversations(prev => prev.filter(c => c.id !== id));
    if (activeId === id) setActiveId(null);
  }, [activeId]);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
  }, []);

  const sendMessage = useCallback(async (content: string) => {
    const userMsg: Message = {
      id: generateId(),
      role: 'user',
      content,
      createdAt: Date.now(),
    };

    let convoId = activeId;
    let updatedConvos: Conversation[];

    if (!convoId) {
      const newConvo: Conversation = {
        id: generateId(),
        title: content.slice(0, 50) + (content.length > 50 ? '...' : ''),
        messages: [userMsg],
        model,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      convoId = newConvo.id;
      updatedConvos = [newConvo, ...conversations];
      setActiveId(convoId);
    } else {
      updatedConvos = conversations.map(c =>
        c.id === convoId
          ? { ...c, messages: [...c.messages, userMsg], updatedAt: Date.now() }
          : c
      );
    }
    setConversations(updatedConvos);

    const assistantMsg: Message = {
      id: generateId(),
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
    };

    setConversations(prev =>
      prev.map(c =>
        c.id === convoId
          ? { ...c, messages: [...c.messages.filter(m => m.id !== assistantMsg.id), assistantMsg] }
          : c
      )
    );

    setIsStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let vqdHash: string;
      try {
        vqdHash = await getVqdHash();
      } catch {
        clearVqdHash();
        vqdHash = await getVqdHash();
      }

      const targetConvo = updatedConvos.find(c => c.id === convoId)!;
      const apiMessages = targetConvo.messages.map(m => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          model,
          vqdHash,
          userAgent: navigator.userAgent,
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`API error: ${res.status}`);
      }

      const reader = res.body.getReader();
      let accumulated = '';

      for await (const event of streamChat(reader)) {
        if (event.done) break;
        if (event.error) {
          if (event.error.includes('after retry')) {
            clearVqdHash();
            accumulated += `\n\n*Error: ${event.error}*`;
            break;
          }
          if (event.error.includes('418') || event.error.includes('403')) {
            clearVqdHash();
          }
          accumulated += `\n\n*Error: ${event.error}*`;
          break;
        }
        if (event.nextVqdRaw) {
          solveNextVqd(event.nextVqdRaw).then(setNextVqdHash).catch(() => {});
          continue;
        }
        if (event.message) {
          accumulated += event.message;
          setConversations(prev =>
            prev.map(c =>
              c.id === convoId
                ? {
                    ...c,
                    messages: c.messages.map(m =>
                      m.id === assistantMsg.id ? { ...m, content: accumulated } : m
                    ),
                  }
                : c
            )
          );
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setConversations(prev =>
        prev.map(c =>
          c.id === convoId
            ? {
                ...c,
                messages: c.messages.map(m =>
                  m.id === assistantMsg.id
                    ? { ...m, content: m.content || '*Failed to get a response. Please try again.*' }
                    : m
                ),
              }
            : c
        )
      );
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }, [activeId, conversations, model]);

  return (
    <ChatContext.Provider
      value={{
        conversations,
        activeConversation,
        isStreaming,
        model,
        setModel,
        sendMessage,
        stopStreaming,
        newConversation,
        setActiveConversation,
        deleteConversation,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
}
