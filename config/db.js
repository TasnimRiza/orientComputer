const mongoose = require('mongoose');
const { ServerApiVersion } = require('mongodb');

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');

  mongoose.set('strictQuery', true);

  const isSrv = uri.startsWith('mongodb+srv://');

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 20000,
    // Enable Stable API v1 for Atlas (as recommended by MongoDB)
    ...(isSrv && {
      serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
      },
    }),
  });

  console.log(`[db] connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

module.exports = connectDB;
