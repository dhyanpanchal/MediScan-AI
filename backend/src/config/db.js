const mongoose = require('mongoose');
const dns = require('dns');

const isServerless = Boolean(process.env.VERCEL || process.env.NOW_BUILDER);

// Only override DNS servers upfront in non-serverless local environments where ISP DNS may block SRV records
if (!isServerless) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4', '1.0.0.1']);
  } catch (e) {
    // Ignore if custom DNS not supported in environment
  }
}

mongoose.set('bufferCommands', true);
mongoose.set('bufferTimeoutMS', 15000);

let connectingPromise = null;

function syncAdminAccounts() {
  try {
    const { ADMIN_EMAILS } = require('../utils/adminList');
    const User = require('../models/User');
    const regexEmails = ADMIN_EMAILS.map(e => new RegExp(`^${e.trim()}$`, 'i'));
    User.updateMany(
      { email: { $in: regexEmails }, isAdmin: { $ne: true } },
      { $set: { isAdmin: true } }
    ).then(r => {
      if (r && r.modifiedCount > 0) {
        console.log(`[Admin Authority] Granted admin privileges to ${r.modifiedCount} project admin account(s).`);
      }
    }).catch(err => {
      console.warn('[Admin Authority] Notice during admin sync:', err.message);
    });
  } catch (_) {}
}

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectingPromise) {
    return connectingPromise;
  }

  const envUri = process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : '';
  if (isServerless && !envUri) {
    const err = Object.assign(
      new Error('MONGODB_URI environment variable is not configured in Vercel.'),
      { code: 'MISSING_MONGODB_URI', status: 503 }
    );
    console.error('MongoDB configuration error:', err.message);
    throw err;
  }

  const connString = envUri || 'mongodb://127.0.0.1:27017/mediscan';
  const connectOpts = {
    serverSelectionTimeoutMS: isServerless ? 5000 : 10000,
    connectTimeoutMS: isServerless ? 5000 : 10000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10
  };

  console.log('Connecting to MongoDB...');

  connectingPromise = mongoose.connect(connString, connectOpts)
    .catch(async (firstErr) => {
      const msg = firstErr?.message || '';
      const isSrvError = /querySrv|ENOTFOUND|ETIMEOUT|ECONNREFUSED/i.test(msg);
      if (isSrvError && connString.startsWith('mongodb+srv://')) {
        try {
          dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4', '1.0.0.1']);
          return await mongoose.connect(connString, connectOpts);
        } catch (retryErr) {
          throw retryErr;
        }
      }
      throw firstErr;
    })
    .then(conn => {
      console.log('MongoDB Connected successfully to database:', mongoose.connection.db ? mongoose.connection.db.databaseName : 'connected');
      syncAdminAccounts();
      connectingPromise = null;
      return conn;
    })
    .catch(error => {
      connectingPromise = null;
      console.error('Unable to connect to the MongoDB database:', error.message || error);
      if (!isServerless) {
        // Auto-retry connection after 3 seconds in long-running server mode
        const retryTimer = setTimeout(() => {
          connectDB().catch(() => {});
        }, 3000);
        if (typeof retryTimer.unref === 'function') retryTimer.unref();
      }
      throw error;
    });

  return connectingPromise;
};

// Reconnect automatically if connection drops in non-serverless mode
mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB connection lost.');
  if (!isServerless) {
    const reconnectTimer = setTimeout(() => {
      connectDB().catch(() => {});
    }, 3000);
    if (typeof reconnectTimer.unref === 'function') reconnectTimer.unref();
  }
});

module.exports = { connectDB };
