'use client';

export interface WebSessionUser {
  _id?: string;
  id?: string;
  username: string;
  full_name?: string;
  email?: string;
  phone?: string;
  role?: string;
  avatar?: string;
  image?: string;
  authProvider?: string;
}

let inMemoryUser: WebSessionUser | null | undefined = undefined;
let inflightSessionPromise: Promise<WebSessionUser | null> | null = null;

/** Remove any legacy localStorage auth keys so no user data or tokens remain in browser storage. */
export function purgeLegacyAuthStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem('currentUser');
    window.localStorage.removeItem('cios_auth_token');
  } catch {
    // ignore storage errors
  }
}

/**
 * Fetch the authenticated user strictly from the backend (`/api/auth/me`),
 * backed by HttpOnly cookie + MongoDB token revocation (never trusts localStorage).
 */
export async function fetchCurrentUser(forceRefresh = false): Promise<WebSessionUser | null> {
  if (typeof window === 'undefined') return null;
  purgeLegacyAuthStorage();

  if (!forceRefresh && inMemoryUser !== undefined) {
    return inMemoryUser;
  }

  if (!forceRefresh && inflightSessionPromise) {
    return inflightSessionPromise;
  }

  inflightSessionPromise = fetch('/api/auth/me', {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
  })
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json().catch(() => null)) as {
        authenticated?: boolean;
        user?: WebSessionUser | null;
      } | null;
      if (data?.authenticated && data.user) {
        inMemoryUser = data.user;
        return data.user;
      }
      inMemoryUser = null;
      return null;
    })
    .catch(() => {
      inMemoryUser = null;
      return null;
    })
    .finally(() => {
      inflightSessionPromise = null;
    });

  return inflightSessionPromise;
}

/** Synchronously read cached in-memory user (never touches localStorage). */
export function getCachedWebUser(): WebSessionUser | null {
  return inMemoryUser ?? null;
}

/** Update in-memory user cache after login/profile update (never persists tokens or PII to localStorage). */
export function setWebAuthSession(user: WebSessionUser | null, _token?: string | null): void {
  purgeLegacyAuthStorage();
  inMemoryUser = user || null;
}

/** Revoke session on the backend (MongoDB RevokedToken + tokenVersion) and clear HttpOnly cookie. */
export async function clearWebAuthSession(): Promise<void> {
  purgeLegacyAuthStorage();
  inMemoryUser = null;
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
}

/** Build RequestInit using the browser's HttpOnly session cookie (no JS-accessible Bearer token). */
export function withAuthHeaders(init: RequestInit = {}): RequestInit {
  return {
    ...init,
    credentials: 'same-origin',
  };
}
