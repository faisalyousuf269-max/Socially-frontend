import { create } from 'zustand';

export type ToastVariant = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastState {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => string;
  dismissToast: (id: string) => void;
}

let toastCounter = 0;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],

  addToast: (toast) => {
    const id = `toast-${Date.now()}-${toastCounter++}`;
    set({ toasts: [...get().toasts, { ...toast, id }] });
    const timer = setTimeout(() => {
      get().dismissToast(id);
    }, 4800);
    timers.set(id, timer);
    return id;
  },

  dismissToast: (id) => {
    const timer = timers.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.delete(id);
    }
    set({ toasts: get().toasts.filter((toast) => toast.id !== id) });
  },
}));

export function toastSuccess(title: string, description?: string): void {
  useToastStore.getState().addToast({ title, description, variant: 'success' });
}

export function toastError(title: string, description?: string): void {
  useToastStore.getState().addToast({ title, description, variant: 'error' });
}

export function toastInfo(title: string, description?: string): void {
  useToastStore.getState().addToast({ title, description, variant: 'info' });
}
