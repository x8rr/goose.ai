# Goose.ai Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a privacy-focused AI chat frontend inspired by duck.ai's design, with streaming responses, dark/light themes, collapsible sidebar, and mobile responsiveness.

**Architecture:** Next.js App Router with Tailwind CSS. React context for theme and chat state with localStorage persistence. API route at `/api/chat` proxies requests to the Anthropic Claude API, streaming responses back via SSE. The frontend renders streamed tokens incrementally.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Inter font (Google Fonts)

**Spec:** Design derived from duck.ai HAR capture at `/mnt/storage/github/goose.ai/duck.ai_Archive [26-12-14 08-51-03].har`

## Global Constraints

- Node 24.15.0, npm 11.17.0
- All components use TypeScript strict mode
- Tailwind CSS for all styling — no CSS modules, no styled-components
- CSS variables on `:root` / `[data-theme="dark"]` for theme colors
- Inter font via `next/font/google`
- Mobile-first responsive design (breakpoint at 900px for sidebar)
- No external state management libraries — React context + localStorage only
- API key stored in `.env.local` as `ANTHROPIC_API_KEY`

---

### Task 1: Project Scaffold + Theme System

**Files:**
- Create: `package.json`, `next.config.ts`, `tailwind.config.ts`, `tsconfig.json`, `postcss.config.mjs`
- Create: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`
- Create: `src/context/ThemeContext.tsx`
- Create: `src/components/ThemeToggle.tsx`
- Create: `.env.local`, `.gitignore`

**Interfaces:**
- Produces: `ThemeProvider` component wrapping the app, `useTheme()` hook returning `{ theme, toggleTheme }`, CSS variables `--bg-primary`, `--bg-secondary`, `--text-primary`, `--text-secondary`, `--text-tertiary`, `--border-color`, `--input-bg`, `--input-border`, `--action-bg`, `--accent`

- [ ] **Step 1: Initialize Next.js project**

```bash
cd /mnt/storage/github/goose.ai
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes
```

- [ ] **Step 2: Create .env.local for API key**

```
ANTHROPIC_API_KEY=your-key-here
```

- [ ] **Step 3: Add .env.local to .gitignore**

Verify `.gitignore` includes `.env.local` (create-next-app should handle this).

- [ ] **Step 4: Write theme CSS variables in globals.css**

Replace the default `globals.css` with theme-aware CSS variables. Light theme on `:root`, dark on `[data-theme="dark"]`. Colors derived from duck.ai HAR:
- Light: bg `#ffffff`, input bg `#fafafa`, text primary `rgba(0,0,0,0.84)`, text secondary `rgba(0,0,0,0.60)`, text tertiary `rgba(0,0,0,0.36)`, border `rgba(0,0,0,0.09)`, input border `rgba(0,0,0,0.12)`, action bg `rgba(0,0,0,0.06)`
- Dark: bg `#161616`, input bg `rgba(255,255,255,0.09)`, text primary `rgba(255,255,255,0.84)`, text secondary `rgba(255,255,255,0.60)`, text tertiary `rgba(255,255,255,0.36)`, border `rgba(255,255,255,0.12)`, input border `transparent`, action bg `rgba(255,255,255,0.18)`

Also set `color-scheme: light` / `color-scheme: dark`, body background and text color using the variables, and import Inter font smoothing.

- [ ] **Step 5: Write ThemeContext**

Create `src/context/ThemeContext.tsx`:
- `ThemeProvider` reads initial theme from `localStorage.getItem('theme')`, falls back to `prefers-color-scheme: dark` media query, defaults to `'light'`
- Sets `document.documentElement.dataset.theme` and `document.documentElement.style.colorScheme` on change
- Persists to `localStorage` on toggle
- Exports `useTheme()` hook returning `{ theme: 'light' | 'dark', toggleTheme: () => void }`

- [ ] **Step 6: Write ThemeToggle component**

Create `src/components/ThemeToggle.tsx`:
- Button with sun/moon SVG icon (inline SVG, no icon library)
- Calls `toggleTheme()` from `useTheme()`
- 32x32px, rounded-full, `var(--action-bg)` background

- [ ] **Step 7: Wire up root layout**

Replace `src/app/layout.tsx`:
- Import Inter from `next/font/google`
- Wrap children in `ThemeProvider`
- Set `<html>` with `suppressHydrationWarning` (theme is set client-side)
- Add inline script in `<head>` that reads localStorage/media query and sets `data-theme` before paint (prevents flash)

- [ ] **Step 8: Create minimal page.tsx**

Replace `src/app/page.tsx` with a placeholder that imports `ThemeToggle` and renders it in a centered container. This verifies the theme system works.

- [ ] **Step 9: Run dev server and verify**

```bash
npm run dev
```

Verify: app loads, theme toggle switches between light (#fff bg) and dark (#161616 bg), persists across refresh.

- [ ] **Step 10: Commit**

```bash
git init
git add -A
git commit -m "feat: project scaffold with Next.js, Tailwind, and theme system"
```

---

### Task 2: Layout Shell + Sidebar + Empty State

**Files:**
- Create: `src/lib/types.ts`
- Create: `src/components/GooseLogo.tsx`
- Create: `src/components/EmptyState.tsx`
- Create: `src/components/Sidebar.tsx`
- Create: `src/components/ChatLayout.tsx`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `ThemeProvider`, `useTheme()`, CSS variables from Task 1
- Produces: `ChatLayout` component with sidebar + main area, `Sidebar` with `collapsed` state, `EmptyState` with centered logo, `Conversation` type with `id`, `title`, `messages`, `createdAt`

- [ ] **Step 1: Define core types**

Create `src/lib/types.ts`:

```typescript
export type Role = 'user' | 'assistant';

export interface Message {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  model: string;
  createdAt: number;
  updatedAt: number;
}

export type Model = {
  id: string;
  name: string;
  provider: string;
};

export const MODELS: Model[] = [
  { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', provider: 'Anthropic' },
  { id: 'claude-haiku-4-20250414', name: 'Claude Haiku 4', provider: 'Anthropic' },
];

export const DEFAULT_MODEL = MODELS[0].id;
```

- [ ] **Step 2: Create GooseLogo SVG component**

Create `src/components/GooseLogo.tsx`:
- Inline SVG of a simple, stylized goose icon (rounded, friendly — a circle with a goose silhouette)
- Accepts `size` prop (default 120)
- Uses `currentColor` for fills so it adapts to theme
- Wrapped in a rounded container with `var(--action-bg)` background

- [ ] **Step 3: Create EmptyState component**

Create `src/components/EmptyState.tsx`:
- Centered flex column
- `GooseLogo` at 120x120 (112x112 on mobile)
- "Goose.ai" title text below logo using Inter bold, `var(--text-tertiary)` color
- `margin-top: calc(30vh - 96px)` on desktop (matches duck.ai), flex-centered on mobile

- [ ] **Step 4: Create Sidebar component**

Create `src/components/Sidebar.tsx`:
- Width: 300px expanded, 57px collapsed (matching duck.ai)
- Header: goose icon (24x24 circle) + "Goose.ai" title text (hidden when collapsed)
- "New Chat" button at top
- Scrollable conversation list in the middle (empty for now, placeholder text)
- Footer area (80px) with border-top, containing ThemeToggle
- Toggle button (hamburger/chevron) to collapse/expand
- Collapse state stored in localStorage key `sidebarCollapsed`
- Hidden entirely below 900px viewport (mobile gets a different trigger)

- [ ] **Step 5: Create ChatLayout component**

Create `src/components/ChatLayout.tsx`:
- `'use client'` component
- Flex row: `Sidebar` + main content area
- Main area: 52px toolbar spacer at top, flex-1 content area
- Toolbar contains: mobile menu button (visible < 900px), model selector placeholder, ThemeToggle (visible on mobile only in toolbar)
- Content area renders `children` prop (will be EmptyState or messages)
- Mobile: sidebar renders as a slide-over drawer with backdrop, triggered by menu button

- [ ] **Step 6: Wire up page.tsx**

Update `src/app/page.tsx`:
- Render `ChatLayout` wrapping `EmptyState`
- Add the disclaimer footer below the empty state area

- [ ] **Step 7: Run dev server and verify**

Verify: sidebar renders at 300px, collapses to 57px on click, hides on mobile. Empty state centered with goose logo. Theme toggle in sidebar footer works. Mobile menu button opens sidebar drawer.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: layout shell with collapsible sidebar and empty state"
```

---

### Task 3: Chat Input + Model Selector

**Files:**
- Create: `src/components/ChatInput.tsx`
- Create: `src/components/ModelSelector.tsx`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `Model`, `MODELS`, `DEFAULT_MODEL` from `src/lib/types.ts`
- Produces: `ChatInput` component with `onSend(message: string)` callback, `ModelSelector` with `value: string` and `onChange(modelId: string)` props

- [ ] **Step 1: Create ModelSelector component**

Create `src/components/ModelSelector.tsx`:
- Pill-shaped dropdown button (border-radius 9999px, `var(--action-bg)` background)
- Shows current model name
- Click opens a dropdown with all models from `MODELS` array
- Each option shows model name and provider
- Click outside closes dropdown
- Props: `value: string`, `onChange: (modelId: string) => void`

- [ ] **Step 2: Create ChatInput component**

Create `src/components/ChatInput.tsx`:
- Outer container: max-width 640px (empty state) / 768px (in conversation), centered, padding 0 64px desktop / 0 12px mobile
- Input box: `var(--input-bg)` background, `var(--input-border)` border, 24px border-radius, 12px padding
- Top section: auto-growing `<textarea>` (min 1 row, max 6 rows), placeholder "Message Goose.ai..."
- Bottom row (32px height): left side has `ModelSelector` pill, right side has send button (32x32 circle, accent color when input has text, `var(--action-bg)` when empty)
- Send button: arrow-up SVG icon, disabled when textarea is empty
- Submit on Enter (Shift+Enter for newline), or click send button
- Props: `onSend: (message: string) => void`, `model: string`, `onModelChange: (id: string) => void`, `isStreaming: boolean` (disables input during streaming)
- When `isStreaming` is true, send button becomes a stop button (square icon)

- [ ] **Step 3: Wire ChatInput into page**

Update `src/app/page.tsx`:
- Add `ChatInput` below `EmptyState` (inside the content area)
- Wire up `onSend` to a temporary `console.log` for now
- Add state for `model` with `DEFAULT_MODEL`
- Add disclaimer text below input: `"Goose.ai is for informational purposes only. AI can make mistakes."` in small gray text, centered, max-width 938px

- [ ] **Step 4: Run dev server and verify**

Verify: input renders with rounded box, textarea grows with content, model selector pill works, send button activates when text is present, Enter submits, Shift+Enter adds newline.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: chat input with auto-growing textarea and model selector"
```

---

### Task 4: Chat State + API Route + Streaming

**Files:**
- Create: `src/app/api/chat/route.ts`
- Create: `src/lib/stream.ts`
- Create: `src/context/ChatContext.tsx`
- Create: `src/components/MessageBubble.tsx`
- Create: `src/components/ChatMessages.tsx`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `Message`, `Conversation`, `Model` from types, `ChatInput` from Task 3
- Produces: `ChatProvider` + `useChat()` hook, `/api/chat` POST endpoint, `ChatMessages` component rendering message list

- [ ] **Step 1: Create the API route**

Create `src/app/api/chat/route.ts`:
- POST handler accepting `{ messages: {role, content}[], model: string }`
- Reads `ANTHROPIC_API_KEY` from `process.env`
- Calls the Anthropic Messages API with `stream: true`
- Returns a `ReadableStream` response with `Content-Type: text/event-stream`
- Each SSE event is `data: {"message": "token_text"}` or `data: [DONE]`
- On error, returns `data: {"error": "message"}`
- System prompt: `"You are Goose, a helpful AI assistant on Goose.ai. Be concise and helpful."`

- [ ] **Step 2: Create SSE stream parser utility**

Create `src/lib/stream.ts`:

```typescript
export async function* streamChat(
  reader: ReadableStreamDefaultReader<Uint8Array>
): AsyncGenerator<{ message?: string; error?: string; done?: boolean }> {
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
      } catch {}
    }
  }
}
```

- [ ] **Step 3: Create ChatContext**

Create `src/context/ChatContext.tsx`:
- Manages: `conversations: Conversation[]`, `activeConversationId: string | null`, `isStreaming: boolean`
- Loads/saves conversations to `localStorage` key `gooseai-conversations`
- `sendMessage(content: string)`: creates user message, appends to active conversation (or creates new one), calls `/api/chat` with fetch, streams response tokens into an assistant message
- `newConversation()`: creates blank conversation, sets it active
- `setActiveConversation(id: string)`: switches active conversation
- `deleteConversation(id: string)`: removes a conversation
- Auto-generates conversation title from first user message (first 50 chars)
- `useChat()` hook returns: `{ conversations, activeConversation, isStreaming, sendMessage, newConversation, setActiveConversation, deleteConversation, model, setModel }`

- [ ] **Step 4: Create MessageBubble component**

Create `src/components/MessageBubble.tsx`:
- User messages: right-aligned (or full-width with subtle bg), `var(--action-bg)` background, rounded corners
- Assistant messages: left-aligned, no background, renders markdown-ish content (bold, code blocks, lists — simple regex-based rendering, no heavy markdown library)
- Shows a blinking cursor at the end when `isStreaming` is true for the last assistant message
- Timestamps hidden by default

- [ ] **Step 5: Create ChatMessages component**

Create `src/components/ChatMessages.tsx`:
- Scrollable container that takes full height
- Renders list of `MessageBubble` for each message in active conversation
- Auto-scrolls to bottom on new messages (with a scroll-to-bottom button if user has scrolled up)
- Shows `EmptyState` when there are no messages

- [ ] **Step 6: Wire everything into page.tsx**

Update `src/app/page.tsx`:
- Wrap in `ChatProvider`
- Render `ChatMessages` in the main content area (shows EmptyState when no messages)
- Connect `ChatInput.onSend` to `sendMessage` from context
- Connect model state to context
- Pass `isStreaming` to `ChatInput`

- [ ] **Step 7: Run dev server and verify**

Set a valid `ANTHROPIC_API_KEY` in `.env.local`. Send a message. Verify: message appears as user bubble, assistant response streams in token-by-token, auto-scroll works, streaming indicator shows, input disabled during streaming.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: chat state management, API route with streaming, message rendering"
```

---

### Task 5: Sidebar Chat History + Conversation Management

**Files:**
- Modify: `src/components/Sidebar.tsx`
- Modify: `src/components/ChatLayout.tsx`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `useChat()` from ChatContext (conversations, activeConversationId, newConversation, setActiveConversation, deleteConversation)
- Produces: fully functional sidebar with conversation list, new chat button, delete functionality

- [ ] **Step 1: Update Sidebar with conversation list**

Modify `src/components/Sidebar.tsx`:
- "New Chat" button at top of sidebar (+ icon, full width when expanded, icon-only when collapsed)
- Scrollable list of conversations, sorted by `updatedAt` descending
- Each item shows: conversation title (truncated), relative time (today/yesterday/date)
- Active conversation highlighted with `var(--action-bg)` background
- Hover shows delete button (trash icon) on right side
- Click on conversation calls `setActiveConversation(id)`
- Click "New Chat" calls `newConversation()`
- When collapsed, only show icons (chat bubble icons for conversations)

- [ ] **Step 2: Connect sidebar to ChatContext**

Modify `src/components/ChatLayout.tsx`:
- Pass conversation data from `useChat()` to `Sidebar`
- Mobile sidebar drawer closes on conversation select
- New chat button also closes mobile drawer

- [ ] **Step 3: Run dev server and verify**

Verify: creating new chat appears in sidebar, switching between conversations works, messages persist in each conversation, delete removes conversation, sidebar collapse still works, mobile drawer works with conversations.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: sidebar chat history with conversation management"
```

---

### Task 6: Mobile Responsiveness + Polish + Skeleton Loader

**Files:**
- Create: `src/components/SkeletonLoader.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/components/ChatLayout.tsx`
- Modify: `src/components/ChatInput.tsx`
- Modify: `src/components/Sidebar.tsx`
- Modify: `src/components/EmptyState.tsx`
- Modify: `src/app/layout.tsx`

**Interfaces:**
- Consumes: all previous components
- Produces: polished, production-quality UI with animations, mobile support, loading states

- [ ] **Step 1: Create SkeletonLoader component**

Create `src/components/SkeletonLoader.tsx`:
- Mirrors the final layout geometry (matches duck.ai's approach)
- Sidebar skeleton: icon + title bar placeholder
- Main area: toolbar spacer, centered circle (logo placeholder), input box placeholder
- Breathing animation: opacity 1 → 0.2 → 1, 2s ease-in-out infinite
- Renders as a fixed overlay at z-index 9999, fades out when app mounts (`loader-hidden` class with opacity transition)

- [ ] **Step 2: Add skeleton to layout**

Modify `src/app/layout.tsx`:
- Add `SkeletonLoader` before `{children}` in body
- Add script that removes skeleton after React hydration (or use `useEffect` to add `loader-hidden` class)

- [ ] **Step 3: Polish animations and transitions**

Modify `src/app/globals.css`:
- Sidebar collapse/expand: `transition: width 0.2s ease`
- Theme switch: `transition: background-color 0.2s ease, color 0.2s ease` on body
- Message appear: subtle fade-in animation
- Streaming cursor: blinking animation
- Input focus: border color transition
- Mobile drawer: slide-in from left with backdrop fade

- [ ] **Step 4: Mobile responsive polish**

Verify and fix across components:
- `ChatInput`: padding changes from 64px to 12px below 900px, max-width from 640px to 100%
- `EmptyState`: logo 112x112 on mobile, flex-centered vertically
- `Sidebar`: full-screen overlay drawer on mobile with close button
- `ChatMessages`: adjust padding for mobile
- Toolbar: show mobile menu button + model name on mobile

- [ ] **Step 5: Add disclaimer footer**

Ensure disclaimer text is properly positioned:
- Desktop: below input, centered, max-width 938px, padding 8px 56px
- Mobile: below input, padding 8px 12px
- Text: `var(--text-tertiary)`, 12px font size

- [ ] **Step 6: Final visual QA**

Run dev server and test:
- Desktop: sidebar expanded/collapsed, theme toggle, send message, streaming, conversation switching
- Mobile viewport (375px): drawer sidebar, full-width input, responsive messages
- Tablet viewport (768px): intermediate layout
- Dark mode: all colors correct, no flashing on load
- Light mode: all colors correct

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: mobile responsive polish, skeleton loader, animations"
```

---
