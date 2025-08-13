import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  name?: string;
  stripeCustomerId?: string;
  paypalSubscriptionId?: string;
  subscriptionProvider?: 'stripe' | 'paypal' | null;
  subscriptionStatus: 'none' | 'active' | 'canceled' | 'past_due';
  subscriptionCurrentPeriodEnd?: Date | null;
  freeTrialRemaining: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    name: { type: String },
    stripeCustomerId: { type: String },
    paypalSubscriptionId: { type: String },
    subscriptionProvider: { type: String, enum: ['stripe', 'paypal', null], default: null },
    subscriptionStatus: { type: String, enum: ['none', 'active', 'canceled', 'past_due'], default: 'none' },
    subscriptionCurrentPeriodEnd: { type: Date, default: null },
    freeTrialRemaining: { type: Number, default: 3 }
  },
  { timestamps: true }
);

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);