let newrelic;
try {
  newrelic = require('newrelic');
} catch {
  newrelic = null;
}

function errorHandler(err, req, res, next) {
  console.error('[Error Handler]', err);

  // Send error to New Relic Error Inbox
  if (newrelic && typeof newrelic.noticeError === 'function') {
    newrelic.noticeError(err, {
      path: req.path,
      method: req.method,
      userId: req.user ? req.user.id : 'anonymous'
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    error: err.name || 'InternalServerError',
    message: err.message || 'An unexpected error occurred',
    timestamp: new Date().toISOString()
  });
}

module.exports = errorHandler;
