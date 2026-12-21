import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDB = async () => {
  if (!env.mongoUri) {
    console.warn('MONGODB_URI is not set. Running without a MongoDB connection.');
    return false;
  }

  try {
    const conn = await mongoose.connect(env.mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    if (env.nodeEnv === 'production') {
      process.exit(1);
    }
    return false;
  }
};
