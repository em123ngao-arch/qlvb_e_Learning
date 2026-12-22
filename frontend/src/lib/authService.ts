import { UserSession } from '@app-types/auth';
import apiClient, { ApiError } from './apiClient';

interface LoginResponse {
  success: boolean;
  access?: string;
  refresh?: string;
  user?: {
    id?: number;
    username?: string;
    fullName?: string;
    full_name?: string;
    role?: 'admin' | 'staff';
    roleTitle?: string;
    position?: string;
    department?: string;
    unit?: string;
    don_vi_id?: number;
    donViId?: number;
    email?: string;
  };
  error?: string;
  detail?: string;
}

function clearStoredSession(): void {
  localStorage.removeItem('elearning_access_token');
  localStorage.removeItem('elearning_refresh_token');
  localStorage.removeItem('elearning_session');
}

export const authService = {
  async login(credentials: { username: string; password: string }): Promise<UserSession> {
    clearStoredSession();
    const cleanUsername = credentials.username.trim();
    const data = await apiClient.post<LoginResponse>('/api/auth/login/', {
      username: cleanUsername,
      password: credentials.password,
    });

    if (!data?.access) {
      throw new ApiError(401, { error: data?.error || data?.detail || 'Đăng nhập không thành công.' });
    }

    const raw = data.user || {};
    const session: UserSession = {
      id: raw.id,
      username: raw.username || cleanUsername,
      fullName: raw.fullName || raw.full_name || cleanUsername,
      role: raw.role === 'admin' ? 'admin' : 'staff',
      roleTitle: raw.roleTitle || raw.position || 'CBNV',
      token: data.access,
      don_vi_id: raw.don_vi_id ?? raw.donViId,
      donViId: raw.donViId ?? raw.don_vi_id,
      department: raw.department ?? raw.unit,
      unit: raw.unit ?? raw.department,
      email: raw.email,
    };

    localStorage.setItem('elearning_access_token', data.access);
    if (data.refresh) localStorage.setItem('elearning_refresh_token', data.refresh);
    localStorage.setItem('elearning_session', JSON.stringify(session));
    window.dispatchEvent(new Event('elearning_auth_changed'));
    return session;
  },

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem('elearning_refresh_token');
    try {
      if (refreshToken) {
        await apiClient.post('/api/auth/logout/', { refresh: refreshToken });
      }
    } catch {
      // ignore logout API failure
    } finally {
      clearStoredSession();
      window.dispatchEvent(new Event('elearning_auth_changed'));
    }
  },

  getSession(): UserSession | null {
    try {
      const raw = localStorage.getItem('elearning_session');
      return raw ? (JSON.parse(raw) as UserSession) : null;
    } catch {
      return null;
    }
  },

  isAuthenticated(): boolean {
    return Boolean(localStorage.getItem('elearning_access_token') && localStorage.getItem('elearning_session'));
  },
};

export default authService;
