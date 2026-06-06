# MindEase Backend

AI-powered mental wellness platform API. Built with Node.js, Express, MongoDB, Passport local auth, and server sessions.

## Folder Structure

```
backend/
├── config/           # DB connection, env validation
│   ├── db.js
│   └── index.js
├── controllers/      # Request handlers (MVC - C)
├── middleware/       # Auth, error handling, validation
│   ├── auth.js
│   └── errorHandler.js
├── models/           # Mongoose schemas (MVC - M)
│   ├── User.js
│   ├── MoodEntry.js
│   └── Chat.js
├── routes/           # Route definitions (MVC - V/ Router)
├── services/         # Business logic, external APIs (OpenAI)
├── utils/            # ApiError, asyncHandler
├── validators/       # express-validator schemas
├── app.js            # Express app setup
├── server.js         # Entry point
├── .env.example
└── package.json
```

## Models Overview

### User
| Field | Type | Notes |
|-------|------|-------|
| email | String | Unique, lowercase, indexed |
| password | String | Bcrypt hashed, `select: false` |
| name | String | Required |
| isActive | Boolean | Soft delete / deactivation |
| lastLoginAt | Date | Audit |

**Indexes:** `email` (unique), `isActive`

### MoodEntry
| Field | Type | Notes |
|-------|------|-------|
| user | ObjectId | Ref User |
| date | Date | Normalized to midnight UTC |
| mood | Enum | very_low, low, neutral, good, great |
| notes | String | Optional, max 1000 chars |
| energyLevel | Number | Optional 1-5 |
| activities | [String] | Optional tags |

**Indexes:** `(user, date)` compound (unique), `(user, date)` for range queries, `(date, mood)` for analytics

**Business rule:** One mood entry per user per day.

### Chat
| Field | Type | Notes |
|-------|------|-------|
| user | ObjectId | Ref User |
| title | String | Conversation title |
| messages | [{role, content}] | user/assistant/system |
| totalTokens | Number | For cost tracking |

**Indexes:** `(user, updatedAt)`, `user`

## Design Decisions

1. **Authentication:** Passport `LocalStrategy` with Mongo-backed sessions. Session cookies are `httpOnly`, `sameSite=lax`, and secure in production.
2. **Mood date:** Stored as midnight UTC; one entry per day prevents duplicates.
3. **Mood insights:** Analytics include distribution, trends, current streak, best streak, and a trailing 7-day summary.
4. **Password:** Bcrypt with salt rounds 12. Never returned in queries (`select: false`).
5. **Error handling:** Centralized middleware, operational vs programming errors, safe prod responses.
6. **Indexes:** Optimized for `user + date` range queries (mood history) and `user + date` uniqueness.

## Setup

```bash
cp .env.example .env
# Edit .env with your MONGODB_URI, SESSION_SECRET, etc.

npm install
npm run dev
```

## API Prefix

All API routes: `/api/v1/...`

## API Reference

Base URL: `http://localhost:5000/api/v1`

### Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /auth/signup | No | Register |
| POST | /auth/login | No | Login |
| GET | /auth/me | Yes | Current user |
| POST | /auth/logout | Yes | Logout current session |

**Signup request:**
```json
{ "email": "user@example.com", "password": "Pass1234", "name": "Jane Doe" }
```

**Login response:**
```json
{
  "status": "success",
  "data": {
    "user": { "id": "...", "email": "...", "name": "...", "createdAt": "..." }
  }
}
```

### Mood

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /mood | Yes | Create mood entry |
| GET | /mood | Yes | List (query: startDate, endDate, page, limit) |
| GET | /mood/analytics | Yes | Charts plus streak and weekly summary data |
| GET | /mood/:id | Yes | Get by ID |
| PATCH | /mood/:id | Yes | Update |
| DELETE | /mood/:id | Yes | Delete |

**Create mood:**
```json
{
  "mood": "good",
  "notes": "Had a productive day",
  "date": "2025-01-31",
  "energyLevel": 4,
  "activities": ["walk", "journaling"]
}
```
Mood values: `very_low`, `low`, `neutral`, `good`, `great`

### Chat (AI Companion)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /chat/message | Yes | Send message, get AI response |
| GET | /chat | Yes | List chats sorted by recent activity |
| GET | /chat/:id | Yes | Get chat with messages |
| DELETE | /chat/:id | Yes | Delete chat |

**Send message:**
```json
{ "message": "I've been feeling anxious lately", "chatId": "optional-existing-chat-id" }
```
