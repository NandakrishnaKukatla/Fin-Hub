import mongoose from 'mongoose';

/**
 * Validate environment variables and connect to MongoDB.
 * Throws an error if required configuration is missing or connection fails.
 */
const connectDB = async () => {
  const requiredEnv = ['MONGO_URI', 'JWT_SECRET'];
  const missingEnv = requiredEnv.filter((key) => !process.env[key]);

  if (missingEnv.length > 0) {
    throw new Error(
      `CRITICAL CONFIGURATION ERROR: Missing required environment variables: ${missingEnv.join(', ')}`
    );
  }

  if (process.env.JWT_SECRET.length < 32) {
    console.warn(
      'SECURITY WARNING: JWT_SECRET is shorter than 32 characters. Use a strong random secret in production.'
    );
  }

  if (!process.env.GOOGLE_CLIENT_ID) {
    console.warn(
      'SECURITY WARNING: GOOGLE_CLIENT_ID is not set. Google OAuth audience verification is disabled until configured.'
    );
  }

  mongoose.connection.on('error', (err) => {
    console.error(`MongoDB runtime error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  const conn = await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`Connected to MongoDB: ${conn.connection.host}`);
  return conn;
};

export default connectDB;
