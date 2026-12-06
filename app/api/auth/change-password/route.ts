import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongodb';
import User from '../../../../models/User';
import {
  getSessionFromRequest,
  hashPassword,
  verifyPassword,
} from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = getSessionFromRequest(req);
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
    await user.save();

    return NextResponse.json({ ok: true, message: 'Đổi mật khẩu thành công.' }, { status: 200 });
  } catch (error) {
    console.error('Change password error:', error);
    return NextResponse.json({ message: 'Lỗi khi đổi mật khẩu.' }, { status: 500 });
  }
}
