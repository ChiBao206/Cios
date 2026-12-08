import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  getGoogleOAuthConfig,
  getRequestOrigin,
  isAllowedMobileRedirect,
  OAUTH_MOBILE_REDIRECT_COOKIE,
  OAUTH_STATE_COOKIE,
} from '../../../../lib/googleAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const origin = getRequestOrigin(req);
  const config = getGoogleOAuthConfig();
  const { searchParams } = new URL(req.url);
  const mobileRedirect = isAllowedMobileRedirect(searchParams.get('mobile_redirect'));

  if (!config) {
    if (mobileRedirect) {
      const sep = mobileRedirect.includes('?') ? '&' : '?';
      return NextResponse.redirect(`${mobileRedirect}${sep}google_error=missing_config`);
    }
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
    hl: 'vi',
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

  if (mobileRedirect) {
    response.cookies.set(OAUTH_MOBILE_REDIRECT_COOKIE, mobileRedirect, {
      httpOnly: true,
      sameSite: 'lax',
      secure: origin.startsWith('https://'),
      path: '/',
      maxAge: 600,
    });
  } else {
    response.cookies.delete(OAUTH_MOBILE_REDIRECT_COOKIE);
  }

  return response;
}
