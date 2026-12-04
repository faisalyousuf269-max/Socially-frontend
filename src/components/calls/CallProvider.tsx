import { useEffect } from 'react';
import { CallOverlay } from '@/components/calls/CallOverlay';
import { callsService } from '@/services/calls.service';
import { useAuthStore } from '@/store/auth.store';
import { useCallStore } from '@/store/call.store';

/**
 * Mounted once inside the authenticated app layout. It owns the global call
 * event subscription, so incoming calls appear on any SOCIALY page, and it
 * closes any live call when the account changes or the tab unloads.
 */
export function CallProvider() {
  const userId = useAuthStore((state) => state.user?.id);
  const bindRealtime = useCallStore((state) => state.bindRealtime);
  const recoverIncoming = useCallStore((state) => state.recoverIncoming);
  const reset = useCallStore((state) => state.reset);

  useEffect(() => {
    if (!userId) {
      reset();
      return;
    }
    const unbind = bindRealtime();
    void recoverIncoming();
    return () => {
      // Logout, account switch or layout teardown must not leave a call live on
      // the server after this tab stops rendering it.
      const { call, phase, isEnding } = useCallStore.getState();
      if (call && !isEnding && phase !== 'idle' && phase !== 'ended') {
        callsService.endOnUnload(call.id, phase);
      }
      unbind();
      reset();
    };
  }, [userId, bindRealtime, recoverIncoming, reset]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      const { call, phase, isEnding } = useCallStore.getState();
      if (!call || isEnding || phase === 'idle' || phase === 'ended') return;
      callsService.endOnUnload(call.id, phase);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  return <CallOverlay />;
}
