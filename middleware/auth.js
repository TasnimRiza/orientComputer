const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function signToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

const protect = asyncHandler(async (req, res, next) => {
  let token = null;
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) token = auth.slice(7);
  if (!token) throw new ApiError(401, 'Authentication required');

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.sub).select('-password');
  if (!user) throw new ApiError(401, 'User no longer exists');
  if (!user.isActive) throw new ApiError(403, 'Account is disabled');

  req.user = user;
  next();
});

// Optional protect: attach user if token valid, but don't require it
const softProtect = asyncHandler(async (req, res, next) => {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(auth.slice(7), process.env.JWT_SECRET);
      const user = await User.findById(decoded.sub).select('-password');
      if (user && user.isActive) req.user = user;
    } catch (_) {
      // ignore invalid tokens for optional endpoints
    }
  }
  next();
});

function restrictTo(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new ApiError(401, 'Authentication required'));
    if (!roles.includes(req.user.role))
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    next();
  };
}

module.exports = { protect, softProtect, restrictTo, signToken };
