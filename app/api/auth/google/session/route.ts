import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongodb';
import User from '../../../../../models/User';
import {
  getGoogleOAuthConfig,
  OAUTH_PENDING_COOKIE,
  verifyOAuthPayload,
} from '../../../../../lib/googleAuth';
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  isMobileClientRequest,
  sanitizeUser,
} from '../../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const config = getGoogleOAuthConfig();
  const cookieStore = await cookies();
  const { searchParams } = new URL(req.url);
  const authHeader = req.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const queryToken = searchParams.get('token')?.trim() || undefined;
  const pendingToken = bearerToken || queryToken || cookieStore.get(OAUTH_PENDING_COOKIE)?.value;

  const clearResponse = (body: Record<string, unknown>, status: number) => {
    const res = NextResponse.json(body, {
      status,
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' },
    });
    res.cookies.delete(OAUTH_PENDING_COOKIE);
    return res;
  };

  if (!config) {
    return clearResponse({ error: 'missing_config' }, 500);
  }

  const payload = verifyOAuthPayload(pendingToken, config.clientSecret);
  if (!payload) {
    return clearResponse({ error: 'invalid_session' }, 401);
  }

  try {
    await connectDB();
    const userDoc = await User.findById(payload.userId).lean();
    if (!userDoc || Array.isArray(userDoc)) {
      return clearResponse({ error: 'user_not_found' }, 404);
    }

    const userRecord = userDoc as Record<string, unknown>;
    const safeUser = sanitizeUser(userRecord);
    const sessionToken = createSessionToken(userRecord);
    const isMobile = isMobileClientRequest(req);
    const res = clearResponse(
      isMobile ? { user: safeUser, token: sessionToken } : { user: safeUser },
      200
    );
    res.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
      secure: process.env.NODE_ENV === 'production',
    });
    return res;
  } catch (error) {
    console.error('Google session fetch error:', error);
    return clearResponse({ error: 'server_error' }, 500);
  }
}
