import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '../../../lib/mongodb';
import Order from '../../../models/Order';
import User from '../../../models/User';
import Product from '../../../models/Product';
import Voucher from '../../../models/Voucher';
import { sendEmail } from '../../../lib/sendEmail';
import { isAdminSession } from '../../../lib/auth';
import { getVerifiedSession } from '../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const summary = url.searchParams.get('summary');

    await connectDB();

    if (summary === 'recent') {
      const recent = await Order.find({
        status: { $nin: ['Đã hủy', 'cancelled'] },
      })
        .sort({ createdAt: -1 })
        .limit(3)
        .lean();

      const safeSummary = recent.map((ord) => {
        const custName = String(ord.customer_name || 'Khách hàng');
        const maskedName = custName.length > 3 ? `${custName.slice(0, 3)}***` : custName;
        const firstItem = Array.isArray(ord.items) && ord.items.length > 0 ? ord.items[0] : null;
        return {
          _id: ord._id,
          customer_name: maskedName,
          createdAt: ord.createdAt,
          items: firstItem
            ? [
                {
                  _id: firstItem._id,
                  id: firstItem.id,
                  name: firstItem.name,
                  image: firstItem.image || firstItem.img || firstItem.image_url,
                },
              ]
            : [],
        };
      });
      return NextResponse.json(safeSummary);
    }

    const session = await getVerifiedSession(req);
    if (!session) {
      return NextResponse.json({ message: 'Vui lòng đăng nhập để xem đơn hàng.' }, { status: 401 });
    }

    if (isAdminSession(session)) {
      const data = await Order.find({}).sort({ createdAt: -1 }).lean();
      return NextResponse.json(data);
    }

    const orFilters: Array<Record<string, unknown>> = [{ user_id: session.userId }];
    if (session.phone) {
      orFilters.push({ customer_phone: session.phone });
    }
    const myOrders = await Order.find({ $or: orFilters }).sort({ createdAt: -1 }).lean();
    return NextResponse.json(myOrders);
  } catch {
    return NextResponse.json({ message: 'Lỗi kết nối DB' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const session = await getVerifiedSession(req);
    const body = await req.json();

    if (session?.userId) {
      body.user_id = session.userId;
    } else if (body.user_id) {
      body.user_id = String(body.user_id);
    }

    const newData = await Order.create(body);

    // Server-side atomic stock update & voucher usage tracking
    if (Array.isArray(body.items)) {
      for (const item of body.items) {
        const qtyOrdered = Math.max(1, Number(item.cartQty || item.quantity || 1));
        const itemId = item._id || item.id;
        if (!itemId) continue;

        const filter = mongoose.Types.ObjectId.isValid(String(itemId))
          ? { _id: itemId }
          : { id: Number.isNaN(Number(itemId)) ? itemId : Number(itemId) };

        const prod = await Product.findOne(filter);
        if (prod) {
          const nextQty = Math.max(0, Number(prod.quantity || 0) - qtyOrdered);
          const nextSold = (Number(prod.sold) || 0) + qtyOrdered;
          await Product.updateOne({ _id: prod._id }, { $set: { quantity: nextQty, sold: nextSold } }).catch(() => {});
        }
      }
    }

    if (body.voucherCode) {
      const codeUpper = String(body.voucherCode).trim().toUpperCase();
      if (codeUpper) {
        await Voucher.findOneAndUpdate({ code: codeUpper }, { $inc: { usedCount: 1 } }).catch(() => {});
      }
    }

    try {
      let customerEmail = body.email;
      if (!customerEmail && body.user_id && body.user_id !== '2') {
        const userFilter = mongoose.Types.ObjectId.isValid(String(body.user_id))
          ? { _id: body.user_id }
          : { $or: [{ id: body.user_id }, { username: body.customer_name }] };
        const user = await User.findOne(userFilter).select('email').lean();
        if (user && !Array.isArray(user) && user.email) {
          customerEmail = String(user.email);
        }
      }

      if (customerEmail && Array.isArray(body.items)) {
        const itemsHtml = body.items
          .map(
            (item: any) => `
          <tr>
            <td style="padding: 12px 10px; border-bottom: 1px solid #e2e8f0; color: #334155; font-weight: 600;">${item.name}</td>
            <td style="padding: 12px 10px; border-bottom: 1px solid #e2e8f0; text-align: center; color: #64748b;">${item.cartQty}</td>
            <td style="padding: 12px 10px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #334155; font-weight: bold;">${(Number(item.price) * Number(item.cartQty)).toLocaleString('vi-VN')} đ</td>
          </tr>
        `
          )
          .join('');

        const orderShortCode = String(newData._id || newData.id).slice(-4).toUpperCase();
        const subject = `🎉 Xác nhận Đơn hàng #${orderShortCode} | CIOs - impossible is nothing`;
        const html = `
          <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 650px; margin: 0 auto; padding: 25px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #f8fafc;">
            <div style="text-align: center; padding-bottom: 20px; border-bottom: 2px dashed #cbd5e1;">
              <h1 style="color: #1e293b; margin: 0; font-size: 24px;">🎥 CIOs - impossible is nothing</h1>
              <p style="color: #64748b; margin: 5px 0 0 0; font-size: 14px;">Giải pháp an ninh hàng đầu</p>
            </div>
            <h2 style="color: #10b981; text-align: center; margin-top: 25px; font-size: 22px;">ĐẶT HÀNG THÀNH CÔNG!</h2>
            <p style="color: #334155; font-size: 15px;">Xin chào <strong>${body.customer_name}</strong>,</p>
            <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 25px 0; border: 1px solid #e2e8f0;">
              <p style="margin: 8px 0; font-size: 14px; color: #475569;">📍 <strong>Địa chỉ:</strong> ${body.shipping_address}</p>
              <p style="margin: 8px 0; font-size: 14px; color: #475569;">📞 <strong>Điện thoại:</strong> ${body.customer_phone}</p>
              <p style="margin: 8px 0; font-size: 14px; color: #475569;">🧾 <strong>Mã đơn hàng:</strong> #${orderShortCode}</p>
            </div>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; background-color: white; border: 1px solid #e2e8f0;">
              <tbody>${itemsHtml}</tbody>
              <tfoot>
                <tr>
                  <td colspan="2" style="padding: 15px 10px; text-align: right; font-weight: 900; font-size: 15px; color: #1e293b;">TỔNG THANH TOÁN:</td>
                  <td style="padding: 15px 10px; text-align: right; font-weight: 900; font-size: 18px; color: #e11d48;">${Number(body.total_money).toLocaleString('vi-VN')} đ</td>
                </tr>
              </tfoot>
            </table>
          </div>
        `;
        await sendEmail(customerEmail, subject, html).catch(() => {});
      }
    } catch (mailError) {
      console.error('Lỗi hệ thống chuẩn bị mail:', mailError);
    }

    return NextResponse.json(newData, { status: 201 });
  } catch (error: any) {
    console.error('❌ LỖI LƯU ĐƠN HÀNG MONGODB:', error?.message);
    return NextResponse.json({ message: error?.message || 'Lỗi tạo đơn hàng' }, { status: 500 });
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
    const body = await req.json();

    if (!id) {
      return NextResponse.json({ message: 'Thiếu ID đơn hàng' }, { status: 400 });
    }

    await connectDB();
    const existing = await Order.findById(id).lean();
    if (!existing || Array.isArray(existing)) {
      return NextResponse.json({ message: 'Không tìm thấy đơn hàng' }, { status: 404 });
    }

    if (!isAdminSession(session)) {
      const ownsOrder =
        String(existing.user_id || '') === session.userId ||
        (Boolean(session.phone) && existing.customer_phone === session.phone);
      if (!ownsOrder || body.status !== 'Đã hủy') {
        return NextResponse.json({ message: 'Không có quyền cập nhật đơn hàng này.' }, { status: 403 });
      }
    }

    const updatedOrder = await Order.findByIdAndUpdate(id, { status: body.status }, { new: true });
    return NextResponse.json(updatedOrder, { status: 200 });
  } catch (error: any) {
    console.error('❌ LỖI CẬP NHẬT TRẠNG THÁI MONGODB:', error?.message);
    return NextResponse.json({ message: error?.message || 'Lỗi cập nhật' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getVerifiedSession(req);
    if (!isAdminSession(session)) {
      return NextResponse.json({ message: 'Chỉ Admin mới có quyền xóa đơn hàng.' }, { status: 403 });
    }

    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ message: 'Thiếu ID đơn hàng' }, { status: 400 });
    }

    await connectDB();
    await Order.findByIdAndDelete(id);
    return NextResponse.json({ message: 'Đã xóa đơn hàng thành công' }, { status: 200 });
  } catch (error: any) {
    console.error('❌ LỖI XÓA ĐƠN HÀNG MONGODB:', error?.message);
    return NextResponse.json({ message: 'Không thể xóa đơn hàng', error: error?.message }, { status: 500 });
  }
}
