import apiClient from '@/lib/api-client';
import type { AuthResult, User } from '@/types';

export interface LoginInput { email: string; password: string; }
export interface RegisterInput { email: string; password: string; firstName?: string; lastName?: string; organizationName: string; }

export const authApi = {
  login: async (input: LoginInput): Promise<AuthResult> => {
    const { data } = await apiClient.post('/auth/login', input);
    return data.data;
  },
  register: async (input: RegisterInput): Promise<AuthResult> => {
    const { data } = await apiClient.post('/auth/register', input);
    return data.data;
  },
  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout');
  },
  refresh: async (): Promise<{ accessToken: string }> => {
    const { data } = await apiClient.post('/auth/refresh');
    return data.data;
  },
  me: async (): Promise<User> => {
    const { data } = await apiClient.get('/auth/me');
    return data.data;
  },
};
