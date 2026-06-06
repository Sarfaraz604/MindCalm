
const ApiError = require('../utils/ApiError');


const handleCastError = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return new ApiError(400, message);
};


const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyPattern || {})[0] || 'field';
  const message = `${field} already exists`;
  return new ApiError(400, message);
};


const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map((el) => el.message);
  const message = errors.join('. ');
  return new ApiError(400, message);
};


const sendErrorDev = (err, res) => {
  res.status(err.statusCode || 500).json({
    status: 'error',
    message: err.message,
    stack: err.stack,
    error: err,
  });
};


const sendErrorProd = (err, res) => {
  if (err.isOperational) {
    res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
    });
  } else {
   
    console.error('ERROR:', err);
    res.status(500).json({
      status: 'error',
      message: 'Something went wrong',
    });
  }
};


const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

let error = { ...err, message: err.message };

 
  if (err.name === 'CastError') error = handleCastError(err);
  if (err.code === 11000) error = handleDuplicateKeyError(err);
  if (err.name === 'ValidationError') error = handleValidationError(err);

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(error, res);
  } else {
    sendErrorProd(error, res);
  }
};

module.exports = errorHandler;
