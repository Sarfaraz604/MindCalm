const User = require('../models/User');
const passport = require('../config/passport');
const { nodeEnv, sessionName } = require('../config');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getPublicUser = (user) => (user?.toPublicJSON ? user.toPublicJSON() : user);

const establishSession = (req, user) => new Promise((resolve, reject) => {
  req.session.regenerate((sessionError) => {
    if (sessionError) {
      return reject(sessionError);
    }

    return req.login(user, (loginError) => {
      if (loginError) {
        return reject(loginError);
      }

      return resolve();
    });
  });
});

const signup = asyncHandler(async (req, res) => {
  const { email, password, name } = req.body;

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) {
    throw new ApiError(400, 'Email already registered');
  }

  const user = await User.create({ email: email.toLowerCase(), password, name });
  await establishSession(req, user);

  res.status(201).json({
    status: 'success',
    data: {
      user: getPublicUser(user),
    },
  });
});

const login = (req, res, next) => {
  passport.authenticate('local', async (error, user, info) => {
    if (error) {
      return next(error);
    }

    if (!user) {
      return next(new ApiError(401, info?.message || 'Invalid email or password'));
    }

    try {
      await establishSession(req, user);
      await User.findByIdAndUpdate(user._id, { lastLoginAt: new Date() });

      return res.json({
        status: 'success',
        data: {
          user: getPublicUser(user),
        },
      });
    } catch (sessionError) {
      return next(sessionError);
    }
  })(req, res, next);
};

const logout = (req, res, next) => {
  req.logout((logoutError) => {
    if (logoutError) {
      return next(logoutError);
    }

    return req.session.destroy((sessionError) => {
      if (sessionError) {
        return next(sessionError);
      }

      res.clearCookie(sessionName, {
        httpOnly: true,
        sameSite: 'lax',
        secure: nodeEnv === 'production',
      });

      return res.json({ status: 'success', message: 'Logged out successfully' });
    });
  });
};

const getMe = asyncHandler(async (req, res) => {
  res.json({
    status: 'success',
    data: { user: getPublicUser(req.user) },
  });
});

module.exports = { signup, login, logout, getMe };
