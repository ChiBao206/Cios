'use client';

const AUTH_TOKEN_KEY = 'cios_auth_token';

/** Read saved Web Bearer auth token from localStorage cleanly. */
export function getWebAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

/** Save authenticated Web user and Bearer token into localStorage. */
export function setWebAuthSession(user: unknown, token?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('currentUser', JSON.stringify(user));
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    }
  } catch {
    // ignore storage quota errors
  }
}

/** Clear saved Web auth session and notify server cookie logout endpoint. */
export async function clearWebAuthSession(): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem('currentUser');
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    } catch {
      // ignore
    }
  }
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
}

/** Build RequestInit with Authorization Bearer header and credentials included. */
export function withAuthHeaders(init: RequestInit = {}): RequestInit {
  const token = getWebAuthToken();
  const headers = new Headers(init.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return {
    ...init,
    credentials: 'same-origin',
    headers,
  };
}
