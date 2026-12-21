import crypto from 'crypto';

export const SESSION_COOKIE_NAME = 'cios_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const OTP_TTL_MS = 5 * 60 * 1000;

export interface SessionPayload {
  userId: string;
  username: string;
  email?: string;
  phone?: string;
  role: string;
  tv?: number;
  jti?: string;
  exp: number;
}

export interface OtpChallengePayload {
  userId: string;
  email: string;
  otpHash: string;
  exp: number;
}

/** Resolve HMAC signing secret cleanly from server environment variables. */
export function getAuthSecret(): string {
  const configured =
    process.env.AUTH_SECRET?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    process.env.MONGODB_URI?.trim();
  if (configured) {
    return crypto.createHash('sha256').update(`cios_auth:${configured}`).digest('hex');
  }
  return 'cios_local_dev_fallback_secret_change_in_prod';
}

/** Hash a plaintext password with Node scrypt + random 16-byte salt. */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

/** Return true if stored value already uses scrypt format. */
export function isHashedPassword(stored: string | undefined | null): boolean {
  return typeof stored === 'string' && stored.startsWith('scrypt$') && stored.split('$').length === 3;
}

/** Verify plaintext password against scrypt hash or legacy plaintext password. */
export function verifyPassword(plain: string, stored: string | undefined | null): boolean {
  if (!plain || typeof stored !== 'string' || !stored) return false;

  if (isHashedPassword(stored)) {
    const [, salt, hexHash] = stored.split('$');
    if (!salt || !hexHash) return false;
    try {
      const derivedBuf = crypto.scryptSync(plain, salt, 64);
      const expectedBuf = Buffer.from(hexHash, 'hex');
      if (derivedBuf.length !== expectedBuf.length) return false;
      return crypto.timingSafeEqual(derivedBuf, expectedBuf);
    } catch {
      return false;
    }
  }

  const a = Buffer.from(plain, 'utf8');
  const b = Buffer.from(stored, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Sign arbitrary JSON payload with HMAC-SHA256 using URL-safe base64. */
function signTokenPayload(payload: object, secret = getAuthSecret()): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

/** Verify HMAC-SHA256 signed token and parse its JSON payload if valid. */
function verifyTokenPayload<T extends { exp?: number }>(token: string | undefined | null, secret = getAuthSecret()): T | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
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
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/** Issue a signed 30-day session token with unique jti and tokenVersion for instant revocation. */
export function createSessionToken(
  user: {
    _id?: unknown;
    id?: unknown;
    username?: string;
    email?: string;
    phone?: string;
    role?: string;
    tokenVersion?: number;
  },
  secret = getAuthSecret()
): string {
  const payload: SessionPayload = {
    userId: String(user._id || user.id || ''),
    username: String(user.username || ''),
    email: user.email ? String(user.email) : undefined,
    phone: user.phone ? String(user.phone) : undefined,
    role: String(user.role || '0'),
    tv: Number(user.tokenVersion || 0),
    jti: crypto.randomBytes(16).toString('hex'),
    exp: Date.now() + SESSION_TTL_MS,
  };
  return signTokenPayload(payload, secret);
}

/** Verify a raw session token string. */
export function verifySessionToken(token: string | undefined | null, secret = getAuthSecret()): SessionPayload | null {
  const parsed = verifyTokenPayload<SessionPayload>(token, secret);
  if (!parsed || !parsed.userId || !parsed.username) return null;
  return parsed;
}

/** Parse cookie header cleanly without relying on Next cookies() inside pure helpers. */
function readCookieValue(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const items = cookieHeader.split(';');
  for (const rawItem of items) {
    const idx = rawItem.indexOf('=');
    if (idx <= 0) continue;
    const key = rawItem.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(rawItem.slice(idx + 1).trim());
    }
  }
  return undefined;
}

/** Extract and verify authenticated session from Authorization Bearer header or cookie. */
export function getSessionFromRequest(req: Request, secret = getAuthSecret()): SessionPayload | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    const verified = verifySessionToken(bearer, secret);
    if (verified) return verified;
  }
  const cookieToken = readCookieValue(req.headers.get('cookie'), SESSION_COOKIE_NAME);
  if (cookieToken) {
    return verifySessionToken(cookieToken, secret);
  }
  return null;
}

/** Return true when session carries Admin role ('1' or 'admin'). */
export function isAdminSession(session: SessionPayload | null | undefined): boolean {
  if (!session) return false;
  const role = String(session.role || '0').toLowerCase();
  return role === '1' || role === 'admin';
}

/** Remove sensitive internal auth fields before returning a user record in JSON responses. */
export function sanitizeUser<T extends Record<string, unknown>>(user: T): Omit<T, 'password'> {
  if (!user || typeof user !== 'object') return user;
  const copy = { ...user } as Record<string, unknown>;
  delete copy.password;
  delete copy.tokenVersion;
  delete copy.__v;
  return copy as Omit<T, 'password'>;
}

/** Return true when the request comes from the React Native mobile client (needs Bearer token). */
export function isMobileClientRequest(req: Request, body?: Record<string, unknown>): boolean {
  const platformHeader = (req.headers.get('x-client-platform') || '').trim().toLowerCase();
  if (platformHeader === 'mobile' || platformHeader === 'ios' || platformHeader === 'android') {
    return true;
  }
  if (body && String(body.client || '').toLowerCase() === 'mobile') {
    return true;
  }
  try {
    const url = new URL(req.url);
    if (url.searchParams.get('client') === 'mobile') return true;
  } catch {
    // ignore invalid url
  }
  return false;
}

/** Create short-lived signed challenge token storing hashed OTP (never returns plaintext OTP). */
export function createOtpChallenge(
  userId: string,
  email: string,
  otp: string,
  secret = getAuthSecret()
): string {
  const normalizedEmail = email.trim().toLowerCase();
  const otpHash = crypto
    .createHmac('sha256', secret)
    .update(`${normalizedEmail}:${otp.trim()}`)
    .digest('hex');

  const payload: OtpChallengePayload = {
    userId: String(userId),
    email: normalizedEmail,
    otpHash,
    exp: Date.now() + OTP_TTL_MS,
  };
  return signTokenPayload(payload, secret);
}

/** Verify email + user-supplied OTP against signed challenge token. */
export function verifyOtpChallenge(
  challengeToken: string | undefined | null,
  email: string,
  otp: string,
  secret = getAuthSecret()
): OtpChallengePayload | null {
  const parsed = verifyTokenPayload<OtpChallengePayload>(challengeToken, secret);
  if (!parsed || !parsed.userId || !parsed.email || !parsed.otpHash) return null;

  const normalizedEmail = email.trim().toLowerCase();
  if (parsed.email !== normalizedEmail) return null;

  const candidateHash = crypto
    .createHmac('sha256', secret)
    .update(`${normalizedEmail}:${otp.trim()}`)
    .digest('hex');

  const a = Buffer.from(candidateHash, 'utf8');
  const b = Buffer.from(parsed.otpHash, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return parsed;
}
