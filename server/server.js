const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const dns = require('dns');
// Ensure verified public DNS servers are set early for c-ares SRV resolution on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4', '1.0.0.1']);
} catch {
  // Graceful fallback
}

if (process.env.NODE_ENV === 'production') {
  const required = ['MONGO_URI', 'JWT_SECRET'];
  const insecureDefaults = { JWT_SECRET: 'replace_with_a_long_random_secret_in_production' };
  for (const key of required) {
    if (!process.env[key]) {
      console.error(`[CivicAI] FATAL: ${key} env var is not set`);
      process.exit(1);
    }
    if (insecureDefaults[key] && process.env[key] === insecureDefaults[key]) {
      console.error(`[CivicAI] FATAL: ${key} is still set to its insecure default`);
      process.exit(1);
    }
  }
}

const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');

const app = require('./app');
const connectDB = require('./config/db');
const initSocket = require('./socket/index');
const notificationService = require('./services/notificationService');

const server = http.createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const io = new Server(server, {
  cors: { origin: CLIENT_URL, credentials: true },
});
initSocket(io);
notificationService.attachSocket(io);

const PORT = parseInt(process.env.PORT, 10) || 5000;

// Handle port conflicts gracefully
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n[server] FATAL: Port ${PORT} is already in use by another process.`);
    console.error(`[server] Terminate the conflicting process or set PORT=<new_port> in server/.env.\n`);
  } else {
    console.error(`[server] Fatal server error:`, err.message);
  }
  process.exit(1);
});

let isStarted = false;

async function start() {
  if (isStarted) return;
  isStarted = true;

  console.log(`[server] Starting CivicAI backend on port ${PORT}...`);
  console.log(`[dns] Active DNS resolver servers: [${dns.getServers().join(', ')}]`);

  let dbConnected = false;
  try {
    // 1. Attempt database connection before starting listener
    await connectDB();
    dbConnected = true;
  } catch (err) {
    console.error('[server] Initial database connection attempt failed.');
    if (process.env.NODE_ENV === 'production') {
      console.error('[server] Exiting process in production mode.');
      process.exit(1);
    } else {
      console.warn('[server] Continuing in development mode to prevent nodemon restart loop.');
      console.warn('[server] Note: Endpoints requiring database access will return 500 until DB connectivity is established.');
    }
  }

  // 2. Start HTTP server
  server.listen(PORT, () => {
    console.log(`[server] CivicAI API listening on port ${PORT}`);
    console.log(`[server] Database status: ${dbConnected ? 'CONNECTED' : 'DISCONNECTED (Degraded dev mode)'}`);
    console.log(`[server] Health check available at: http://localhost:${PORT}/api/health`);
    console.log(`[server] Allowing client origin: ${CLIENT_URL}`);
    console.log(`[server] Ready to accept requests.\n`);
  });

  // 3. Graceful shutdown handler
  const shutdown = (signal) => {
    console.log(`\n[CivicAI] Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      mongoose.connection.close(false).then(() => {
        console.log('[CivicAI] MongoDB connection closed.');
        process.exit(0);
      }).catch(() => {
        process.exit(0);
      });
    });
    setTimeout(() => {
      console.error('[CivicAI] Forced shutdown after timeout.');
      process.exit(1);
    }, 5000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start();

module.exports = { app, server, io };
