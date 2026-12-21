import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongodb';
import User from '../../../../models/User';
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  hashPassword,
  isMobileClientRequest,
  verifyPassword,
} from '../../../../lib/auth';
import { getVerifiedSession } from '../../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    if (!session) {
      return NextResponse.json({ message: 'Bạn cần đăng nhập lại để đổi mật khẩu.' }, { status: 401 });
    }

    const body = await req.json();
    const oldPassword = String(body?.oldPassword || '');
    const newPassword = String(body?.newPassword || '');

    if (!oldPassword || newPassword.length < 6) {
      return NextResponse.json(
        { message: 'Vui lòng nhập mật khẩu cũ và mật khẩu mới từ 6 ký tự trở lên.' },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findById(session.userId);
    if (!user || !verifyPassword(oldPassword, user.password)) {
      return NextResponse.json({ message: 'Mật khẩu hiện tại không đúng.' }, { status: 400 });
    }

    user.password = hashPassword(newPassword);
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;
    await user.save();

    // Re-issue a fresh token/cookie for this device while all old tokens are permanently revoked
    const freshToken = createSessionToken(user.toObject());
    const isMobile = isMobileClientRequest(req, body);
    const res = NextResponse.json(
      isMobile
        ? { ok: true, message: 'Đổi mật khẩu thành công.', token: freshToken }
        : { ok: true, message: 'Đổi mật khẩu thành công.' },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
    res.cookies.set(SESSION_COOKIE_NAME, freshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
      secure: process.env.NODE_ENV === 'production',
    });
    return res;
  } catch (error) {
    console.error('Change password error:', error);
    return NextResponse.json({ message: 'Lỗi khi đổi mật khẩu.' }, { status: 500 });
  }
}
