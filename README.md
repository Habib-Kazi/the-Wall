# Northwind News Portal

A full-stack news portal with a modern responsive UI, Express REST API, SQLite database, and sample data.

## Project Structure

- frontend/
- frontend/index.html
- frontend/css/styles.css
- frontend/js/app.js
- backend/
- backend/server.js
- backend/db.js
- backend/package.json
- backend/data/sample-data.js
- backend/data/news.db (auto-created)

## Features

- Home, Latest, Categories, Search, Article pages, Author pages, About, Contact
- REST API for articles, categories, authors, and comments
- SQLite database with sample data and auto-seeding
- Responsive layout with readable typography and clear spacing
- SEO-friendly meta tags and accessible navigation

## Run Locally

1. Install backend dependencies.

```
cd backend
npm install
```

2. Start the API server.

```
npm run dev
```

3. Open the frontend.

- Option A: Visit `http://localhost:3000` (backend serves the frontend)
- Option B: Open `frontend/index.html` with a local dev server

## Add News Content

Option 1: Edit seed data (quick start)
- Add articles in `backend/data/sample-data.js`
- Delete `backend/data/news.db` so the server re-seeds on next start
- Restart the backend

Option 3: Admin UI + REST API (recommended)
- Visit `#/admin` in the frontend
- Add categories, authors, and articles with the forms
- Data is saved directly into SQLite

## REST API Overview

- `GET /api/health`
- `GET /api/categories`
- `GET /api/authors`
- `GET /api/authors/:id`
- `GET /api/articles?search=&category=&author=&sort=latest|popular&limit=&offset=`
- `GET /api/articles/:id`
- `GET /api/articles/:id/comments`
- `POST /api/articles/:id/comments`
- `GET /api/search?q=`

## Notes

- The database is auto-created at `backend/data/news.db` on first run.
- Sample content lives in `backend/data/sample-data.js`.
- Update `API_BASE` in `frontend/js/app.js` if you deploy the API separately.
