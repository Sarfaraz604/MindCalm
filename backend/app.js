/**
 * Express application setup
 * Middleware stack, routes, error handling
 */
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const morgan = require('morgan');
const passport = require('./config/passport');
const { apiPrefix, nodeEnv, sessionName, sessionSecret, sessionTtlDays } = require('./config');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const moodRoutes = require('./routes/mood');
const chatRoutes = require('./routes/chat');

const app = express();
const isProduction = nodeEnv === 'production';
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : true;
const sessionMaxAge = sessionTtlDays * 24 * 60 * 60 * 1000;
const sessionStore = MongoStore.create({
  mongoUrl: process.env.MONGODB_URI,
  ttl: sessionTtlDays * 24 * 60 * 60,
});

if (isProduction) {
  app.set('trust proxy', 1);
}

// -----------------------------------------
// Security & parsing middleware
// -----------------------------------------
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(session({
  name: sessionName,
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  store: sessionStore,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    maxAge: sessionMaxAge,
  },
}));
app.use(passport.initialize());
app.use(passport.session());

// -----------------------------------------
// Logging
// -----------------------------------------
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// -----------------------------------------
// Health check (no auth required)
// -----------------------------------------
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// -----------------------------------------
// API routes
// -----------------------------------------
app.use(`${apiPrefix}/auth`, authRoutes);
app.use(`${apiPrefix}/mood`, moodRoutes);
app.use(`${apiPrefix}/chat`, chatRoutes);

// 404 handler
app.use('*', (req, res, next) => {
  res.status(404).json({ status: 'error', message: 'Route not found' });
});

// -----------------------------------------
// Global error handler (must be last)
// -----------------------------------------
app.use(errorHandler);
app.locals.sessionCookieName = sessionName;
app.locals.sessionStore = sessionStore;

module.exports = app;
