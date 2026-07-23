import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authService, type AuthUser } from '../services/authService';

interface AuthStore {
  token: string | null;
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      loading: false,
      error: null,
      login: async (email, password) => {
        set({ loading: true, error: null });
        try {
          const { access_token, user } = await authService.login(email, password);
          set({ token: access_token, user, loading: false });
        } catch (err) {
          const message =
            (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
            'Invalid email or password';
          set({ error: message, loading: false });
          throw err;
        }
      },
      logout: () => set({ token: null, user: null, error: null }),
    }),
    { name: 'expensive-tracker:auth' },
  ),
);
