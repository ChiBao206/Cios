import crypto from 'crypto';
import type { Model } from 'mongoose';

export const OAUTH_STATE_COOKIE = 'cios_google_state';
export const OAUTH_PENDING_COOKIE = 'cios_google_pending';
export const OAUTH_MOBILE_REDIRECT_COOKIE = 'cios_google_mobile_redirect';

/** Allow only safe local/Expo deep-link redirect URIs for mobile OAuth callbacks. */
export function isAllowedMobileRedirect(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 512) return null;
  try {
    const parsed = new URL(trimmed);
    const allowedSchemes = ['exp:', 'exps:', 'cios:', 'cios-camera:'];
    if (allowedSchemes.includes(parsed.protocol)) {
      return trimmed;
    }
    if (
      (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) ||
      (parsed.protocol === 'https:' && parsed.hostname === 'auth.expo.io')
    ) {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

export interface GoogleSessionPayload {
  userId: string;
  exp: number;
}

/** Resolve public request origin across localhost and Vercel reverse proxies. */
export function getRequestOrigin(req: Request): string {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '');
  if (configuredUrl) {
    return configuredUrl;
  }

  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https';
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return new URL(req.url).origin;
}

/** Return Google OAuth credentials from environment variables, or null if incomplete. */
export function getGoogleOAuthConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return null;
  }
  return { clientId, clientSecret };
}

/** Sign an OAuth payload with HMAC-SHA256 for short-lived httpOnly cookie storage. */
export function signOAuthPayload(payload: GoogleSessionPayload, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

/** Verify an HMAC-SHA256 signed OAuth cookie payload and check expiration. */
export function verifyOAuthPayload(token: string | undefined, secret: string): GoogleSessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as GoogleSessionPayload;
    if (!parsed.userId || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/** Compare two strings in constant time when lengths match. */
export function safeEqualStrings(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b) return false;
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

/** Build a URL-query-safe, unique username for newly created Google accounts. */
export async function buildUniqueUsername(
  preferredName: string | undefined,
  email: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  UserModel: Model<any>
): Promise<string> {
  const rawBase = (preferredName || email.split('@')[0] || 'user')
    .replace(/[?&#=+/\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const base = rawBase || 'user';

  const existing = await UserModel.findOne({ username: base }).lean();
  if (!existing) {
    return base;
  }

  for (let i = 0; i < 5; i++) {
    const suffix = crypto.randomBytes(2).toString('hex');
    const candidate = `${base}_${suffix}`;
    const clash = await UserModel.findOne({ username: candidate }).lean();
    if (!clash) {
      return candidate;
    }
  }

  return `${base}_${Date.now().toString(36)}`;
}

/** Escape regex special characters for exact case-insensitive email queries. */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
