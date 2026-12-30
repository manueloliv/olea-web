import { api } from './client';
import type { TokenPair } from '@/types/auth';

export const authApi = {
  async register(email: string, password: string): Promise<TokenPair> {
    const { data } = await api.post<TokenPair>('/auth/register', { email, password });
    return data;
  },
  async login(email: string, password: string): Promise<TokenPair> {
    const { data } = await api.post<TokenPair>('/auth/login', { email, password });
    return data;
  },
  async logout(refreshToken: string): Promise<void> {
    await api.post('/auth/logout', { refreshToken });
  },
  async forgotPassword(email: string): Promise<void> {
    await api.post('/auth/forgot-password', { email });
  },
  async resetPassword(input: {
    email: string;
    code: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<void> {
    await api.post('/auth/reset-password', input);
  },
};
