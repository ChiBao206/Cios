import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '../../../lib/mongodb';
import ChatConversation from '../../../models/ChatConversation';
import ChatMessage from '../../../models/ChatMessage';
import Product from '../../../models/Product';
import Setting from '../../../models/Setting';
import Voucher from '../../../models/Voucher';
import Order from '../../../models/Order';
import db from '../../../db.json';
import { isAdminSession, type SessionPayload } from '../../../lib/auth';
import { getVerifiedSession } from '../../../lib/serverAuth';
import {
  detectHumanHandoffIntent,
  generateGeminiShopReply,
  type ChatCatalogProduct,
  type ChatHistoryTurn,
  type ChatOrderSummary,
  type ChatShopSettings,
  type ChatVoucher,
} from '../../../lib/chatAi';

export const dynamic = 'force-dynamic';

function sanitizeSessionKey(raw: string | null | undefined): string {
  const cleaned = (raw || '').trim().replace(/[^a-zA-Z0-9:_-]/g, '').slice(0, 80);
  return cleaned;
}

function resolveCustomerSessionKey(
  requestedKey: string | null | undefined,
  session: SessionPayload | null
): { sessionKey: string; error?: string; status?: number } {
  if (session?.userId) {
    return { sessionKey: `user:${session.userId}` };
  }
  const clean = sanitizeSessionKey(requestedKey);
  if (!clean) {
    return { sessionKey: '', error: 'Thiếu mã phiên chat (sessionKey).', status: 400 };
  }
  if (clean.startsWith('user:')) {
    return { sessionKey: '', error: 'Cần đăng nhập để truy cập hội thoại tài khoản này.', status: 401 };
  }
  return { sessionKey: clean.startsWith('guest:') ? clean : `guest:${clean}` };
}

async function loadShopContext(session: SessionPayload | null) {
  const [dbProducts, settingDoc, voucherDocs, orderDocs] = await Promise.all([
    Product.find({}).sort({ sold: -1 }).limit(60).lean().catch(() => []),
    Setting.findOne({}).lean().catch(() => null),
    Voucher.find({ isActive: { $ne: false } }).limit(10).lean().catch(() => []),
    session?.userId
      ? Order.find({
          $or: [
            { user_id: session.userId },
            ...(session.phone ? [{ customer_phone: session.phone }] : []),
          ],
        })
          .sort({ createdAt: -1 })
          .limit(3)
          .lean()
          .catch(() => [])
      : Promise.resolve([]),
  ]);

  const products: ChatCatalogProduct[] =
    Array.isArray(dbProducts) && dbProducts.length > 0
      ? (dbProducts as ChatCatalogProduct[])
      : ((db.products || []) as ChatCatalogProduct[]);

  const settings = (settingDoc || {}) as ChatShopSettings;
  const vouchers = (Array.isArray(voucherDocs) ? voucherDocs : []) as ChatVoucher[];
  const userOrders: ChatOrderSummary[] = (Array.isArray(orderDocs) ? orderDocs : []).map((o) => {
    const rec = o as { _id?: unknown; id?: string; status?: string; total_money?: number; createdAt?: Date | string };
    return {
      id: String(rec._id || rec.id || ''),
      status: rec.status,
      total_money: Number(rec.total_money || 0),
      createdAt: rec.createdAt ? String(rec.createdAt) : undefined,
    };
  });

  return { products, settings, vouchers, userOrders };
}

export async function GET(request: Request) {
  try {
    await connectDB();
    const url = new URL(request.url);
    const scope = url.searchParams.get('scope');
    const conversationId = url.searchParams.get('conversationId');
    const session = await getVerifiedSession(request);

    if (scope === 'admin') {
      if (!isAdminSession(session)) {
        return NextResponse.json({ message: 'Chỉ dành cho Quản trị viên.' }, { status: 403 });
      }

      if (conversationId && mongoose.Types.ObjectId.isValid(conversationId)) {
        const conversation = await ChatConversation.findByIdAndUpdate(
          conversationId,
          { $set: { unreadAdmin: 0 } },
          { new: true }
        ).lean();
        if (!conversation) {
          return NextResponse.json({ message: 'Không tìm thấy cuộc trò chuyện.' }, { status: 404 });
        }
        const messages = await ChatMessage.find({ conversationId })
          .sort({ createdAt: 1 })
          .limit(120)
          .lean();
        return NextResponse.json({ conversation, messages });
      }

      const conversations = await ChatConversation.find({})
        .sort({ lastMessageAt: -1 })
        .limit(80)
        .lean();
      const totalUnread = conversations.reduce(
        (sum, c) => sum + Number((c as { unreadAdmin?: number }).unreadAdmin || 0),
        0
      );
      return NextResponse.json({ conversations, totalUnread });
    }

    const resolved = resolveCustomerSessionKey(url.searchParams.get('sessionKey'), session);
    if (resolved.error) {
      return NextResponse.json({ message: resolved.error }, { status: resolved.status || 400 });
    }

    const markRead = url.searchParams.get('markRead') !== '0';
    let conversation = await ChatConversation.findOne({ sessionKey: resolved.sessionKey }).lean();
    if (!conversation) {
      return NextResponse.json({
        conversation: {
          sessionKey: resolved.sessionKey,
          mode: 'ai',
          unreadUser: 0,
        },
        messages: [],
      });
    }

    const convId = (conversation as { _id: mongoose.Types.ObjectId })._id;
    if (markRead && Number((conversation as { unreadUser?: number }).unreadUser || 0) > 0) {
      conversation = await ChatConversation.findByIdAndUpdate(
        convId,
        { $set: { unreadUser: 0 } },
        { new: true }
      ).lean();
    }

    const messages = await ChatMessage.find({ conversationId: convId })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();

    return NextResponse.json({ conversation, messages });
  } catch (error) {
    console.error('GET /api/chat error:', error);
    return NextResponse.json({ message: 'Lỗi tải cuộc trò chuyện.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();
    const session = await getVerifiedSession(request);
    const body = (await request.json().catch(() => ({}))) as {
      action?: 'send' | 'admin_reply';
      sessionKey?: string;
      conversationId?: string;
      text?: string;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
    };

    const text = (body.text || '').trim();
    if (!text) {
      return NextResponse.json({ message: 'Vui lòng nhập nội dung tin nhắn.' }, { status: 400 });
    }
    if (text.length > 1500) {
      return NextResponse.json({ message: 'Tin nhắn tối đa 1500 ký tự.' }, { status: 400 });
    }

    // 1. Admin replies directly to a customer conversation
    if (body.action === 'admin_reply') {
      if (!isAdminSession(session)) {
        return NextResponse.json({ message: 'Chỉ dành cho Quản trị viên.' }, { status: 403 });
      }
      if (!body.conversationId || !mongoose.Types.ObjectId.isValid(body.conversationId)) {
        return NextResponse.json({ message: 'Thiếu mã hội thoại.' }, { status: 400 });
      }

      const conv = await ChatConversation.findById(body.conversationId);
      if (!conv) {
        return NextResponse.json({ message: 'Không tìm thấy hội thoại.' }, { status: 404 });
      }

      await ChatMessage.create({
        conversationId: conv._id,
        sender: 'admin',
        senderName: 'Shop CIOs Camera',
        text,
      });

      conv.mode = 'human';
      conv.lastMessage = text;
      conv.lastSender = 'admin';
      conv.lastMessageAt = new Date();
      conv.unreadAdmin = 0;
      conv.unreadUser = Number(conv.unreadUser || 0) + 1;
      await conv.save();

      const messages = await ChatMessage.find({ conversationId: conv._id })
        .sort({ createdAt: 1 })
        .limit(120)
        .lean();
      return NextResponse.json({ conversation: conv.toObject(), messages });
    }

    // 2. Customer sends a message (handled by AI or routed to human Seller)
    const resolved = resolveCustomerSessionKey(body.sessionKey, session);
    if (resolved.error) {
      return NextResponse.json({ message: resolved.error }, { status: resolved.status || 400 });
    }

    const displayName =
      session?.username || body.customerName?.trim() || 'Khách hàng';
    const displayPhone = session?.phone || body.customerPhone?.trim() || '';
    const displayEmail = session?.email || body.customerEmail?.trim() || '';

    let conv = await ChatConversation.findOne({ sessionKey: resolved.sessionKey });
    if (!conv) {
      conv = await ChatConversation.create({
        sessionKey: resolved.sessionKey,
        userId: session?.userId || '',
        customerName: displayName,
        customerPhone: displayPhone,
        customerEmail: displayEmail,
        mode: 'ai',
      });
    } else {
      if (displayName && displayName !== 'Khách hàng') conv.customerName = displayName;
      if (displayPhone) conv.customerPhone = displayPhone;
      if (displayEmail) conv.customerEmail = displayEmail;
      if (session?.userId) conv.userId = session.userId;
    }

    const historyDocs = await ChatMessage.find({ conversationId: conv._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    const history: ChatHistoryTurn[] = historyDocs
      .reverse()
      .map((m) => ({
        sender: (m as { sender: ChatHistoryTurn['sender'] }).sender,
        text: String((m as { text?: string }).text || ''),
      }));

    await ChatMessage.create({
      conversationId: conv._id,
      sender: 'user',
      senderName: conv.customerName || 'Khách hàng',
      text,
    });

    const now = new Date();
    let aiProvider: 'gemini' | 'fallback' | 'human' = 'human';

    if (conv.mode === 'ai' && detectHumanHandoffIntent(text)) {
      conv.mode = 'human';
      conv.unreadAdmin = Number(conv.unreadAdmin || 0) + 1;
      conv.lastMessage = text;
      conv.lastSender = 'user';
      conv.lastMessageAt = now;
      await conv.save();

      await ChatMessage.create({
        conversationId: conv._id,
        sender: 'system',
        senderName: 'Hệ thống',
        text: 'Đã chuyển cuộc trò chuyện tới Người bán CIOs Camera. Shop sẽ phản hồi bạn trong giây lát! (Hotline: 0971.024.173)',
      });
    } else if (conv.mode === 'ai') {
      const ctx = await loadShopContext(session);
      const aiResult = await generateGeminiShopReply({
        message: text,
        history,
        products: ctx.products,
        settings: ctx.settings,
        vouchers: ctx.vouchers,
        userOrders: ctx.userOrders,
      });
      aiProvider = aiResult.provider;

      await ChatMessage.create({
        conversationId: conv._id,
        sender: 'ai',
        senderName: 'Trợ lý AI CIOs',
        text: aiResult.reply,
        products: aiResult.products,
      });

      conv.lastMessage = aiResult.reply;
      conv.lastSender = 'ai';
      conv.lastMessageAt = new Date();
      conv.unreadUser = 0;
      await conv.save();
    } else {
      conv.unreadAdmin = Number(conv.unreadAdmin || 0) + 1;
      conv.lastMessage = text;
      conv.lastSender = 'user';
      conv.lastMessageAt = now;
      await conv.save();
    }

    const messages = await ChatMessage.find({ conversationId: conv._id })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      conversation: conv.toObject(),
      messages,
      aiProvider,
    });
  } catch (error) {
    console.error('POST /api/chat error:', error);
    return NextResponse.json({ message: 'Không thể gửi tin nhắn lúc này.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await connectDB();
    const session = await getVerifiedSession(request);
    const body = (await request.json().catch(() => ({}))) as {
      conversationId?: string;
      sessionKey?: string;
      mode?: 'ai' | 'human';
      customerName?: string;
      customerPhone?: string;
    };

    const nextMode = body.mode === 'human' ? 'human' : 'ai';

    let conv = null;
    if (body.conversationId && mongoose.Types.ObjectId.isValid(body.conversationId)) {
      if (!isAdminSession(session)) {
        return NextResponse.json({ message: 'Chỉ Quản trị viên mới đổi chế độ theo mã hội thoại.' }, { status: 403 });
      }
      conv = await ChatConversation.findById(body.conversationId);
    } else {
      const resolved = resolveCustomerSessionKey(body.sessionKey, session);
      if (resolved.error) {
        return NextResponse.json({ message: resolved.error }, { status: resolved.status || 400 });
      }
      conv = await ChatConversation.findOne({ sessionKey: resolved.sessionKey });
      if (!conv) {
        conv = await ChatConversation.create({
          sessionKey: resolved.sessionKey,
          userId: session?.userId || '',
          customerName: session?.username || body.customerName?.trim() || 'Khách hàng',
          customerPhone: session?.phone || body.customerPhone?.trim() || '',
          mode: nextMode,
        });
      }
    }

    if (!conv) {
      return NextResponse.json({ message: 'Không tìm thấy hội thoại.' }, { status: 404 });
    }

    if (conv.mode !== nextMode) {
      conv.mode = nextMode;
      if (nextMode === 'human') {
        conv.unreadAdmin = Number(conv.unreadAdmin || 0) + 1;
      }
      conv.lastMessageAt = new Date();
      await conv.save();

      await ChatMessage.create({
        conversationId: conv._id,
        sender: 'system',
        senderName: 'Hệ thống',
        text:
          nextMode === 'human'
            ? 'Đã chuyển sang chế độ Chat trực tiếp với Người bán CIOs Camera. Shop sẽ trả lời bạn ngay!'
            : 'Đã bật lại Trợ lý AI CIOs tự động hỗ trợ 24/7.',
      });
    }

    const messages = await ChatMessage.find({ conversationId: conv._id })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();

    return NextResponse.json({ conversation: conv.toObject(), messages });
  } catch (error) {
    console.error('PATCH /api/chat error:', error);
    return NextResponse.json({ message: 'Không thể chuyển chế độ chat.' }, { status: 500 });
  }
}
