import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileHeader } from '@/components/layout/MobileHeader';
import { BottomNav } from '@/components/layout/BottomNav';
import { RightSidebar } from '@/components/layout/RightSidebar';
import { CreatePickerModal } from '@/components/create/CreatePickerModal';
import { CallProvider } from '@/components/calls/CallProvider';
import { MessageAlertStack } from '@/components/messages/MessageAlertStack';
import { PushOnboarding } from '@/components/notifications/PushOnboarding';
import { useAuthStore } from '@/store/auth.store';
import { useNotificationStore } from '@/store/notification.store';
import { useMessagesStore } from '@/store/messages.store';
import { realtimeService } from '@/services/realtime.service';

export function AppLayout() {
  const user = useAuthStore((state) => state.user);
  const refreshUnread = useNotificationStore((state) => state.refresh);
  const incrementUnread = useNotificationStore((state) => state.increment);
  const refreshMessageUnread = useMessagesStore((state) => state.refresh);
  const incrementMessageUnread = useMessagesStore((state) => state.increment);

  useEffect(() => {
    if (!user) return;
    void refreshUnread();
    void refreshMessageUnread();
  }, [user, refreshUnread, refreshMessageUnread]);

  useEffect(() => {
    if (!user) return;
    return realtimeService.subscribeToNotifications(() => {
      incrementUnread();
    });
  }, [user, incrementUnread]);

  useEffect(() => {
    if (!user) return;
    return realtimeService.subscribeToMessages((event) => {
      // Call logs are history, not unread chat. Own messages from another tab
      // also must not inflate this account's badge.
      if (event.message.kind === 'call' || event.message.isMine) return;
      incrementMessageUnread();
    });
  }, [user, incrementMessageUnread]);

  return (
    <div className="min-h-screen lg:pl-[288px]">
      <a
        href="#main-content"
        className="sr-only z-[120] rounded-xl bg-surface px-4 py-2 font-semibold text-ink shadow-lift focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <Sidebar />
      <MobileHeader />

      <div className="mx-auto flex w-full max-w-[1140px] gap-8 px-4 sm:px-5 lg:px-6 xl:px-8">
        <main
          id="main-content"
          className="min-w-0 flex-1 pb-32 pt-4 sm:pt-5 lg:pb-14 lg:pt-8"
        >
          <Outlet />
        </main>
        <RightSidebar className="hidden xl:block" />
      </div>

      <BottomNav />
      <MessageAlertStack />
      <PushOnboarding />
      <CreatePickerModal />
      <CallProvider />
    </div>
  );
}
