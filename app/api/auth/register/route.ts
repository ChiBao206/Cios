import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongodb';
import User from '../../../../models/User';
import { sendEmail } from '../../../../lib/sendEmail';
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  hashPassword,
  isMobileClientRequest,
  sanitizeUser,
} from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = String(body?.username || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const phone = String(body?.phone || '').trim();
    const fullName = String(body?.full_name || body?.fullname || '').trim();
    const password = String(body?.password || '');

    if (!username || !email || !password) {
      return NextResponse.json(
        { message: 'Vui lòng nhập đầy đủ tên đăng nhập, email và mật khẩu.' },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json({ message: 'Mật khẩu phải có ít nhất 6 ký tự.' }, { status: 400 });
    }

    await connectDB();
    const escapedUser = username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing = await User.findOne({
      $or: [
        { username: { $regex: new RegExp(`^${escapedUser}$`, 'i') } },
        { email: { $regex: new RegExp(`^${escapedEmail}$`, 'i') } },
      ],
    }).lean();

    if (existing) {
      return NextResponse.json(
        { message: 'Tên đăng nhập hoặc Email đã được sử dụng.' },
        { status: 409 }
      );
    }

    const created = await User.create({
      username,
      full_name: fullName,
      email,
      phone,
      password: hashPassword(password),
      role: '0',
    });

    if (email) {
      const subject = '🎉 Chào mừng bạn đến với CIOs - impossible is nothing!';
      const html = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #f8fafc;">
          <div style="text-align: center; padding-bottom: 20px; border-bottom: 2px solid #e2e8f0;">
            <h1 style="color: #1e293b; margin: 0;">🎥 CIOs - impossible is nothing</h1>
          </div>
          <h2 style="color: #3b82f6; text-align: center; margin-top: 30px;">Xin chào ${username}!</h2>
          <p style="color: #334155; font-size: 15px; line-height: 1.6;">Cảm ơn bạn đã đăng ký tài khoản tại <strong>CIOs - impossible is nothing</strong>.</p>
          <p style="color: #334155; font-size: 15px; line-height: 1.6;">Giờ đây bạn có thể mua sắm thiết bị an ninh chính hãng, theo dõi đơn hàng và nhận nhiều ưu đãi mới nhất.</p>
        </div>
      `;
      await sendEmail(email, subject, html).catch(() => {});
    }

    const userObj = created.toObject();
    const token = createSessionToken(userObj);
    const safeUser = sanitizeUser(userObj);
    const isMobile = isMobileClientRequest(req, body);

    const res = NextResponse.json(
      isMobile ? { user: safeUser, token } : { user: safeUser },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
      secure: process.env.NODE_ENV === 'production',
    });
    return res;
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ message: 'Đăng ký thất bại, vui lòng thử lại sau.' }, { status: 500 });
  }
}
