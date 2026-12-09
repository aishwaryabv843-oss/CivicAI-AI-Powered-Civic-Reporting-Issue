const multer = require('multer');

/** 404 handler - placed after all routes. */
function notFound(req, res, next) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Central error handler. Converts known error shapes (Mongoose validation,
 * duplicate key, multer upload errors, JSON parse errors) into meaningful,
 * user-facing messages instead of leaking stack traces or crashing.
 */
function errorHandler(err, req, res, next) {
  console.error('[error]', err);

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'Image is too large. Please upload a file under 8MB.' });
    }
    return res.status(400).json({ message: `Upload error: ${err.message}` });
  }

  if (err.message === 'UNSUPPORTED_FILE_TYPE') {
    return res.status(400).json({ message: 'Unsupported file type. Please upload a JPEG, PNG, WEBP or HEIC image.' });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(' ') });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ message: `That ${field} is already in use.` });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format.' });
  }

  const status = err.statusCode || 500;
  res.status(status).json({
    message: err.publicMessage || 'Something went wrong on our end. Please try again shortly.',
  });
}

module.exports = { notFound, errorHandler };
