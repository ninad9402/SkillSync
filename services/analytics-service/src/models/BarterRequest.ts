import mongoose, { Document, Schema } from 'mongoose';

/**
 * Read-only reference to the BarterRequest model from the main monolith.
 */

export interface IBarterRequest extends Document {
  sender: mongoose.Types.ObjectId;
  receiver: mongoose.Types.ObjectId;
  skillOffered: string;
  skillRequested: string;
  status: 'pending' | 'accepted' | 'rejected' | 'completed';
  message?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BarterRequestSchema: Schema = new Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    skillOffered: { type: String, required: true },
    skillRequested: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'completed'],
      default: 'pending',
    },
    message: { type: String },
  },
  { timestamps: true }
);

const BarterRequest = mongoose.model<IBarterRequest>('BarterRequest', BarterRequestSchema);
export default BarterRequest;
