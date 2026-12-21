import crypto from 'crypto';
import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongodb';
import User from '../../../../models/User';
import { sendEmail } from '../../../../lib/sendEmail';
import {
  createOtpChallenge,
  hashPassword,
  verifyOtpChallenge,
} from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = String(body?.action || 'send');
    const email = String(body?.email || '').trim().toLowerCase();

    if (!email) {
      return NextResponse.json({ message: 'Vui lòng nhập email.' }, { status: 400 });
    }

    await connectDB();

    if (action === 'send') {
      const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const user = await User.findOne({
        email: { $regex: new RegExp(`^${escapedEmail}$`, 'i') },
      }).lean();

      if (!user || Array.isArray(user)) {
        return NextResponse.json(
          { message: 'Email này chưa được đăng ký trong hệ thống.' },
          { status: 404 }
        );
      }

      const otpCode = crypto.randomInt(100000, 999999).toString();
      const subject = 'Mã xác nhận khôi phục mật khẩu - CIOs Camera';
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #1e293b; text-align: center;">CIOs - Khôi Phục Mật Khẩu</h2>
          <p style="color: #475569; font-size: 15px;">Mã xác nhận (OTP) của bạn là:</p>
          <div style="background: #f1f5f9; padding: 18px; text-align: center; border-radius: 8px; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #e11d48;">${otpCode}</span>
          </div>
          <p style="color: #ef4444; font-size: 13px; text-align: center;">Mã có hiệu lực trong 5 phút. Vui lòng không chia sẻ với bất kỳ ai.</p>
        </div>
      `;

      const sent = await sendEmail(email, subject, html);
      if (!sent) {
        return NextResponse.json({ message: 'Không thể gửi email OTP lúc này.' }, { status: 500 });
      }

      const challengeToken = createOtpChallenge(String(user._id), email, otpCode);
      return NextResponse.json({ challengeToken }, { status: 200 });
    }

    if (action === 'verify') {
      const otp = String(body?.otp || '').trim();
      const challengeToken = String(body?.challengeToken || '');
      const verified = verifyOtpChallenge(challengeToken, email, otp);
      if (!verified) {
        return NextResponse.json({ message: 'Mã OTP không chính xác hoặc đã hết hạn.' }, { status: 400 });
      }
      return NextResponse.json({ valid: true }, { status: 200 });
    }

    if (action === 'reset') {
      const otp = String(body?.otp || '').trim();
      const challengeToken = String(body?.challengeToken || '');
      const newPassword = String(body?.newPassword || '');

      if (newPassword.length < 6) {
        return NextResponse.json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' }, { status: 400 });
      }

      const verified = verifyOtpChallenge(challengeToken, email, otp);
      if (!verified) {
        return NextResponse.json({ message: 'Phiên OTP không hợp lệ hoặc đã hết hạn.' }, { status: 400 });
      }

      await User.findByIdAndUpdate(verified.userId, {
        $set: { password: hashPassword(newPassword) },
        $inc: { tokenVersion: 1 },
      });
      return NextResponse.json({ ok: true, message: 'Đặt lại mật khẩu thành công.' }, { status: 200 });
    }

    return NextResponse.json({ message: 'Hành động không hợp lệ.' }, { status: 400 });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ message: 'Lỗi máy chủ.' }, { status: 500 });
  }
}
