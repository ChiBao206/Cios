import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  getGoogleOAuthConfig,
  getRequestOrigin,
  OAUTH_STATE_COOKIE,
} from '../../../../lib/googleAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const origin = getRequestOrigin(req);
  const config = getGoogleOAuthConfig();

  if (!config) {
    return NextResponse.redirect(`${origin}/login?google_error=missing_config`);
  }

  const state = crypto.randomBytes(24).toString('hex');
  const redirectUri = `${origin}/api/auth/google/callback`;

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });

  const response = NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );

  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: origin.startsWith('https://'),
    path: '/',
    maxAge: 600,
  });

  return response;
}
