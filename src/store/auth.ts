import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser, TokenPair } from '@/types/auth';
import { decodeJwt } from '@/utils/jwt';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  setTokens: (tokens: TokenPair) => void;
  clearTokens: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setTokens: ({ accessToken, refreshToken }) => {
        const payload = decodeJwt<{ sub?: string; id?: string; email?: string; role?: AuthUser['role'] }>(
          accessToken,
        );
        const id = payload?.sub ?? payload?.id;
        return set({
          accessToken,
          refreshToken,
          user:
            id && payload?.email && payload?.role
              ? { id, email: payload.email, role: payload.role }
              : null,
        });
      },
      clearTokens: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    { name: 'olea-auth' },
  ),
);
