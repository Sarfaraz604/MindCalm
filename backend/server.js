/**
 * MindEase Backend - Entry point
 * Loads env, connects DB, starts Express server
 */
require('dotenv').config();
const connectDB = require('./config/db');
const { validateEnv, port } = require('./config');

// Validate required env vars before starting
validateEnv();
const app = require('./app');

// Connect to MongoDB
connectDB();

const server = app.listen(port, () => {
  console.log(`MindEase API running on port ${port} (${process.env.NODE_ENV || 'development'})`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully.');
  server.close(() => {
    process.exit(0);
  });
});
