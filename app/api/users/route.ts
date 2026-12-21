import { NextResponse } from 'next/server';
import connectDB from '../../../lib/mongodb';
import User from '../../../models/User';
import { sendEmail } from '../../../lib/sendEmail';
import db from '../../../db.json';
import {
  hashPassword,
  isAdminSession,
  isHashedPassword,
  sanitizeUser,
} from '../../../lib/auth';
import { getVerifiedSession } from '../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const session = await getVerifiedSession(req);
  if (!session) {
    return NextResponse.json({ message: 'Vui lòng đăng nhập để xem thông tin người dùng.' }, { status: 401 });
  }

  const url = new URL(req.url);
  const requestedId = url.searchParams.get('id');

  try {
    await connectDB();

    if (!isAdminSession(session)) {
      if (requestedId && requestedId !== session.userId) {
        return NextResponse.json({ message: 'Không có quyền truy cập.' }, { status: 403 });
      }
      const me = await User.findById(session.userId).select('-password').lean();
      return NextResponse.json(me ? [sanitizeUser(me as Record<string, unknown>)] : []);
    }

    let data = await User.find({}).select('-password').lean();
    if (!data || data.length === 0) {
      if (db.users && db.users.length > 0) {
        try {
          const hashedSeedUsers = db.users.map((u: Record<string, unknown>) => ({
            ...u,
            password:
              typeof u.password === 'string' && !isHashedPassword(u.password)
                ? hashPassword(u.password)
                : u.password,
          }));
          await User.insertMany(hashedSeedUsers);
          data = await User.find({}).select('-password').lean();
        } catch {
          return NextResponse.json(db.users.map((u) => sanitizeUser(u as Record<string, unknown>)));
        }
      }
    }
    const safeList = (data && data.length > 0 ? data : db.users || []).map((u) =>
      sanitizeUser(u as Record<string, unknown>)
    );
    return NextResponse.json(safeList);
  } catch (error) {
    console.error('Lỗi kết nối User DB, dùng db.json dự phòng:', error);
    if (!isAdminSession(session)) {
      return NextResponse.json([], { status: 500 });
    }
    return NextResponse.json((db.users || []).map((u) => sanitizeUser(u as Record<string, unknown>)));
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const session = await getVerifiedSession(req);
    const body = await req.json();

    const username = String(body?.username || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    if (!username || !email || !password) {
      return NextResponse.json({ error: 'Thiếu thông tin đăng ký bắt buộc' }, { status: 400 });
    }

    const escapedUser = username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing = await User.findOne({
      $or: [
        { username: { $regex: new RegExp(`^${escapedUser}$`, 'i') } },
        { email: { $regex: new RegExp(`^${escapedEmail}$`, 'i') } },
      ],
    }).lean();
    if (existing) {
      return NextResponse.json({ error: 'Tên đăng nhập hoặc Email đã được sử dụng.' }, { status: 409 });
    }

    const safeRole = isAdminSession(session) && body?.role ? String(body.role) : '0';
    const newData = await User.create({
      ...body,
      username,
      email,
      password: hashPassword(password),
      role: safeRole,
    });

    if (newData.email) {
      const subject = '🎉 Chào mừng bạn đến với CIOs - impossible is nothing!';
      const html = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #f8fafc;">
          <div style="text-align: center; padding-bottom: 20px; border-bottom: 2px solid #e2e8f0;">
            <h1 style="color: #1e293b; margin: 0;">🎥 CIOs - impossible is nothing</h1>
          </div>
          <h2 style="color: #3b82f6; text-align: center; margin-top: 30px;">Xin chào ${newData.username}!</h2>
          <p style="color: #334155; font-size: 15px; line-height: 1.6;">Cảm ơn bạn đã đăng ký tài khoản tại <strong>CIOs - impossible is nothing</strong>.</p>
        </div>
      `;
      await sendEmail(newData.email, subject, html).catch(() => {});
    }

    return NextResponse.json(sanitizeUser(newData.toObject()), { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Lỗi server khi đăng ký' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    if (!session) {
      return NextResponse.json({ message: 'Vui lòng đăng nhập lại.' }, { status: 401 });
    }

    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (!id) return NextResponse.json({ message: 'Thiếu ID khách hàng' }, { status: 400 });

    if (!isAdminSession(session) && session.userId !== id) {
      return NextResponse.json({ message: 'Bạn không có quyền sửa tài khoản này.' }, { status: 403 });
    }

    const rawBody = await req.json();
    const updatePatch: Record<string, unknown> = { ...rawBody };
    delete updatePatch.tokenVersion;

    if (!isAdminSession(session)) {
      delete updatePatch.role;
    }
    const updateOp: Record<string, unknown> = { $set: updatePatch };
    if (typeof updatePatch.password === 'string' && updatePatch.password.length > 0) {
      updatePatch.password = hashPassword(updatePatch.password);
      updateOp.$inc = { tokenVersion: 1 };
    } else {
      delete updatePatch.password;
    }

    await connectDB();
    const updatedUser = await User.findByIdAndUpdate(id, updateOp, { new: true }).select('-password').lean();
    if (!updatedUser || Array.isArray(updatedUser)) {
      return NextResponse.json({ message: 'Không tìm thấy khách hàng' }, { status: 404 });
    }

    return NextResponse.json(sanitizeUser(updatedUser as Record<string, unknown>), { status: 200 });
  } catch {
    return NextResponse.json({ message: 'Lỗi cập nhật khách hàng' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    if (!session) {
      return NextResponse.json({ message: 'Vui lòng đăng nhập lại.' }, { status: 401 });
    }

    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (!id) return NextResponse.json({ message: 'Thiếu ID khách hàng' }, { status: 400 });

    if (!isAdminSession(session) && session.userId !== id) {
      return NextResponse.json({ message: 'Bạn không có quyền xóa tài khoản này.' }, { status: 403 });
    }

    await connectDB();
    await User.findByIdAndDelete(id);

    return NextResponse.json({ message: 'Đã xóa khách hàng' }, { status: 200 });
  } catch {
    return NextResponse.json({ message: 'Lỗi xóa khách hàng' }, { status: 500 });
  }
}
