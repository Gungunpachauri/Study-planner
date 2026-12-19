import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Message } from '../logic/buddy';

interface BuddyStore {
  open: boolean;
  busy: boolean;
  /** The topic the chat is about. */
  topicId: string | null;
  messages: Message[];
  show(topicId?: string | null): void;
  hide(): void;
  setTopic(id: string | null): void;
  add(m: Omit<Message, 'id'>): void;
  update(id: string, patch: Partial<Message>): void;
  send(text: string): Promise<void>;
  clear(): void;
}

/** Changes when the chat is cleared, so a late answer is not added to a new chat. */
let round = 0;

async function answer(messages: Message[], topicId: string | null): Promise<Omit<Message, 'id'>> {
  try {
    const ai = await import('../cloud/ai');
    try {
      return { from: 'mochi', ...(await ai.chat(messages, topicId)) };
    } catch (e) {
      return { from: 'mochi', text: ai.aiError(e), failed: true };
    }
  } catch {
    return { from: 'mochi', text: 'I could not load. Check your internet and try again.', failed: true };
  }
}

/** The chat with Mochi. Kept on this device only. */
export const useBuddy = create<BuddyStore>()(
  persist(
    (set, get) => ({
      open: false,
      busy: false,
      topicId: null,
      messages: [],
      show: (topicId) => set((s) => ({ open: true, topicId: topicId === undefined ? s.topicId : topicId })),
      hide: () => set({ open: false }),
      setTopic: (topicId) => set({ topicId }),
      add: (m) => set((s) => ({ messages: [...s.messages, { ...m, id: crypto.randomUUID() }].slice(-60) })),
      update: (id, patch) => set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
      async send(text) {
        if (!text.trim() || get().busy) return;
        get().add({ from: 'me', text: text.trim() });
        set({ busy: true });
        const mine = round;
        const m = await answer(get().messages, get().topicId);
        if (mine !== round) return;
        get().add(m);
        set({ busy: false });
      },
      clear: () => {
        round++;
        set({ messages: [], busy: false });
      },
    }),
    { name: 'study-manager-chat', version: 1, partialize: (s) => ({ messages: s.messages, topicId: s.topicId }) },
  ),
);
