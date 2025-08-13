import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ISuggestion {
  type: 'youtube' | 'article';
  title: string;
  url: string;
}

export interface IAiMessage extends Document {
  userId: mongoose.Types.ObjectId;
  question: string;
  answer: string;
  suggestions: ISuggestion[];
  createdAt: Date;
  updatedAt: Date;
}

const SuggestionSchema = new Schema<ISuggestion>({
  type: { type: String, enum: ['youtube', 'article'], required: true },
  title: { type: String, required: true },
  url: { type: String, required: true }
});

const AiMessageSchema = new Schema<IAiMessage>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true, required: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
    suggestions: { type: [SuggestionSchema], default: [] }
  },
  { timestamps: true }
);

export const AiMessage: Model<IAiMessage> = mongoose.models.AiMessage || mongoose.model<IAiMessage>('AiMessage', AiMessageSchema);