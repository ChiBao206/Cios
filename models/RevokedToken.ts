import mongoose from 'mongoose';

const RevokedTokenSchema = new mongoose.Schema(
  {
    jti: { type: String, required: true, unique: true, index: true },
    userId: { type: String, default: '' },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

const RevokedToken =
  mongoose.models.RevokedToken || mongoose.model('RevokedToken', RevokedTokenSchema);

export default RevokedToken;
