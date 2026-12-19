import type { LucideIcon } from 'lucide-react';
import { create } from 'zustand';

export interface Toast {
  id: number;
  text: string;
  icon?: LucideIcon;
  action?: { label: string; run: () => void };
}

interface ToastStore {
  toasts: Toast[];
  show(t: Omit<Toast, 'id'>, ms?: number): void;
  dismiss(id: number): void;
}

let next = 1;

/** Small pop-up messages (not saved). */
export const useToasts = create<ToastStore>((set, get) => ({
  toasts: [],
  show(t, ms = 4500) {
    const id = next++;
    set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
    setTimeout(() => get().dismiss(id), ms);
  },
  dismiss(id) {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },
}));

export const toast = (t: Omit<Toast, 'id'>, ms?: number) => useToasts.getState().show(t, ms);
