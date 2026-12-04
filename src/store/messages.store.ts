import { create } from 'zustand';
import { messagesService } from '@/services/messages.service';
import { isUnauthorized } from '@/utils/api-error';

interface MessagesState {
  unreadCount: number;
  refresh: () => Promise<void>;
  setUnreadCount: (count: number) => void;
  increment: (by?: number) => void;
}

export const useMessagesStore = create<MessagesState>((set, get) => ({
  unreadCount: 0,

  refresh: async () => {
    try {
      const count = await messagesService.getUnreadCount();
      set({ unreadCount: count });
    } catch (error) {
      if (isUnauthorized(error)) set({ unreadCount: 0 });
    }
  },

  setUnreadCount: (count) => set({ unreadCount: Math.max(0, count) }),

  increment: (by = 1) => set({ unreadCount: Math.max(0, get().unreadCount + by) }),
}));
