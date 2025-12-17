# Clueso.io Clone

Full-stack feedback collection platform with browser extension, API, and dashboard.

## Setup

1. Install dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   cd ../extension && npm install
   ```

2. Create `backend/.env`:
   ```
   PORT=3001
   JWT_SECRET=your-secret-key
   DB_PATH=./data/clueso.db
   CORS_ORIGIN=http://localhost:3000
   ```

3. Create `frontend/.env`:
   ```
   VITE_API_URL=http://localhost:3001/api
   ```

4. Start backend: `cd backend && npm run dev`
5. Start frontend: `cd frontend && npm run dev`
6. Build extension: `cd extension && npm run build`
7. Load extension in Chrome: `chrome://extensions/` → Developer mode → Load unpacked → Select `extension` folder

## Features

- User authentication (JWT)
- Feedback collection via extension
- Dashboard with statistics
- AI insights (OpenAI or mock)
- Feedback management

## Tech Stack

React, TypeScript, Node.js, Express, SQLite, Manifest V3
