import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongodb';
import User from '../../../../models/User';
import db from '../../../../db.json';
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  hashPassword,
  isHashedPassword,
  isMobileClientRequest,
  sanitizeUser,
  verifyPassword,
} from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const identifier = String(body?.usernameOrEmail || body?.username || '').trim();
    const password = String(body?.password || '');

    if (!identifier || !password) {
      return NextResponse.json(
        { message: 'Vui lòng nhập đầy đủ tên đăng nhập/email và mật khẩu.' },
        { status: 400 }
      );
    }

    await connectDB();
    const totalUsers = await User.countDocuments();
    if (totalUsers === 0 && Array.isArray(db.users) && db.users.length > 0) {
      const hashedUsers = db.users.map((u: Record<string, unknown>) => ({
        ...u,
        password:
          typeof u.password === 'string' && !isHashedPassword(u.password)
            ? hashPassword(u.password)
            : u.password,
      }));
      await User.insertMany(hashedUsers).catch(() => {});
    }

    const escaped = identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matched = await User.findOne({
      $or: [
        { username: identifier },
        { email: { $regex: new RegExp(`^${escaped}$`, 'i') } },
      ],
    });

    if (!matched || !verifyPassword(password, matched.password)) {
      return NextResponse.json(
        { message: 'Tên đăng nhập hoặc mật khẩu không chính xác.' },
        { status: 401 }
      );
    }

    // Transparently upgrade legacy plaintext password to scrypt hash on successful login
    if (!isHashedPassword(matched.password)) {
      matched.password = hashPassword(password);
      await matched.save().catch(() => {});
    }

    const userObj = matched.toObject();
    const token = createSessionToken(userObj);
    const safeUser = sanitizeUser(userObj);
    const isMobile = isMobileClientRequest(req, body);

    const res = NextResponse.json(
      isMobile ? { user: safeUser, token } : { user: safeUser },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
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
    console.error('Login error:', error);
    return NextResponse.json({ message: 'Không thể kết nối máy chủ đăng nhập.' }, { status: 500 });
  }
}
