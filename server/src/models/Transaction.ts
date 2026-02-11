import mongoose, { Document, Schema } from 'mongoose';

export interface ITransaction extends Document {
    userId: mongoose.Types.ObjectId;
    amount: number;
    type: 'earn' | 'spend';
    description: string;
    lectureId?: mongoose.Types.ObjectId; // Optional, if related to a lecture (upload/unlock)
    createdAt: Date;
}

const TransactionSchema: Schema = new Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        amount: { type: Number, required: true },
        type: {
            type: String,
            enum: ['earn', 'spend'],
            required: true
        },
        description: { type: String, required: true },
        lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture' }
    },
    { timestamps: true }
);

const Transaction = mongoose.model<ITransaction>('Transaction', TransactionSchema);
export default Transaction;
