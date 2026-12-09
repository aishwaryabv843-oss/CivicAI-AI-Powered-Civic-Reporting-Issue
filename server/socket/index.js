const jwt = require('jsonwebtoken');

/**
 * Initializes Socket.IO auth: each authenticated client joins a private
 * room `user:<userId>` so notificationService can target them directly,
 * plus every client implicitly receives broadcast events (complaint:created,
 * complaint:upvoted, etc.) which are not user-specific.
 */
function initSocket(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(); // allow anonymous connections for public broadcast events

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      next(); // invalid token -> treat as anonymous rather than rejecting the connection
    }
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
      console.log(`[socket] user ${socket.userId} connected (${socket.id})`);
    } else {
      console.log(`[socket] anonymous client connected (${socket.id})`);
    }

    socket.on('disconnect', () => {
      console.log(`[socket] client disconnected (${socket.id})`);
    });
  });
}

module.exports = initSocket;
