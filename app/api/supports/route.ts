export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '../../../lib/mongodb';
import { isAdminSession } from '../../../lib/auth';
import { getVerifiedSession } from '../../../lib/serverAuth';

const SupportSchema = new mongoose.Schema({
  customer: String,
  phone: String,
  issue: String,
  status: { type: String, default: 'Chưa trả lời' },
  admin_reply: String
}, { timestamps: true, strict: false });

const Support = mongoose.models.Support || mongoose.model('Support', SupportSchema);

export async function GET(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    if (!session) {
      return NextResponse.json({ message: 'Vui lòng đăng nhập để xem hỗ trợ' }, { status: 401 });
    }
    await connectDB();
    if (isAdminSession(session)) {
      const data = await Support.find({}).sort({ createdAt: 1 }).lean();
      return NextResponse.json(data);
    }
    const filters: Array<Record<string, unknown>> = [{ customer: session.username }];
    if (session.phone) filters.push({ phone: session.phone });
    const mySupports = await Support.find({ $or: filters }).sort({ createdAt: 1 }).lean();
    return NextResponse.json(mySupports);
  } catch {
    return NextResponse.json({ message: 'Lỗi lấy dữ liệu hỗ trợ' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const newData = await Support.create(body);
    return NextResponse.json(newData, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: "Lỗi tạo yêu cầu hỗ trợ" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    if (!isAdminSession(session)) {
      return NextResponse.json({ message: 'Chỉ Admin mới có quyền trả lời hỗ trợ' }, { status: 403 });
    }
    await connectDB();
    const { id, admin_reply } = await req.json();
    
    if (!id) return NextResponse.json({ message: "Thiếu ID tin nhắn" }, { status: 400 });

    // Dùng findByIdAndUpdate với _id chính xác
    const updated = await Support.findByIdAndUpdate(
      id, 
      { status: 'Đã trả lời', admin_reply: admin_reply }, 
      { new: true }
    );
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: "Lỗi cập nhật câu trả lời" }, { status: 500 });
  }
}