'use client';

import { useTheme } from '@/context/ThemeContext';

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme, mounted } = useTheme();

  if (!mounted) {
    return (
      <div className={`w-8 h-8 rounded-full bg-action-bg ${className}`} />
    );
  }

  return (
    <button
      onClick={toggleTheme}
      className={`flex items-center justify-center w-8 h-8 rounded-full bg-action-bg hover:bg-action-bg-hover transition-colors ${className}`}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      {theme === 'light' ? (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-text-secondary">
          <path d="M8 1a.5.5 0 01.5.5v1a.5.5 0 01-1 0v-1A.5.5 0 018 1zm0 10a3 3 0 100-6 3 3 0 000 6zm0 1a4 4 0 110-8 4 4 0 010 8zm6.5-4a.5.5 0 010 1h-1a.5.5 0 010-1h1zM8 13a.5.5 0 01.5.5v1a.5.5 0 01-1 0v-1A.5.5 0 018 13zM2.5 8.5a.5.5 0 010-1h1a.5.5 0 010 1h-1zm10.1-5.1a.5.5 0 010 .7l-.7.7a.5.5 0 11-.7-.7l.7-.7a.5.5 0 01.7 0zM4.8 12.6a.5.5 0 010 .7l-.7.7a.5.5 0 01-.7-.7l.7-.7a.5.5 0 01.7 0zm7.8.7a.5.5 0 01-.7 0l-.7-.7a.5.5 0 01.7-.7l.7.7a.5.5 0 010 .7zM4.1 4.1a.5.5 0 01-.7 0l-.7-.7a.5.5 0 11.7-.7l.7.7a.5.5 0 010 .7z" fill="currentColor"/>
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-text-secondary">
          <path d="M6.2 1.6a.5.5 0 01.1.5A5.5 5.5 0 0013.9 9.7a.5.5 0 01.6.6 7 7 0 11-8.9-8.9.5.5 0 01.6.2z" fill="currentColor"/>
        </svg>
      )}
    </button>
  );
}
