# Sweety – Blood Glucose Tracker

Sweety is a modern, responsive full-stack web application designed for tracking daily blood glucose readings, monitoring health trends, and generating clear daily, month-to-date, and previous-month reports.

Built with **React**, **Vite**, **Node.js**, **Express.js**, and **PostgreSQL**.

---

## 1. Project Overview

Sweety allows registered users to maintain a secure personal log of their blood glucose measurements across four daily time slots:
1. **Morning (fasting)**
2. **After breakfast**
3. **After lunch**
4. **After dinner**

---

## 2. Features

- **Authentication & Security**: Secure registration and login using JWT (JSON Web Tokens) and bcrypt password hashing. Complete user isolation so no user can access another user's readings.
- **Glucose Management**: Add, view, edit, and delete readings with strict backend and frontend validation (whole numbers between 40 and 600 mg/dl, maximum 4 readings per day, unique slot enforcement per date, no future dates).
- **Comprehensive Reports**: Backend-calculated statistics (Highest, Lowest, Average rounded to 1 decimal place, and Total count) for:
  - **Daily Report**: Summary plus individual reading slot breakdown.
  - **Month-to-Date Report**: From the 1st of the month up to the selected date.
  - **Previous-Month Report**: Full calendar month immediately preceding the selected date.
- **Healthcare-Inspired UI**: Calm lavender, white, and light purple dashboard design with responsive layouts for both desktop and mobile devices.

---

## 3. Technology Stack

- **Frontend**: React 19, React Router 7, Vite, Axios, CSS3 (Flexbox/Grid, responsive variables)
- **Backend**: Node.js, Express.js, JSON Web Tokens, bcrypt
- **Database**: PostgreSQL (with DATE data types, foreign keys, unique constraints, and transaction locking)
- **Testing**: Vitest, Supertest

---

## 4. Project Folder Structure

```text
sweety-glucose-tracker/
  client/
    src/
      components/    # Reusable UI components (Modal, Navbar, StatCard, ReadingForm, etc.)
      context/       # Authentication context provider
      hooks/         # Custom async hooks
      pages/         # Dashboard, Readings, Reports, Login, Register, NotFound
      services/      # Axios API service modules
      utils/         # Formatting and date helpers
      App.jsx
      main.jsx
    index.html
    vite.config.js
  server/
    migrations/      # SQL schema migrations (001_init.sql)
    seeds/           # Demo user and sample readings seed script
    tests/           # Vitest integration test suites (auth, readings, reports)
    src/
      config/        # Database pool and environment configuration
      controllers/   # Request handlers for auth, readings, reports
      db/            # Migration runner
      middleware/    # Auth verification, error handling, 404 handler
      models/        # PostgreSQL queries for users and readings
      routes/        # Express routers
      services/      # Business logic & transaction management
      validators/    # Input validation rules
      utils/         # Date handling and error classes
      app.js         # Express app configuration
      server.js      # HTTP server startup
  .env.example
  .gitignore
  package.json
  README.md
```

---

## 5. Prerequisites

- **Node.js** (v18 or higher recommended)
- **npm** (v9 or higher)
- **PostgreSQL** (v14 or higher)

---

## 6. Installation Instructions

1. Clone or extract the project repository into your workspace:
   ```bash
   cd sweety-glucose-tracker
   ```

2. Install dependencies for both server and client:
   ```bash
   npm run install:all
   ```

---

## 7. PostgreSQL Database Creation

1. Open your PostgreSQL shell or client (`psql`):
   ```sql
   CREATE DATABASE sweety;
   CREATE DATABASE sweety_test;
   ```

---

## 8. Environment Variable Setup

1. Copy `.env.example` to `server/.env`:
   ```bash
   cp .env.example server/.env
   ```

2. Update `server/.env` with your PostgreSQL connection string and secret key:
   ```env
   PORT=5000
   NODE_ENV=development
   DATABASE_URL=postgresql://postgres:your_password@localhost:5432/sweety
   TEST_DATABASE_URL=postgresql://postgres:your_password@localhost:5432/sweety_test
   JWT_SECRET=your-secure-random-jwt-secret
   JWT_EXPIRES_IN=7d
   BCRYPT_ROUNDS=10
   CLIENT_URL=http://localhost:5173
   ```

---

## 9. How to Run Migrations and Seed Data

1. Run database migrations:
   ```bash
   npm run migrate
   ```

2. Seed demo data (creates demo user and sample readings):
   ```bash
   npm run seed
   ```

---

## 10. How to Run the Application

1. **Start the Backend API**:
   ```bash
   npm run dev:server
   ```
   *(Runs at `http://localhost:5000`)*

2. **Start the Frontend Development Server**:
   ```bash
   npm run dev:client
   ```
   *(Runs at `http://localhost:5173`)*

---

## 11. How to Run Tests

Run the automated backend test suite (uses `TEST_DATABASE_URL` against an isolated database):
```bash
npm test
```

---

## 12. API Endpoints & Example Requests

### Authentication
- `POST /api/auth/register` — Register a new user (`name`, `email`, `password`)
- `POST /api/auth/login` — Log in (`email`, `password`) -> Returns JWT token
- `GET /api/auth/me` — Get current user (Requires `Authorization: Bearer <token>`)

### Readings (Requires Authentication)
- `POST /api/readings` — Create a reading (`date`, `slot`, `value`)
- `GET /api/readings` — List user's readings (Supports `from`, `to`, `date`, `limit`)
- `GET /api/readings/:id` — Get single reading
- `PUT /api/readings/:id` — Update reading
- `DELETE /api/readings/:id` — Delete reading

### Reports (Requires Authentication)
- `GET /api/reports/daily?date=YYYY-MM-DD` — Daily summary and individual readings
- `GET /api/reports/month-to-date?date=YYYY-MM-DD` — Month-to-date statistics
- `GET /api/reports/previous-month?date=YYYY-MM-DD` — Previous calendar month statistics

---

## 13. Demo Login Credentials

You can use the seeded demo account:
- **Email**: `demo@sweety.com`
- **Password**: `Demo@123`

---

## 14. Assumptions

1. **Dates**: Stored as plain SQL `DATE` strings (`YYYY-MM-DD`) without timezones, ensuring readings remain tied to the exact calendar date selected by the user regardless of server or client timezone offsets.
2. **Slots**: Restricted to the 4 permitted slots (`morning`, `after_breakfast`, `after_lunch`, `after_dinner`) with database check constraints and unique compound indexes on `(user_id, date, slot)`.
3. **Database**: PostgreSQL is running locally or via a connection string provided in `server/.env`.

---

## 15. What Could Be Improved With More Time

- Add graphical chart trends (e.g. Chart.js or Recharts) on the Reports page for visual blood glucose tracking over time.
- Add email reminders or push notifications for missing meal slots.
- Export reports as PDF or CSV for doctor visits.
