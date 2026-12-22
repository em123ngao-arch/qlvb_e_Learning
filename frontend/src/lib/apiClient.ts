import { t } from '@i18n/translate';

export interface ApiErrorResponse {
  success?: boolean;
  error?: string;
  detail?: string;
  message?: string;
  [key: string]: unknown;
}

export class ApiError extends Error {
  status: number;
  data: ApiErrorResponse;

  constructor(status: number, data: ApiErrorResponse, message?: string) {
    super(message || data.error || data.detail || data.message || t('common.apiError', { status: String(status) }));
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

const BASE_URL = import.meta.env.VITE_API_URL || '';

let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else if (token) prom.resolve(token);
  });
  failedQueue = [];
};

async function handleResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers?.get ? res.headers.get('content-type') : null;
  const isJson = !contentType || contentType.includes('application/json');
  let data: unknown = {};
  if (res.status !== 204) {
    if (isJson && typeof res.json === 'function') {
      data = await res.json().catch(() => ({}));
    } else if (typeof res.text === 'function') {
      const text = await res.text();
      data = text;
    }
  }
  if (!res.ok) {
    throw new ApiError(res.status, typeof data === 'object' && data !== null ? (data as ApiErrorResponse) : { error: String(data) });
  }
  return data as T;
}

function getCsrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export async function apiClient<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const headers = new Headers(options.headers || {});
  const isFormOrBinary =
    options.body instanceof FormData ||
    options.body instanceof URLSearchParams ||
    options.body instanceof Blob ||
    options.body instanceof ArrayBuffer ||
    ArrayBuffer.isView(options.body);

  if (!headers.has('Content-Type') && !isFormOrBinary) {
    headers.set('Content-Type', 'application/json');
  }

  const lang = (typeof window !== 'undefined' ? localStorage.getItem('elearning_lang') : null) || 'vi';
  if (!headers.has('Accept-Language')) {
    headers.set('Accept-Language', lang);
  }

  const token = localStorage.getItem('elearning_access_token');
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const method = (options.method || 'GET').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrf = getCsrfToken();
    if (csrf && !headers.has('X-CSRFToken')) headers.set('X-CSRFToken', csrf);
  }

  let response: Response;
  try {
    response = await fetch(url, { credentials: options.credentials || 'include', ...options, headers });
  } catch {
    throw new ApiError(0, { error: t('common.networkError') });
  }

  if (response.status === 401 && !endpoint.includes('/auth/login/') && !endpoint.includes('/token/refresh/')) {
    const refreshToken = localStorage.getItem('elearning_refresh_token');
    if (refreshToken) {
      if (!isRefreshing) {
        isRefreshing = true;
        try {
          const refreshHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
          const csrf = getCsrfToken();
          if (csrf) refreshHeaders['X-CSRFToken'] = csrf;

          const refreshRes = await fetch(`${BASE_URL}/api/auth/token/refresh/`, {
            method: 'POST',
            headers: refreshHeaders,
            credentials: 'include',
            body: JSON.stringify({ refresh: refreshToken }),
          });
          if (refreshRes.ok) {
            const refreshData = await refreshRes.json();
            const newAccess = refreshData.access;
            if (newAccess) {
              localStorage.setItem('elearning_access_token', newAccess);
              if (refreshData.refresh) localStorage.setItem('elearning_refresh_token', refreshData.refresh);
              processQueue(null, newAccess);
              isRefreshing = false;
              headers.set('Authorization', `Bearer ${newAccess}`);
              const retryRes = await fetch(url, { ...options, headers });
              return await handleResponse<T>(retryRes);
            }
          }
          throw new Error('Refresh failed');
        } catch (refreshErr) {
          processQueue(refreshErr, null);
          isRefreshing = false;
          localStorage.removeItem('elearning_access_token');
          localStorage.removeItem('elearning_refresh_token');
          localStorage.removeItem('elearning_session');
          window.dispatchEvent(new Event('elearning_auth_changed'));
          throw new ApiError(401, { error: t('auth.sessionExpired') });
        }
      } else {
        return new Promise<T>((resolve, reject) => {
          failedQueue.push({
            resolve: (newToken: string) => {
              headers.set('Authorization', `Bearer ${newToken}`);
              fetch(url, { ...options, headers }).then((r) => handleResponse<T>(r)).then(resolve).catch(reject);
            },
            reject,
          });
        });
      }
    } else {
      localStorage.removeItem('elearning_access_token');
      localStorage.removeItem('elearning_refresh_token');
      localStorage.removeItem('elearning_session');
      window.dispatchEvent(new Event('elearning_auth_changed'));
    }
  }

  return await handleResponse<T>(response);
}

function serializeBody(body?: unknown): BodyInit | undefined {
  if (body === undefined || body === null) return undefined;
  if (
    typeof body === 'string' ||
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body) ||
    body instanceof URLSearchParams
  ) {
    return body;
  }
  return JSON.stringify(body);
}

apiClient.get = <T>(endpoint: string, options?: RequestInit) =>
  apiClient<T>(endpoint, { ...options, method: 'GET' });

apiClient.post = <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
  apiClient<T>(endpoint, { ...options, method: 'POST', body: serializeBody(body) });

apiClient.put = <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
  apiClient<T>(endpoint, { ...options, method: 'PUT', body: serializeBody(body) });

apiClient.patch = <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
  apiClient<T>(endpoint, { ...options, method: 'PATCH', body: serializeBody(body) });

apiClient.delete = <T>(endpoint: string, options?: RequestInit) =>
  apiClient<T>(endpoint, { ...options, method: 'DELETE' });

export async function downloadBlob(endpoint: string, defaultFilename?: string): Promise<void> {
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
  const headers = new Headers();
  const token = localStorage.getItem('elearning_access_token');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(url, { method: 'GET', headers });
  if (!response.ok) {
    const errData: ApiErrorResponse = { error: t('common.apiError', { status: String(response.status) }) };
    if ((response.headers.get('content-type') || '').includes('application/json')) {
      const parsed = await response.json().catch(() => null);
      if (parsed && typeof parsed === 'object') Object.assign(errData, parsed);
    }
    throw new ApiError(response.status, errData);
  }

  const blob = await response.blob();
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  let filename = defaultFilename;
  if (!filename) {
    const disp = response.headers.get('Content-Disposition');
    const match = disp?.match(/filename="?([^";]+)"?/);
    filename = match?.[1] || t('common.defaultDownloadFilename');
  }
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

export default apiClient;
