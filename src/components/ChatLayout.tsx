'use client';

import { useState, useEffect, useCallback } from 'react';
import Sidebar from './Sidebar';
import { useChat } from '@/context/ChatContext';

interface ChatLayoutProps {
  children: React.ReactNode;
}

export default function ChatLayout({ children }: ChatLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    conversations,
    activeConversation,
    setActiveConversation,
    newConversation,
    deleteConversation,
  } = useChat();

  useEffect(() => {
    const stored = localStorage.getItem('sidebarCollapsed');
    if (stored === 'true') setSidebarCollapsed(true);
  }, []);

  const toggleCollapse = useCallback(() => {
    setSidebarCollapsed(prev => {
      localStorage.setItem('sidebarCollapsed', String(!prev));
      return !prev;
    });
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg-primary">
      <Sidebar
        conversations={conversations}
        activeId={activeConversation?.id || null}
        onSelect={setActiveConversation}
        onNew={newConversation}
        onDelete={deleteConversation}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex flex-col flex-1 min-w-0">
        {/* Toolbar */}
        <div className="h-[52px] shrink-0 flex items-center px-4 gap-3">
          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(true)}
            className="flex md:hidden items-center justify-center w-8 h-8 rounded-full hover:bg-action-bg-hover transition-colors"
            aria-label="Open menu"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="text-text-secondary">
              <path d="M3 5H15M3 9H15M3 13H15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>

          {activeConversation && (
            <span className="text-sm text-text-secondary truncate">{activeConversation.title}</span>
          )}
        </div>

        {/* Content */}
        <div className="flex flex-col flex-1 min-h-0">
          {children}
        </div>
      </div>
    </div>
  );
}
