import ApiError from '../utils/ApiError.js';

export const notFound = (req, res, next) => {
  const error = new ApiError(404, `Route Not Found - ${req.originalUrl}`);
  next(error);
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let error = err;

  if (!(error instanceof ApiError)) {
    if (err.type === 'entity.parse.failed') {
      error = new ApiError(400, 'Invalid JSON payload');
    } else if (err.type === 'entity.too.large') {
      error = new ApiError(413, 'Request payload too large');
    } else if (err.code === 11000) {
      error = new ApiError(409, 'An account with this email already exists');
    } else if (err.name === 'ValidationError') {
      const details = err.errors ? Object.values(err.errors).map((e) => e.message) : [];
      error = new ApiError(400, 'Validation Failed', details, err.stack);
    } else if (err.name === 'CastError') {
      error = new ApiError(400, 'Invalid identifier format');
    } else if (
      err.name === 'JsonWebTokenError' ||
      err.name === 'TokenExpiredError' ||
      err.name === 'NotBeforeError'
    ) {
      error = new ApiError(401, 'Not authorized, token expired or invalid');
    } else {
      const statusCode = err.statusCode || 500;
      const isDev = process.env.NODE_ENV === 'development';
      const message = statusCode >= 500 && !isDev
        ? 'Internal Server Error'
        : err.message || 'Internal Server Error';
      error = new ApiError(statusCode, message, [], err.stack);
    }
  }

  const statusCode = error.statusCode || 500;

  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl} -> ${statusCode}: ${err.message}`);
  }

  const response = {
    success: false,
    message: error.message,
    errors: error.errors || [],
  };

  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    response.stack = error.stack;
  }

  res.status(statusCode).json(response);
};
