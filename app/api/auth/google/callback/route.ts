import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongodb';
import User from '../../../../../models/User';
import { sendEmail } from '../../../../../lib/sendEmail';
import {
  buildUniqueUsername,
  escapeRegex,
  getGoogleOAuthConfig,
  getRequestOrigin,
  isAllowedMobileRedirect,
  OAUTH_MOBILE_REDIRECT_COOKIE,
  OAUTH_PENDING_COOKIE,
  OAUTH_STATE_COOKIE,
  safeEqualStrings,
  signOAuthPayload,
} from '../../../../../lib/googleAuth';

export const dynamic = 'force-dynamic';

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

function redirectLoginError(origin: string, errorCode: string, mobileRedirect: string | null): NextResponse {
  const target = mobileRedirect
    ? `${mobileRedirect}${mobileRedirect.includes('?') ? '&' : '?'}google_error=${encodeURIComponent(errorCode)}`
    : `${origin}/login?google_error=${encodeURIComponent(errorCode)}`;
  const res = NextResponse.redirect(target);
  res.cookies.delete(OAUTH_STATE_COOKIE);
  res.cookies.delete(OAUTH_MOBILE_REDIRECT_COOKIE);
  return res;
}

export async function GET(req: Request) {
  const origin = getRequestOrigin(req);
  const config = getGoogleOAuthConfig();
  const cookieStore = await cookies();
  const mobileRedirect = isAllowedMobileRedirect(
    cookieStore.get(OAUTH_MOBILE_REDIRECT_COOKIE)?.value
  );

  if (!config) {
    return redirectLoginError(origin, 'missing_config', mobileRedirect);
  }

  const { searchParams } = new URL(req.url);
  const oauthError = searchParams.get('error');
  if (oauthError) {
    return redirectLoginError(origin, 'cancelled', mobileRedirect);
  }

  const code = searchParams.get('code');
  const state = searchParams.get('state') || undefined;
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !safeEqualStrings(state, expectedState)) {
    return redirectLoginError(origin, 'invalid_state', mobileRedirect);
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text().catch(() => '');
      console.error('Google token exchange failed:', tokenRes.status, errText);
      return redirectLoginError(origin, 'auth_failed', mobileRedirect);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return redirectLoginError(origin, 'auth_failed', mobileRedirect);
    }

    const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userInfoRes.ok) {
      console.error('Google userinfo fetch failed:', userInfoRes.status);
      return redirectLoginError(origin, 'auth_failed', mobileRedirect);
    }

    const profile = (await userInfoRes.json()) as GoogleUserInfo;
    if (!profile.email || profile.email_verified === false) {
      return redirectLoginError(origin, 'email_unverified', mobileRedirect);
    }

    const normalizedEmail = profile.email.trim().toLowerCase();
    await connectDB();

    const emailQuery = { email: { $regex: new RegExp(`^${escapeRegex(normalizedEmail)}$`, 'i') } };
    let user = profile.sub
      ? await User.findOne({ $or: [{ googleId: profile.sub }, emailQuery] })
      : await User.findOne(emailQuery);

    if (user) {
      const updates: Record<string, string> = {};
      if (profile.sub && !user.googleId) updates.googleId = profile.sub;
      if (profile.picture && !user.avatar) updates.avatar = profile.picture;
      if (profile.picture && !user.image) updates.image = profile.picture;
      if (profile.name && !user.full_name) updates.full_name = profile.name;

      if (Object.keys(updates).length > 0) {
        user = await User.findByIdAndUpdate(user._id, { $set: updates }, { new: true });
      }
    } else {
      const username = await buildUniqueUsername(profile.name, normalizedEmail, User);
      user = await User.create({
        username,
        full_name: profile.name?.trim() || username,
        email: normalizedEmail,
        password: crypto.randomBytes(24).toString('hex'),
        role: '0',
        avatar: profile.picture || '',
        image: profile.picture || '',
        googleId: profile.sub || '',
        authProvider: 'google',
      });

      if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        const subject = '🎉 Chào mừng bạn đến với CIOs - impossible is nothing!';
        const html = `
          <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #f8fafc;">
            <div style="text-align: center; padding-bottom: 20px; border-bottom: 2px solid #e2e8f0;">
              <h1 style="color: #1e293b; margin: 0;">🎥 CIOs - impossible is nothing</h1>
            </div>
            <h2 style="color: #3b82f6; text-align: center; margin-top: 30px;">Xin chào ${username}!</h2>
            <p style="color: #334155; font-size: 15px; line-height: 1.6;">Cảm ơn bạn đã đăng nhập bằng Google tại <strong>CIOs - impossible is nothing</strong>. Tài khoản của bạn đã sẵn sàng để mua sắm các thiết bị an ninh chất lượng cao.</p>
            <div style="text-align: center; margin: 35px 0;">
              <a href="${origin}" style="background-color: #0284c7; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">Vào Mua Sắm Ngay</a>
            </div>
          </div>
        `;
        await sendEmail(normalizedEmail, subject, html).catch((err) =>
          console.log('Lỗi gửi mail chào mừng Google:', err)
        );
      }
    }

    if (!user) {
      return redirectLoginError(origin, 'auth_failed', mobileRedirect);
    }

    const pendingToken = signOAuthPayload(
      { userId: String(user._id), exp: Date.now() + 5 * 60 * 1000 },
      config.clientSecret
    );

    if (mobileRedirect) {
      const sep = mobileRedirect.includes('?') ? '&' : '?';
      const mobileRes = NextResponse.redirect(
        `${mobileRedirect}${sep}google=success&token=${encodeURIComponent(pendingToken)}`
      );
      mobileRes.cookies.delete(OAUTH_STATE_COOKIE);
      mobileRes.cookies.delete(OAUTH_MOBILE_REDIRECT_COOKIE);
      return mobileRes;
    }

    const response = NextResponse.redirect(`${origin}/login?google=success`);
    response.cookies.delete(OAUTH_STATE_COOKIE);
    response.cookies.delete(OAUTH_MOBILE_REDIRECT_COOKIE);
    response.cookies.set(OAUTH_PENDING_COOKIE, pendingToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: origin.startsWith('https://'),
      path: '/',
      maxAge: 300,
    });

    return response;
  } catch (error) {
    console.error('Google OAuth callback error:', error);
    return redirectLoginError(origin, 'auth_failed', mobileRedirect);
  }
}
