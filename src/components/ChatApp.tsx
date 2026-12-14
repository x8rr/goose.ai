'use client';

import ChatLayout from '@/components/ChatLayout';
import ChatMessages from '@/components/ChatMessages';
import ChatInput from '@/components/ChatInput';
import { ChatProvider, useChat } from '@/context/ChatContext';
import { ThemeProvider } from '@/context/ThemeContext';

function ChatPage() {
  const {
    activeConversation,
    isStreaming,
    model,
    setModel,
    sendMessage,
    stopStreaming,
  } = useChat();

  return (
    <ChatLayout>
      <ChatMessages
        messages={activeConversation?.messages || []}
        isStreaming={isStreaming}
      />

      <ChatInput
        onSend={sendMessage}
        model={model}
        onModelChange={setModel}
        isStreaming={isStreaming}
        onStop={stopStreaming}
      />

      <div className="w-full max-w-[938px] mx-auto px-14 max-md:px-3 py-2 text-center">
        <p className="text-xs text-text-tertiary leading-4">
          Goose.ai is for informational purposes only. AI can make mistakes.
        </p>
      </div>
    </ChatLayout>
  );
}

export default function ChatApp() {
  return (
    <ThemeProvider>
      <ChatProvider>
        <ChatPage />
      </ChatProvider>
    </ThemeProvider>
  );
}
