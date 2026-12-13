import { Schema, model, models } from 'mongoose';

const ChatConversationSchema = new Schema(
  {
    sessionKey: { type: String, required: true, unique: true, index: true },
    userId: { type: String, default: '' },
    customerName: { type: String, default: 'Khách hàng' },
    customerPhone: { type: String, default: '' },
    customerEmail: { type: String, default: '' },
    mode: { type: String, enum: ['ai', 'human'], default: 'ai' },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    lastMessage: { type: String, default: '' },
    lastSender: { type: String, enum: ['user', 'ai', 'admin', 'system'], default: 'user' },
    unreadAdmin: { type: Number, default: 0 },
    unreadUser: { type: Number, default: 0 },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default models.ChatConversation || model('ChatConversation', ChatConversationSchema);
