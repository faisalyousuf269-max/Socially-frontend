import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Toaster } from '@/components/ui/Toaster';
import { AccountSwitcherSheet } from '@/components/accounts/AccountSwitcherSheet';
import { RouteFallback } from '@/components/layout/RouteFallback';
import { LaunchSplash } from '@/components/layout/LaunchSplash';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { SettingsLayout } from '@/layouts/SettingsLayout';
import { AdminGuestOnly, GuestOnly, RequireAdmin, RequireAuth } from '@/routes/guards';
import { ScrollToTop } from '@/routes/ScrollToTop';
import { useAuthStore } from '@/store/auth.store';
import { pushService } from '@/services/push.service';

const SplashPage = lazy(() => import('@/pages/SplashPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('@/pages/auth/VerifyEmailPage'));
const AdminLoginPage = lazy(() => import('@/pages/auth/AdminLoginPage'));

const HomePage = lazy(() => import('@/pages/HomePage'));
const ExplorePage = lazy(() => import('@/pages/ExplorePage'));
const SearchPage = lazy(() => import('@/pages/SearchPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const PostDetailPage = lazy(() => import('@/pages/PostDetailPage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const CreatePage = lazy(() => import('@/pages/CreatePage'));
const ReelCreatePage = lazy(() => import('@/pages/ReelCreatePage'));
const SavedPage = lazy(() => import('@/pages/SavedPage'));
const MessagesPage = lazy(() => import('@/pages/MessagesPage'));
const ReelsPage = lazy(() => import('@/pages/ReelsPage'));

const SettingsOverviewPage = lazy(() => import('@/pages/settings/SettingsOverviewPage'));
const EditProfilePage = lazy(() => import('@/pages/settings/EditProfilePage'));
const PrivacyPage = lazy(() => import('@/pages/settings/PrivacyPage'));
const SecurityPage = lazy(() => import('@/pages/settings/SecurityPage'));
const NotificationsSettingsPage = lazy(() => import('@/pages/settings/NotificationsPage'));

const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'));
const AdminPostsPage = lazy(() => import('@/pages/admin/AdminPostsPage'));
const AdminReportsPage = lazy(() => import('@/pages/admin/AdminReportsPage'));
const AdminAnalyticsPage = lazy(() => import('@/pages/admin/AdminAnalyticsPage'));
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage'));

function PushAccountBinding() {
  const userId = useAuthStore((state) => state.user?.id);

  useEffect(() => {
    void pushService.ensureServiceWorker();
  }, []);

  // Re-bind this browser's push channel whenever the active account changes so
  // a shared device never keeps receiving another account's notifications.
  useEffect(() => {
    if (!userId) return;
    void pushService.syncExistingSubscription().catch(() => undefined);

    // A rotated endpoint is normally repaired by the service worker itself.
    // The message listener and visibility check are fallbacks for browsers or
    // dev setups where the worker cannot call the API directly.
    const sync = () => {
      if (document.visibilityState === 'visible') {
        void pushService.syncExistingSubscription().catch(() => undefined);
      }
    };
    const onWorkerMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PUSH_SUBSCRIPTION_CHANGED') {
        void pushService.syncExistingSubscription().catch(() => undefined);
      }
    };

    document.addEventListener('visibilitychange', sync);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onWorkerMessage);
    }
    return () => {
      document.removeEventListener('visibilitychange', sync);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', onWorkerMessage);
      }
    };
  }, [userId]);

  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <LaunchSplash />
      <PushAccountBinding />
      <ScrollToTop />
      <Toaster />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<SplashPage />} />

          <Route element={<GuestOnly />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>
          </Route>

          <Route element={<AuthLayout />}>
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/accounts/login" element={<LoginPage />} />
            <Route path="/accounts/register" element={<RegisterPage />} />
            <Route path="/accounts/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/accounts/verify-email" element={<VerifyEmailPage />} />
          </Route>

          <Route element={<AdminGuestOnly />}>
            <Route element={<AuthLayout />}>
              <Route path="/admin/login" element={<AdminLoginPage />} />
            </Route>
          </Route>

          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/home" element={<HomePage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/profile/:username" element={<ProfilePage />} />
              <Route path="/post/:postId" element={<PostDetailPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/create" element={<CreatePage />} />
              <Route path="/create/reel" element={<ReelCreatePage />} />
              <Route path="/saved" element={<SavedPage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/messages/:conversationId" element={<MessagesPage />} />
              <Route path="/reels" element={<ReelsPage />} />
              <Route path="/reels/:postId" element={<ReelsPage />} />

              <Route path="/settings" element={<SettingsLayout />}>
                <Route index element={<SettingsOverviewPage />} />
                <Route path="edit-profile" element={<EditProfilePage />} />
                <Route path="privacy" element={<PrivacyPage />} />
                <Route path="notifications" element={<NotificationsSettingsPage />} />
                <Route path="security" element={<SecurityPage />} />
              </Route>
            </Route>
          </Route>

          <Route element={<RequireAdmin />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/posts" element={<AdminPostsPage />} />
              <Route path="/admin/reports" element={<AdminReportsPage />} />
              <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
              <Route path="/admin/settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      <AccountSwitcherSheet />
    </ErrorBoundary>
  );
}
