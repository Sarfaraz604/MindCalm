# MindEase

AI-powered mental wellness platform. MERN stack with Passport/session auth, mood tracking, richer analytics, and an AI chatbot companion.

## Quick start

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env: MONGODB_URI, SESSION_SECRET, OPENAI_API_KEY
npm install
npm run dev
```

Backend runs on http://localhost:5000

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on http://localhost:3000 (proxies /api to backend)

### 3. MongoDB

Ensure MongoDB is running locally or use a cloud instance (e.g. Atlas). Set `MONGODB_URI` in backend `.env`.

## Tech stack

- **Frontend:** React 19, Vite, Tailwind CSS, React Router, Recharts, Axios
- **Backend:** Node.js, Express, MongoDB, Mongoose, Passport, OpenAI API
- **Auth:** Passport local strategy, Mongo-backed sessions, protected routes

## Features

- User auth (signup, login, logout)
- Mood tracking with daily entries, energy level, and activity tags
- Mood analytics dashboard (pie chart, line chart, streaks, weekly summary)
- AI mental health companion (OpenAI GPT)
- Chat history sidebar with resume and delete

## Project structure

```
mindease/
├── backend/    # Express API (MVC)
├── frontend/   # React SPA
└── README.md
```
