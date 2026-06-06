/**
 * Wraps async route handlers to catch errors and pass to Express error middleware
 * Eliminates repetitive try/catch in controllers
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
