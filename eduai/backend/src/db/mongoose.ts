import mongoose from 'mongoose';
import { ENV } from '../config/env';

export async function connectToDatabase(): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);
  return mongoose.connect(ENV.MONGODB_URI);
}