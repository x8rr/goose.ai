'use client';

import { useState, useEffect } from 'react';
import type { Conversation } from '@/lib/types';
import ThemeToggle from './ThemeToggle';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function timeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export default function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center h-[50px] px-2 pb-1 gap-2 shrink-0">
        {!collapsed && (
          <>
            <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center shrink-0">
              <svg width="14" height="14" viewBox="0 0 64 64" fill="none">
                <ellipse cx="32" cy="40" rx="14" ry="10" fill="white" fillOpacity="0.9"/>
                <circle cx="28" cy="14" r="5" fill="white" fillOpacity="0.9"/>
              </svg>
            </div>
            <span className="font-bold text-sm text-text-tertiary select-none">Goose.ai</span>
          </>
        )}
        <div className="ml-auto">
          <button
            onClick={onToggleCollapse}
            className="flex items-center justify-center w-8 h-8 rounded-full hover:bg-action-bg-hover transition-colors md:flex hidden"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-text-tertiary">
              {collapsed ? (
                <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              ) : (
                <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* New Chat Button */}
      {!collapsed && (
        <div className="px-1.5 mb-2">
          <button
            onClick={() => { onNew(); onCloseMobile(); }}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-lg hover:bg-action-bg-hover transition-colors text-sm text-text-secondary"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            New Chat
          </button>
        </div>
      )}
      {collapsed && (
        <div className="flex justify-center mb-2">
          <button
            onClick={() => { onNew(); onCloseMobile(); }}
            className="flex items-center justify-center w-9 h-9 rounded-lg hover:bg-action-bg-hover transition-colors"
            aria-label="New chat"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-text-secondary">
              <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      )}

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto px-1.5">
        {!collapsed && conversations.map(convo => (
          <div
            key={convo.id}
            onMouseEnter={() => setHoveredId(convo.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => { onSelect(convo.id); onCloseMobile(); }}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors text-sm group mb-0.5 ${
              convo.id === activeId
                ? 'bg-action-bg text-text-primary'
                : 'text-text-secondary hover:bg-action-bg'
            }`}
          >
            <span className="truncate flex-1">{convo.title}</span>
            {hoveredId === convo.id && (
              <button
                onClick={e => { e.stopPropagation(); onDelete(convo.id); }}
                className="shrink-0 p-1 rounded hover:bg-action-bg-hover transition-colors"
                aria-label="Delete conversation"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-text-tertiary">
                  <path d="M3 4H11M5 4V3C5 2.45 5.45 2 6 2H8C8.55 2 9 2.45 9 3V4M6 6.5V10.5M8 6.5V10.5M4 4L4.5 11.5C4.5 12.05 4.95 12.5 5.5 12.5H8.5C9.05 12.5 9.5 12.05 9.5 11.5L10 4" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            )}
          </div>
        ))}
        {collapsed && conversations.map(convo => (
          <div
            key={convo.id}
            onClick={() => { onSelect(convo.id); onCloseMobile(); }}
            className={`flex items-center justify-center w-9 h-9 mx-auto rounded-lg cursor-pointer transition-colors mb-0.5 ${
              convo.id === activeId
                ? 'bg-action-bg'
                : 'hover:bg-action-bg'
            }`}
            title={convo.title}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-text-secondary">
              <path d="M3 4H13M3 8H10M3 12H7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
        ))}
      </div>

      {/* Footer */}
      {!collapsed && (
        <div className="h-[60px] border-t border-border flex items-center px-3 -mx-1.5">
          <ThemeToggle />
        </div>
      )}
      {collapsed && (
        <div className="border-t border-border flex items-center justify-center py-3 -mx-1.5">
          <ThemeToggle />
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 bg-bg-primary border-r border-border transition-[width] duration-200 ease-out overflow-hidden h-full ${
          collapsed ? 'w-[57px] min-w-[57px]' : 'w-[300px] min-w-[300px]'
        }`}
        style={{ padding: '8px 6px 0 6px' }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/50 z-40 md:hidden animate-[fade-backdrop_0.2s_ease-out]"
            onClick={onCloseMobile}
          />
          <aside
            className="fixed inset-y-0 left-0 w-[300px] bg-bg-primary z-50 md:hidden animate-[slide-in-left_0.2s_ease-out] shadow-xl"
            style={{ padding: '8px 6px 0 6px' }}
          >
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="font-bold text-sm text-text-tertiary">Goose.ai</span>
              <button
                onClick={onCloseMobile}
                className="flex items-center justify-center w-8 h-8 rounded-full hover:bg-action-bg-hover transition-colors"
                aria-label="Close sidebar"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-text-tertiary">
                  <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            {sidebarContent}
          </aside>
        </>
      )}
    </>
  );
}
