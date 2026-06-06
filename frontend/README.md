# MindEase Frontend

React + Vite + Tailwind frontend for the MindEase mental wellness platform.

## Setup

```bash
npm install
npm run dev
```

Runs on http://localhost:3000. API requests to `/api` are proxied to the backend (localhost:5000).

Authentication is session-based. The frontend relies on `withCredentials` requests and bootstraps auth state from `/api/v1/auth/me`.

## Structure

```
src/
├── components/     # Layout, ProtectedRoute
├── context/        # AuthContext
├── lib/            # api.js (axios client)
├── pages/          # Login, Signup, Dashboard, Mood, Chat
└── index.css       # Tailwind
```

## Build

```bash
npm run build
```

For production, set the API base URL (e.g. `VITE_API_URL`) and configure your server to proxy `/api` to the backend or use absolute URLs.
