import { create } from 'zustand';
import { notificationsService } from '@/services/notifications.service';
import { isUnauthorized } from '@/utils/api-error';

interface NotificationState {
  unreadCount: number;
  loading: boolean;
  refresh: () => Promise<void>;
  setUnreadCount: (count: number) => void;
  increment: () => void;
  markAllRead: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  unreadCount: 0,
  loading: false,

  refresh: async () => {
    set({ loading: true });
    try {
      const count = await notificationsService.getUnreadCount();
      set({ unreadCount: count, loading: false });
    } catch (error) {
      if (isUnauthorized(error)) {
        set({ unreadCount: 0, loading: false });
        return;
      }
      set({ loading: false });
    }
  },

  setUnreadCount: (count) => set({ unreadCount: Math.max(0, count) }),

  increment: () => set({ unreadCount: get().unreadCount + 1 }),

  markAllRead: () => set({ unreadCount: 0 }),
}));
