const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const dns = require('dns');
const https = require('https');
const mongoose = require('mongoose');

// Verified public DNS servers (Google and Cloudflare) for reliable c-ares SRV resolution on Windows
const VERIFIED_DNS_SERVERS = ['8.8.8.8', '1.1.1.1', '8.8.4.4', '1.0.0.1'];

/**
 * Proactively configures Node.js c-ares DNS resolver with verified nameservers.
 * On Windows, default Node.js DNS resolution often uses loopback (127.0.0.1) or local router stubs
 * which reject or fail SRV lookups (ECONNREFUSED).
 */
function configureDNS() {
  try {
    dns.setServers(VERIFIED_DNS_SERVERS);
    return true;
  } catch (err) {
    console.warn(`[dns] Warning: Failed to set custom DNS servers (${err.message}).`);
    return false;
  }
}

// Proactively apply DNS configuration at module load time before any Mongoose connection begins
configureDNS();

// Known Atlas shard hosts and replica set configuration for civicai-cluster
const ATLAS_SHARDS = [
  'ac-3iuqpjy-shard-00-00.egxffre.mongodb.net:27017',
  'ac-3iuqpjy-shard-00-01.egxffre.mongodb.net:27017',
  'ac-3iuqpjy-shard-00-02.egxffre.mongodb.net:27017',
];
const ATLAS_REPLICA_SET = 'atlas-gtupo0-shard-0';

/**
 * Sanitizes a MongoDB connection URI so passwords are never exposed in logs.
 */
function sanitizeUri(uri) {
  if (!uri || typeof uri !== 'string') return '';
  return uri.replace(/(mongodb(?:\+srv)?:\/\/[^:]+:)[^@]+(@)/, '$1***$2');
}

/**
 * Retrieves the current public IPv4 with a short timeout.
 * Used for diagnostic error messages when Atlas rejects connections.
 */
function getPublicIP(timeoutMs = 3000) {
  return new Promise((resolve) => {
    const urls = [
      'https://api4.ipify.org?format=json',
      'https://ipv4.icanhazip.com',
    ];

    let settled = false;
    const tryFetch = (index) => {
      if (index >= urls.length || settled) {
        if (!settled) {
          settled = true;
          resolve(null);
        }
        return;
      }
      const url = urls[index];
      const req = https.get(url, { timeout: timeoutMs }, (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          if (!settled) {
            settled = true;
            try {
              const parsed = JSON.parse(data);
              resolve(parsed.ip || data.trim());
            } catch {
              resolve(data.trim() || null);
            }
          }
        });
      });
      req.on('error', () => tryFetch(index + 1));
      req.on('timeout', () => {
        req.destroy();
        tryFetch(index + 1);
      });
    };

    tryFetch(0);
  });
}

/**
 * Converts a mongodb+srv:// URI into a standard mongodb:// replica set URI
 * when DNS SRV records cannot be resolved by the local DNS resolver.
 */
function convertSrvToStandard(srvUri) {
  try {
    const dummy = srvUri.replace(/^mongodb\+srv:\/\//, 'http://');
    const parsed = new URL(dummy);
    const user = parsed.username ? encodeURIComponent(decodeURIComponent(parsed.username)) : '';
    const pass = parsed.password ? encodeURIComponent(decodeURIComponent(parsed.password)) : '';
    const auth = user && pass ? `${user}:${pass}@` : '';
    const dbName = parsed.pathname && parsed.pathname.length > 1 ? parsed.pathname.slice(1) : 'civicai';

    return `mongodb://${auth}${ATLAS_SHARDS.join(',')}/${dbName}?ssl=true&replicaSet=${ATLAS_REPLICA_SET}&authSource=admin&retryWrites=true`;
  } catch (err) {
    return null;
  }
}

let isConnecting = false;
let connectPromise = null;
let listenersAttached = false;

async function connectDB() {
  // If already connected, return immediately
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  // Prevent duplicate concurrent connection attempts
  if ((isConnecting || mongoose.connection.readyState === 2) && connectPromise) {
    return connectPromise;
  }

  isConnecting = true;

  connectPromise = (async () => {
    // Re-verify DNS configuration prior to connection
    configureDNS();
    const activeDnsServers = dns.getServers();
    console.log(`[dns] Active DNS servers for SRV resolution: [${activeDnsServers.join(', ')}]`);

    const uri = process.env.MONGO_URI_STANDARD || process.env.MONGO_URI;

    if (!uri) {
      throw new Error(
        '[db] MONGO_URI is not set. Copy server/.env.example to server/.env and configure it.'
      );
    }

    if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
      throw new Error(
        '[db] MONGO_URI does not look like a valid MongoDB connection string. Must start with mongodb:// or mongodb+srv://'
      );
    }

    mongoose.set('strictQuery', true);

    const mongooseOpts = {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
      retryWrites: true,
    };

    let primaryUri = uri;
    console.log(`[db] Initiating connection to: ${sanitizeUri(primaryUri)}`);

    let connected = false;
    let lastErr = null;

    // Attempt 1: Primary configured URI
    try {
      await mongoose.connect(primaryUri, mongooseOpts);
      connected = true;
    } catch (err) {
      lastErr = err;
      const isDnsSrvError =
        err.message && (err.message.includes('querySrv') || err.code === 'ECONNREFUSED');

      // Attempt 2: If SRV failed due to DNS, try the standard replica-set URI fallback
      if (isDnsSrvError && primaryUri.startsWith('mongodb+srv://')) {
        const standardFallback = convertSrvToStandard(primaryUri);
        if (standardFallback) {
          console.warn('[db] DNS SRV resolution failed. Falling back to Atlas standard replica set connection...');
          try {
            await mongoose.connect(standardFallback, mongooseOpts);
            connected = true;
            lastErr = null;
          } catch (fallbackErr) {
            lastErr = fallbackErr;
          }
        }
      }
    }

    if (!connected || mongoose.connection.readyState !== 1) {
      const publicIp = await getPublicIP().catch(() => null);
      const safeErrMsg = sanitizeUri(lastErr ? lastErr.message : 'Unknown connection error');

      console.error('\n' + '='.repeat(60));
      console.error('[db] MongoDB Connection Failed');
      console.error('='.repeat(60));
      console.error(`[db] Target: ${sanitizeUri(primaryUri)}`);
      console.error(`[db] Error:  ${safeErrMsg}`);
      if (lastErr && lastErr.name) {
        console.error(`[db] Error Code / Name: ${lastErr.code || lastErr.name}`);
      }

      if (lastErr && (lastErr.name === 'MongooseServerSelectionError' || safeErrMsg.includes('Could not connect to any servers') || safeErrMsg.includes('alert number 80'))) {
        console.error('\n[db] DIAGNOSIS: Atlas IP Whitelist / Network Access Restriction');
        console.error('Atlas rejected the connection during TLS handshake (SSL alert 80 / ServerSelectionError).');
        console.error('DNS SRV resolution succeeded, but Atlas rejected the TCP connection because the client IP is not whitelisted.');
        if (publicIp) {
          console.error(`[db] Your current machine public IP is: ${publicIp}`);
          console.error(`[db] Action required:`);
          console.error(`  1. Open MongoDB Atlas: https://cloud.mongodb.com`);
          console.error(`  2. Navigate to: Security > Network Access`);
          console.error(`  3. Click "Add IP Address"`);
          console.error(`  4. Add: ${publicIp} (or choose "Allow Access From Anywhere" 0.0.0.0/0 for testing)`);
          console.error(`  5. Save and wait ~60 seconds for Atlas to apply the rule.`);
        } else {
          console.error('  Please check MongoDB Atlas > Network Access and ensure your current IP is whitelisted.');
        }
      } else if (lastErr && (lastErr.code === 8000 || safeErrMsg.includes('Authentication failed'))) {
        console.error('\n[db] DIAGNOSIS: Authentication Failed');
        console.error('  The username or password in MONGO_URI is incorrect.');
        console.error('  Verify your database credentials in MongoDB Atlas > Database Access.');
      } else if (lastErr && (safeErrMsg.includes('querySrv') || lastErr.code === 'ECONNREFUSED')) {
        console.error('\n[db] DIAGNOSIS: DNS SRV Resolution Failed');
        console.error('  Your local DNS resolver could not resolve Atlas SRV records.');
        console.error('  Verified public DNS servers: 8.8.8.8, 1.1.1.1.');
      }
      console.error('='.repeat(60) + '\n');

      throw lastErr;
    }

    const host = mongoose.connection.host || 'Atlas Cluster';
    const dbName = mongoose.connection.name || 'civicai';
    console.log(`[db] MongoDB connected successfully -> ${host}/${dbName}`);

    if (!listenersAttached) {
      mongoose.connection.on('disconnected', () => {
        console.warn('[db] MongoDB disconnected.');
      });

      mongoose.connection.on('reconnected', () => {
        console.log('[db] MongoDB reconnected.');
      });

      mongoose.connection.on('error', (err) => {
        console.error('[db] MongoDB runtime error:', sanitizeUri(err.message));
      });

      listenersAttached = true;
    }

    return mongoose.connection;
  })().finally(() => {
    isConnecting = false;
  });

  return connectPromise;
}

async function closeDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('[db] MongoDB connection closed.');
  }
}

module.exports = connectDB;
module.exports.closeDB = closeDB;
module.exports.sanitizeUri = sanitizeUri;
module.exports.convertSrvToStandard = convertSrvToStandard;
module.exports.configureDNS = configureDNS;
