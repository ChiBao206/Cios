import mongoose from 'mongoose';
import connectDB from './mongodb';
import User from '../models/User';
import RevokedToken from '../models/RevokedToken';
import { getSessionFromRequest, sanitizeUser, type SessionPayload } from './auth';

export interface VerifiedSessionResult {
  session: SessionPayload;
  user: Record<string, unknown>;
}

/**
 * Verify a request's session token cryptographically AND against MongoDB revocation state
 * (RevokedToken blacklist + User.tokenVersion). Logged-out or password-changed tokens
 * immediately return null (401) even if replayed directly.
 */
export async function getVerifiedSessionWithUser(
  req: Request
): Promise<VerifiedSessionResult | null> {
  const rawSession = getSessionFromRequest(req);
  if (!rawSession || !rawSession.userId) return null;

  try {
    await connectDB();

    if (rawSession.jti) {
      const revoked = await RevokedToken.exists({ jti: rawSession.jti });
      if (revoked) return null;
    }

    if (!mongoose.Types.ObjectId.isValid(rawSession.userId)) {
      return null;
    }

    const userDoc = await User.findById(rawSession.userId)
      .select('username full_name email phone role avatar image authProvider tokenVersion')
      .lean();

    if (!userDoc || Array.isArray(userDoc)) {
      return null;
    }

    const rec = userDoc as Record<string, unknown>;
    const currentTv = Number(rec.tokenVersion || 0);
    const tokenTv = Number(rawSession.tv ?? 0);
    if (tokenTv !== currentTv) {
      return null;
    }

    const liveSession: SessionPayload = {
      ...rawSession,
      userId: String(rec._id || rawSession.userId),
      username: String(rec.username || rawSession.username),
      email: rec.email ? String(rec.email) : undefined,
      phone: rec.phone ? String(rec.phone) : undefined,
      role: String(rec.role || '0'),
      tv: currentTv,
    };

    return {
      session: liveSession,
      user: sanitizeUser(rec) as Record<string, unknown>,
    };
  } catch (error) {
    console.error('getVerifiedSession error:', error);
    return null;
  }
}

/** Return the live verified SessionPayload or null if invalid/revoked. */
export async function getVerifiedSession(req: Request): Promise<SessionPayload | null> {
  const res = await getVerifiedSessionWithUser(req);
  return res ? res.session : null;
}

/**
 * Immediately revoke the session token from this request on the server:
 * 1) Records its `jti` in RevokedToken (TTL auto-cleanup on expiry).
 * 2) Optionally increments User.tokenVersion to invalidate all active tokens for this user.
 */
export async function revokeSessionFromRequest(
  req: Request,
  revokeAllUserTokens = true
): Promise<void> {
  const session = getSessionFromRequest(req);
  if (!session) return;

  try {
    await connectDB();

    if (session.jti) {
      const expDate =
        typeof session.exp === 'number' && session.exp > Date.now()
          ? new Date(session.exp)
          : new Date(Date.now() + 24 * 60 * 60 * 1000);
      await RevokedToken.updateOne(
        { jti: session.jti },
        { $setOnInsert: { jti: session.jti, userId: session.userId, expiresAt: expDate } },
        { upsert: true }
      ).catch(() => {});
    }

    if (revokeAllUserTokens && mongoose.Types.ObjectId.isValid(session.userId)) {
      await User.updateOne(
        { _id: session.userId },
        { $inc: { tokenVersion: 1 } }
      ).catch(() => {});
    }
  } catch (error) {
    console.error('revokeSessionFromRequest error:', error);
  }
}
