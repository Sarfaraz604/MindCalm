require('dotenv').config();
const connectDB = require('./config/db');
const { validateEnv, port } = require('./config');

validateEnv();
const app = require('./app');

connectDB();

const server = app.listen(port, () => {
  console.log(`MindEase API running on port ${port} (${process.env.NODE_ENV || 'development'})`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully.');
  server.close(() => {
    process.exit(0);
  });
});
