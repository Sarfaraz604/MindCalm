/**
 * Central configuration export
 * Validates required env vars on startup
 */
const sessionSecret = process.env.SESSION_SECRET || process.env.JWT_SECRET;
const requiredEnvVars = [
  ['MONGODB_URI', process.env.MONGODB_URI],
  ['SESSION_SECRET (or legacy JWT_SECRET)', sessionSecret],
];

const validateEnv = () => {
  const missing = requiredEnvVars
    .filter(([, value]) => !value)
    .map(([label]) => label);
  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
};

module.exports = {
  validateEnv,
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  apiPrefix: process.env.API_PREFIX || '/api/v1',
  sessionSecret,
  sessionName: process.env.SESSION_NAME || 'mindease.sid',
  sessionTtlDays: Number(process.env.SESSION_TTL_DAYS || 7),
};
