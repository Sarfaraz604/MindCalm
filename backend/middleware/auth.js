const  ApiError = require('../utils/ApiError');

const protect = (req, res, next) => {
  if (req.isAuthenticated?.() && req.user) {
    return next();
  }

  return next(new ApiError(401, 'Not authorized. Please login to access it'));
};

const optionalAuth = (req, res, next) => {
  next();
};

module.exports = { protect, optionalAuth };
