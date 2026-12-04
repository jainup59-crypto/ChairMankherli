/**
 * MongoDB connection (Mongoose).
 * Serverless (Vercel) par har request naya connection na banaye, isliye connection global me cache hota hai.
 */
const mongoose = require('mongoose');

mongoose.set('strictQuery', true);

const cached = global.__jsMongo || (global.__jsMongo = { conn: null, promise: null });

async function connectDB() {
  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;
  if (!cached.promise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error('MONGODB_URI .env me set karein');
    cached.promise = mongoose
      .connect(uri, {
        dbName: process.env.DB_NAME || 'jan_samasya',
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
      })
      .catch((e) => {
        cached.promise = null;
        throw e;
      });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = { connectDB, mongoose };
