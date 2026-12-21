import { NextResponse } from 'next/server';
import connectDB from '../../../lib/mongodb';
import Product from '../../../models/Product';
import Category from '../../../models/Category';
import User from '../../../models/User';
import Order from '../../../models/Order';
import db from '../../../db.json';
import { hashPassword, isAdminSession, isHashedPassword } from '../../../lib/auth';
import { getVerifiedSession } from '../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    if (!isAdminSession(session)) {
      return NextResponse.json({ message: 'Chỉ Quản trị viên mới có quyền đồng bộ dữ liệu.' }, { status: 403 });
    }

    await connectDB();
    await Product.deleteMany({});
    await Category.deleteMany({});
    await User.deleteMany({});
    await Order.deleteMany({});

    if (db.products) await Product.insertMany(db.products);
    if (db.categories) await Category.insertMany(db.categories);
    if (db.users) {
      const safeUsers = db.users.map((u) => ({
        ...u,
        password: isHashedPassword(u.password) ? u.password : hashPassword(String(u.password || '')),
        tokenVersion: 0,
      }));
      await User.insertMany(safeUsers);
    }
    if (db.orders) await Order.insertMany(db.orders);

    return NextResponse.json({ message: 'Làm sạch và Đồng bộ thành công 100%!' });
  } catch (error) {
    console.error('Lỗi Seed Database:', error);
    return NextResponse.json({ message: 'Có lỗi xảy ra khi đồng bộ' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json(
    { message: 'Method Not Allowed. Dùng POST với quyền Quản trị viên.' },
    { status: 405 }
  );
}
