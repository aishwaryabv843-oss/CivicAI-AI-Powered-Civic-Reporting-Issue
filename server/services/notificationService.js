const Notification = require('../models/Notification');

let ioInstance = null;

/** Called once from server.js after Socket.IO is initialized. */
function attachSocket(io) {
  ioInstance = io;
}

/**
 * Creates a Notification document AND emits it in real time (if a user is
 * connected) over Socket.IO on a per-user room named `user:<userId>`.
 * Every controller in the app should go through this single function
 * instead of writing to the Notification collection directly, so that
 * "notification created" and "notification delivered live" never drift
 * apart.
 */
async function notifyUser({ userId, complaintId = null, message, type }) {
  const notification = await Notification.create({ userId, complaintId, message, type });

  if (ioInstance) {
    ioInstance.to(`user:${userId}`).emit('notification:new', {
      _id: notification._id,
      complaintId,
      message,
      type,
      read: false,
      createdAt: notification.createdAt,
    });
  }

  return notification;
}

/** Broadcasts a complaint-level event (not tied to one user's notification list). */
function broadcastComplaintEvent(event, payload) {
  if (ioInstance) {
    ioInstance.emit(event, payload);
  }
}

/** Emits an event only to a specific user's room (e.g. status update to the reporter). */
function emitToUser(userId, event, payload) {
  if (ioInstance) {
    ioInstance.to(`user:${userId}`).emit(event, payload);
  }
}

module.exports = { attachSocket, notifyUser, broadcastComplaintEvent, emitToUser };
