const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;
let app;
let User;
let MoodEntry;

const apiPrefix = '/api/v1';

const clearDatabase = async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
};

const signupAndGetAgent = async (payload = {}) => {
  const agent = request.agent(app);
  const response = await agent.post(`${apiPrefix}/auth/signup`).send({
    email: 'jane@example.com',
    password: 'Pass1234',
    name: 'Jane Doe',
    ...payload,
  });

  return { agent, response };
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.NODE_ENV = 'test';
  process.env.API_PREFIX = apiPrefix;
  process.env.MONGODB_URI = mongoServer.getUri();
  process.env.SESSION_SECRET = 'test-session-secret-123456789';
  process.env.SESSION_NAME = 'mindease.test.sid';
  process.env.SESSION_TTL_DAYS = '7';

  await mongoose.connect(process.env.MONGODB_URI);

  app = require('../app');
  User = require('../models/User');
  MoodEntry = require('../models/MoodEntry');
});

afterEach(async () => {
  await clearDatabase();
});

afterAll(async () => {
  if (app?.locals?.sessionStore?.close) {
    await app.locals.sessionStore.close();
  }

  await mongoose.disconnect();

  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('session auth', () => {
  test('signup creates a session and allows fetching the current user', async () => {
    const { agent, response } = await signupAndGetAgent();

    expect(response.status).toBe(201);
    expect(response.body.data.user.email).toBe('jane@example.com');

    const meResponse = await agent.get(`${apiPrefix}/auth/me`);

    expect(meResponse.status).toBe(200);
    expect(meResponse.body.data.user.name).toBe('Jane Doe');
  });

  test('protected routes reject anonymous access', async () => {
    const response = await request(app).get(`${apiPrefix}/mood`);

    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/Please login/i);
  });

  test('login rejects inactive users', async () => {
    await User.create({
      email: 'inactive@example.com',
      password: 'Pass1234',
      name: 'Inactive User',
      isActive: false,
    });

    const response = await request(app).post(`${apiPrefix}/auth/login`).send({
      email: 'inactive@example.com',
      password: 'Pass1234',
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/deactivated/i);
  });

  test('logout destroys the current session', async () => {
    const { agent } = await signupAndGetAgent();

    const logoutResponse = await agent.post(`${apiPrefix}/auth/logout`).send({});

    expect(logoutResponse.status).toBe(200);

    const meResponse = await agent.get(`${apiPrefix}/auth/me`);

    expect(meResponse.status).toBe(401);
  });
});

describe('mood analytics', () => {
  test('returns streaks and weekly summary values', async () => {
    const { agent, response } = await signupAndGetAgent();
    const userId = response.body.data.user.id;
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const daysAgo = (days) => {
      const value = new Date(today);
      value.setUTCDate(value.getUTCDate() - days);
      return value;
    };

    await MoodEntry.insertMany([
      {
        user: userId,
        date: daysAgo(4),
        mood: 'neutral',
        energyLevel: 3,
        activities: ['journaling'],
      },
      {
        user: userId,
        date: daysAgo(3),
        mood: 'good',
        energyLevel: 4,
        activities: ['walk', 'journaling'],
      },
      {
        user: userId,
        date: daysAgo(2),
        mood: 'great',
        energyLevel: 5,
        activities: ['walk'],
      },
      {
        user: userId,
        date: daysAgo(0),
        mood: 'good',
        energyLevel: 4,
        activities: ['walk', 'meditation'],
      },
    ]);

    const analyticsResponse = await agent.get(`${apiPrefix}/mood/analytics`);

    expect(analyticsResponse.status).toBe(200);
    expect(analyticsResponse.body.data.bestStreak).toBe(3);
    expect(analyticsResponse.body.data.currentStreak).toBe(1);
    expect(analyticsResponse.body.data.weeklySummary.entryCount).toBe(4);
    expect(analyticsResponse.body.data.weeklySummary.averageMoodScore).toBe(4);
    expect(analyticsResponse.body.data.weeklySummary.averageEnergyLevel).toBe(4);
    expect(analyticsResponse.body.data.weeklySummary.topActivities[0]).toEqual({
      activity: 'walk',
      count: 3,
    });
  });
});
