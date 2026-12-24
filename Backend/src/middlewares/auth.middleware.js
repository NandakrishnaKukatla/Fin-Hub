import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token;

    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    }

    if (!token) {
      return next(new ApiError(401, 'Not authorized, token missing'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });

    if (!decoded || !decoded.id) {
      return next(new ApiError(401, 'Not authorized, invalid token payload'));
    }

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return next(new ApiError(401, 'Not authorized, user no longer exists'));
    }

    const tokenVersion = decoded.tv ?? 0;
    const currentVersion = user.tokenVersion ?? 0;
    if (tokenVersion !== currentVersion) {
      return next(new ApiError(401, 'Not authorized, session has been revoked'));
    }

    req.user = user;
    req.tokenPayload = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
      return next(new ApiError(401, 'Not authorized, token expired or invalid'));
    }
    if (err.name === 'CastError') {
      return next(new ApiError(401, 'Not authorized, invalid token payload'));
    }
    return next(err);
  }
};
