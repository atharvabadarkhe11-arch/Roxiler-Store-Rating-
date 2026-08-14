# Store Rating Platform

Full-stack web application for submitting and managing store ratings.

## Tech Stack

- **Backend**: Express.js + **mysql2** (plain MySQL, no Prisma)
- **Frontend**: React (Vite) + React Router + Axios
- **Auth**: JWT

## Features

### Roles
1. **System Administrator** – Dashboard stats, manage users & stores, filters & sorting
2. **Normal User** – Sign up, view/search stores, submit/modify ratings (1–5)
3. **Store Owner** – View average rating and list of users who rated their store

### Validations
- Name: 20–60 characters
- Address: max 400 characters
- Password: 8–16 chars, at least one uppercase + one special character
- Email: standard format

## Setup

### Prerequisites
- Node.js 18+
- MySQL running locally

### 1. Backend

```bash
cd backend
copy .env.example .env
```

**Edit `.env`** (Notepad):

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_NAME=store_rating
DB_PORT=3306
JWT_SECRET=super-secret-key-12345
PORT=5000
```

If no password, leave `DB_PASSWORD=` empty.

Then run:

```bash
npm install
npm run init-db
npm run dev
```

Server → http://localhost:5000

**Default admin:**
- Email: `admin@store.com`
- Password: `Admin@123`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App → http://localhost:3000

## Commands summary (Windows)

```cmd
cd backend
copy .env.example .env
notepad .env
npm install
npm run init-db
npm run dev
```

```cmd
cd frontend
npm install
npm run dev
```

## Notes
- `npm run init-db` creates tables + seeds the admin user.
- No Prisma – uses normal SQL with mysql2.
- All listings support filters and sorting.
