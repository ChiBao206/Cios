import { Schema, model, models } from 'mongoose';

const ChatProductSubSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, default: 0 },
    old_price: { type: Number, default: 0 },
    image: { type: String, default: '' },
    sold: { type: Number, default: 0 },
    quantity: { type: Number, default: 0 },
  },
  { _id: false }
);

const ChatMessageSchema = new Schema(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'ChatConversation',
      required: true,
      index: true,
    },
    sender: {
      type: String,
      enum: ['user', 'ai', 'admin', 'system'],
      required: true,
    },
    senderName: { type: String, default: '' },
    text: { type: String, required: true },
    products: { type: [ChatProductSubSchema], default: [] },
  },
  { timestamps: true }
);

export default models.ChatMessage || model('ChatMessage', ChatMessageSchema);
