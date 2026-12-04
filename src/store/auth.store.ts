import { create } from 'zustand';
import { authService } from '@/services/auth.service';
import { ApiError, getErrorMessage, isUnauthorized } from '@/utils/api-error';
import type {
  AuthUser,
  ConnectedAccount,
  LoginPayload,
  RegisterPayload,
  RegisterResult,
  UserRole,
} from '@/types/auth';

export type SessionStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated' | 'error';
export type AccountsStatus = 'idle' | 'loading' | 'ready' | 'error';

interface AuthState {
  user: AuthUser | null;
  accounts: ConnectedAccount[];
  accountsStatus: AccountsStatus;
  accountsError: string | null;
  switcherOpen: boolean;
  switchingAccountId: string | null;
  status: SessionStatus;
  initialized: boolean;
  error: string | null;
  initialize: (force?: boolean) => Promise<void>;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  adminLogin: (payload: LoginPayload) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<RegisterResult>;
  logout: () => Promise<AuthUser | null>;
  clearSession: () => void;
  setUser: (user: AuthUser) => void;
  refreshUser: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
  openSwitcher: () => void;
  closeSwitcher: () => void;
  loadAccounts: () => Promise<void>;
  switchAccount: (accountId: string) => Promise<AuthUser>;
  recoverSession: () => Promise<boolean>;
}

let initializationPromise: Promise<void> | null = null;
let recoveryPromise: Promise<boolean> | null = null;

function isAdminRole(role: UserRole): boolean {
  return role === 'admin' || role === 'super_admin';
}

function updateActiveAccount(
  accounts: ConnectedAccount[],
  user: AuthUser,
): ConnectedAccount[] {
  return accounts.map((account) =>
    account.isActive
      ? {
          ...account,
          name: user.name,
          username: user.username,
          avatarUrl: user.avatarUrl,
          emailVerified: user.emailVerified,
          isPrivate: user.isPrivate,
        }
      : account,
  );
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accounts: [],
  accountsStatus: 'idle',
  accountsError: null,
  switcherOpen: false,
  switchingAccountId: null,
  status: 'idle',
  initialized: false,
  error: null,

  initialize: (force = false) => {
    const { initialized, status, user } = get();
    if (!force && initialized) return Promise.resolve();
    if (!force && user && status === 'authenticated') return Promise.resolve();
    if (initializationPromise) return initializationPromise;

    set({ status: 'loading', error: null });

    initializationPromise = authService
      .me()
      .then((user) => {
        set({ user, status: 'authenticated', initialized: true, error: null });
        void get().loadAccounts();
      })
      .catch(async (error: unknown) => {
        if (isUnauthorized(error)) {
          const recovered = await get().recoverSession();
          if (recovered) return;
          set({
            user: null,
            accounts: [],
            accountsStatus: 'ready',
            accountsError: null,
            status: 'unauthenticated',
            initialized: true,
            error: null,
          });
          return;
        }
        set({
          user: null,
          status: 'error',
          initialized: true,
          error: getErrorMessage(error),
        });
      })
      .finally(() => {
        initializationPromise = null;
      });

    return initializationPromise;
  },

  login: async (payload) => {
    await authService.login(payload);
    // Do not redirect until the browser has proven it can read the newly
    // issued HttpOnly session. A Set-Cookie that the browser rejected (for
    // example SameSite=None without Secure) would otherwise look like a
    // successful login and then immediately bounce back to /login.
    const user = await authService.me();
    set({
      user,
      status: 'authenticated',
      initialized: true,
      error: null,
    });
    void get().loadAccounts();
    return user;
  },

  adminLogin: async (payload) => {
    const response = await authService.adminLogin(payload);
    if (!isAdminRole(response.user.role)) {
      throw new ApiError(
        'This account does not have administrator access.',
        403,
        'ADMIN_ACCESS_REQUIRED',
      );
    }
    const user = await authService.me();
    set({
      user,
      status: 'authenticated',
      initialized: true,
      error: null,
    });
    void get().loadAccounts();
    return user;
  },

  register: async (payload) => {
    const result = await authService.register(payload);
    if (result.user) {
      set({
        user: result.user,
        status: 'authenticated',
        initialized: true,
        error: null,
      });
      void get().loadAccounts();
    } else {
      set({ user: null, status: 'unauthenticated', initialized: true, error: null });
    }
    return result;
  },

  logout: async () => {
    const result = await authService.logout();
    if (result.user) {
      set({
        user: result.user,
        accounts: result.accounts,
        accountsStatus: 'ready',
        accountsError: null,
        status: 'authenticated',
        initialized: true,
        error: null,
        switcherOpen: false,
        switchingAccountId: null,
      });
      return result.user;
    }

    set({
      user: null,
      accounts: result.accounts,
      accountsStatus: 'ready',
      accountsError: null,
      status: 'unauthenticated',
      initialized: true,
      error: null,
      switcherOpen: false,
      switchingAccountId: null,
    });
    return null;
  },

  clearSession: () => {
    set({
      user: null,
      accounts: [],
      accountsStatus: 'idle',
      accountsError: null,
      status: 'unauthenticated',
      initialized: true,
      error: null,
      switcherOpen: false,
      switchingAccountId: null,
    });
  },

  setUser: (user) => {
    set((state) => ({
      user,
      status: 'authenticated',
      initialized: true,
      accounts: updateActiveAccount(state.accounts, user),
    }));
  },

  refreshUser: async () => {
    try {
      const user = await authService.me();
      set((state) => ({
        user,
        status: 'authenticated',
        error: null,
        accounts: updateActiveAccount(state.accounts, user),
      }));
    } catch (error) {
      if (isUnauthorized(error)) {
        const recovered = await get().recoverSession();
        if (!recovered) get().clearSession();
        return;
      }
      set({ error: getErrorMessage(error) });
    }
  },

  hasRole: (...roles) => {
    const role = get().user?.role;
    return role ? roles.includes(role) : false;
  },

  openSwitcher: () => {
    set({ switcherOpen: true });
    void get().loadAccounts();
  },

  closeSwitcher: () => {
    set({ switcherOpen: false });
  },

  loadAccounts: async () => {
    set({ accountsStatus: 'loading', accountsError: null });
    try {
      const result = await authService.getAccounts();
      set({
        accounts: result.accounts,
        accountsStatus: 'ready',
        accountsError: null,
      });
    } catch (error) {
      set({
        accountsStatus: 'error',
        accountsError: getErrorMessage(error),
      });
    }
  },

  switchAccount: async (accountId) => {
    if (get().switchingAccountId) {
      throw new ApiError('An account switch is already in progress.', 409, 'SWITCH_IN_PROGRESS');
    }

    set({ switchingAccountId: accountId, accountsError: null });
    try {
      const result = await authService.switchAccount(accountId);
      set({
        user: result.user,
        accounts: updateActiveAccount(result.accounts, result.user),
        accountsStatus: 'ready',
        accountsError: null,
        status: 'authenticated',
        initialized: true,
        error: null,
        switchingAccountId: null,
      });
      return result.user;
    } catch (error) {
      set({ switchingAccountId: null });
      if (isUnauthorized(error)) {
        void get().loadAccounts();
      }
      throw error;
    }
  },

  recoverSession: () => {
    if (recoveryPromise) return recoveryPromise;

    recoveryPromise = (async () => {
      try {
        const result = await authService.getAccounts();
        set({
          accounts: result.accounts,
          accountsStatus: 'ready',
          accountsError: null,
        });

        for (const account of result.accounts) {
          try {
            const switched = await authService.switchAccount(account.id);
            set({
              user: switched.user,
              accounts: updateActiveAccount(switched.accounts, switched.user),
              accountsStatus: 'ready',
              accountsError: null,
              status: 'authenticated',
              initialized: true,
              error: null,
            });
            return true;
          } catch {
            // Try the next connected account without affecting the others.
          }
        }
      } catch {
        // The account registry could not be reached.
      }
      return false;
    })().finally(() => {
      recoveryPromise = null;
    });

    return recoveryPromise;
  },
}));

if (typeof window !== 'undefined') {
  window.addEventListener('socialy:session-expired', () => {
    const store = useAuthStore.getState();
    void store.recoverSession().then((recovered) => {
      if (!recovered) store.clearSession();
    });
  });
}
