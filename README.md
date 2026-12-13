# Sweety – Blood Glucose Tracker

Sweety is a full-stack web application for tracking daily blood glucose readings, monitoring trends with interactive charts, generating daily, month-to-date, and previous-month reports, and enabling doctors to review reports for their assigned patients.

Built with **React**, **Vite**, **Node.js**, **Express.js**, **PostgreSQL**, **Redis**, **BullMQ**, and **Recharts**.

---

## 1. Project Introduction

Sweety helps patients maintain a personal log of blood glucose measurements across four daily time slots:

1. **Morning (fasting)** (`morning`)
2. **After breakfast** (`after_breakfast`)
3. **After lunch** (`after_lunch`)
4. **After dinner** (`after_dinner`)

Doctors assigned to patients can also sign in to a dedicated read-only portal to inspect their assigned patients' daily, month-to-date, and previous-month glucose reports.

---

## 2. Features

### Core Features
- **Authentication & Security**: User registration and login using bcrypt password hashing and JWT bearer tokens. Complete user isolation ensures users can only access their own readings.
- **Glucose Reading Management (CRUD)**: Add, view, edit, and delete readings with strict validation on both frontend and backend:
  - Whole numbers only, between **40 and 600 mg/dl**
  - Maximum **4 readings per day** per user
  - Unique slot enforcement per user and date
  - Future dates rejected
  - Transaction-level user locking (`SELECT ... FOR UPDATE`) to prevent race conditions under concurrent requests
- **Comprehensive Reports**: Backend-calculated statistics (Highest, Lowest, Average rounded to 1 decimal place, and Total count) for:
  - **Daily Report**: Summary plus individual slot breakdown
  - **Month-to-Date Report**: From the 1st of the selected month through the selected date
  - **Previous-Month Report**: Full calendar month immediately preceding the selected date (handling year and leap-year boundaries)

### Bonus Features
- **Server-Side & Frontend Pagination**: `GET /api/readings?page=1&limit=20` with total record count, total pages, and Previous/Next navigation in the React UI.
- **Monthly Reading Charts**: Responsive Recharts line chart displaying glucose values across the selected month by slot, with tooltips and empty states.
- **Redis Report Caching**: Caches daily, month-to-date, and previous-month reports per user and date range, automatically invalidating on reading create/update/delete, and falling back gracefully to PostgreSQL if Redis is unavailable.
- **BullMQ Background Reminder Worker**: Standalone worker scheduling a daily reminder job that identifies patients with fewer than 4 readings for the day and logs reminder records (no medical advice is sent), with Redis-backed per-date deduplication and configurable cron/timezone.
- **Doctor Role & Patient Assignment**: Role-based access (`patient` vs `doctor`) with a `doctor_patients` assignment table so doctors can only view reports for patients explicitly assigned to them.
- **Docker & Docker Compose**: Containerized PostgreSQL, Redis, Backend API, BullMQ Worker, and Nginx-served React Frontend.
- **Automated Frontend & Backend Tests**: Integration tests for the Express API + Redis + BullMQ + PostgreSQL, and React Testing Library component tests for the reading form and chart.

---

## 3. Technology Stack

- **Frontend**: React 19, React Router 7, Vite 7, Axios, Recharts 3, CSS3
- **Backend**: Node.js 22, Express 5, JSON Web Tokens (`jsonwebtoken`), `bcrypt`
- **Database**: PostgreSQL 16+ (using `DATE` columns, foreign keys, `CHECK` constraints, and unique indexes)
- **Cache & Queue**: Redis 7+, `ioredis`, `bullmq`
- **Testing**: Vitest, Supertest, React Testing Library, `@testing-library/user-event`, `jsdom`
- **Containers**: Docker, Docker Compose, Nginx

---

## 4. Architecture Overview & Technical Decisions

- **Layered Backend**: `routes` -> `controllers` (thin HTTP parsing) -> `services` (business rules, transactions, cache invalidation) -> `models` (parameterized `pg` SQL queries).
- **Timezone-Safe Date Storage**: Reading dates are stored in PostgreSQL as `DATE` (`YYYY-MM-DD`) and `pg.types.setTypeParser(1082, (v) => v)` returns plain `YYYY-MM-DD` strings so timezone conversions never shift a reading onto the wrong day.
- **PostgreSQL as Source of Truth**: Redis is strictly a read-through cache for reports and a coordination store for BullMQ. If Redis goes down, report endpoints log a warning and query PostgreSQL directly.
- **Concurrency Safety**: Creating or updating a reading wraps checks inside a PostgreSQL transaction that locks the user's row (`SELECT id FROM users WHERE id = $1 FOR UPDATE`) alongside a unique `(user_id, date, slot)` constraint.
- **Role Security**: New registrations always receive `role = 'patient'` from the database default; role assignment is never accepted from client payloads. Doctor endpoints verify `requireRole('doctor')` and check `doctor_patients` membership on every request.

---

## 5. Folder Structure

```text
sweety-glucose-tracker/
  client/
    src/
      components/    # Reusable UI (AppLayout, ReadingForm, MonthlyChart, Pagination, Modal, etc.)
      context/       # AuthContext provider
      hooks/         # useAsyncAction hook
      pages/         # Dashboard, Readings, Reports, DoctorDashboard, DoctorPatient, Login, Register, NotFound
      services/      # Axios API client and service modules
      tests/         # Vitest + React Testing Library test suites
      utils/         # Formatting, slot labels, date helpers
    Dockerfile       # Multi-stage Vite build + Nginx server
    nginx.conf       # SPA routing + /api proxy to backend
    vite.config.js
  server/
    migrations/      # SQL migrations (001_init.sql, 002_doctor_role.sql)
    seeds/           # Demo patient, demo doctor, assignment, and sample readings
    src/
      config/        # Env validation, PostgreSQL pool, Redis client & cache helpers
      controllers/   # Express route handlers
      db/            # Advisory-locked SQL migration runner
      jobs/          # BullMQ daily reminder job, worker, and one-off CLI runner
      middleware/    # JWT authentication, role guard, error handler, 404 handler
      models/        # Parameterized SQL queries
      routes/        # Auth, readings, reports, doctor routers
      services/      # Business logic, transactions, report caching
      utils/         # ApiError, asyncHandler, dateUtils, slots, JWT helpers
      validators/    # Request body and query validators
      app.js
      server.js
    tests/           # Vitest + Supertest integration tests
    Dockerfile
    vitest.config.js
  .env.example
  .gitignore
  docker-compose.yml
  package.json
  README.md
```

---

## 6. Prerequisites

For **local development (without Docker)**:
- **Node.js** v20+ (v22 recommended)
- **npm** v9+
- **PostgreSQL** v14+
- **Redis** v6+ (optional for the API, required for report caching and the BullMQ reminder worker)

For **Docker setup**:
- **Docker** & **Docker Compose** v2+

---

## 7. Local Installation Instructions

1. Navigate to the repository directory:
   ```bash
   cd sweety-glucose-tracker
   ```
2. Install dependencies for both backend and frontend:
   ```bash
   npm run install:all
   ```

---

## 8. PostgreSQL Setup

Create the development and isolated test databases in PostgreSQL (`psql`):

```sql
CREATE USER sweety_user WITH PASSWORD 'sweety_password';
CREATE DATABASE sweety OWNER sweety_user;
CREATE DATABASE sweety_test OWNER sweety_user;
```

*(Adjust usernames/passwords to match your local setup.)*

---

## 9. Environment Configuration

1. Copy `.env.example` to `server/.env`:
   ```bash
   cp .env.example server/.env
   ```
2. Update `server/.env` with your PostgreSQL, Redis, and JWT values:
   ```env
   PORT=5000
   NODE_ENV=development
   DATABASE_URL=postgresql://sweety_user:sweety_password@localhost:5432/sweety
   TEST_DATABASE_URL=postgresql://sweety_user:sweety_password@localhost:5432/sweety_test
   JWT_SECRET=replace-this-with-a-long-random-secret
   JWT_EXPIRES_IN=7d
   BCRYPT_ROUNDS=10
   CLIENT_URL=http://localhost:5173
   REDIS_URL=redis://localhost:6379
   REPORT_CACHE_ENABLED=true
   REPORT_CACHE_TTL_SECONDS=300
   REMINDER_CRON=0 20 * * *
   REMINDER_TIMEZONE=Asia/Kolkata
   REMINDER_QUEUE_NAME=sweety-daily-reminders
   ```

Note: `.env` files are ignored by `.gitignore` and should never be committed.

---

## 10. Backend Startup

Start the Express API in watch mode (runs on `http://localhost:5000`):

```bash
npm run dev:server
```

Or in production mode:

```bash
npm --prefix server start
```

---

## 11. Frontend Startup

Start the Vite development server (runs on `http://localhost:5173` and proxies `/api` to `http://localhost:5000`):

```bash
npm run dev:client
```

To build the frontend for production:

```bash
npm run build
```

---

## 12. Database Migration Commands

Apply all pending SQL migrations (`001_init.sql`, `002_doctor_role.sql`) tracked in `schema_migrations`:

```bash
npm run migrate
```

*(The test runner also applies migrations automatically to `TEST_DATABASE_URL` before running tests.)*

---

## 13. Seed Commands

Seed the demo patient, demo doctor, doctor-patient assignment, and sample readings:

```bash
npm run seed
```

---

## 14. Demo Credentials

| Role | Email | Password | Notes |
|---|---|---|---|
| **Patient** | `demo@sweety.com` | `Demo@123` | Seeded with 19 readings across today, recent days, and last month |
| **Doctor** | `doctor@sweety.com` | `Doctor@123` | Assigned to `demo@sweety.com` |

---

## 15. API Documentation

All protected routes require `Authorization: Bearer <token>`.

### Health Check
- `GET /api/health` -> `200 { "status": "ok" }`

### Authentication
- `POST /api/auth/register` — Register a patient (`name`, `email`, `password`) -> `201 { message, user, token }`
- `POST /api/auth/login` — Log in (`email`, `password`) -> `200 { message, user, token }`
- `GET /api/auth/me` — Get authenticated user profile -> `200 { user }`

### Readings (Authenticated)
- `POST /api/readings` — Create reading (`date`, `slot`, `value`) -> `201 { message, reading }`
- `GET /api/readings` — List user's readings with pagination and optional filters (`page=1`, `limit=20`, `date`, `from`, `to`) -> `200 { readings, pagination }`
- `GET /api/readings/:id` — Get single reading -> `200 { reading }`
- `PUT /api/readings/:id` — Update reading (`date`, `slot`, `value`) -> `200 { message, reading }`
- `DELETE /api/readings/:id` — Delete reading -> `200 { message }`

### Reports (Authenticated)
- `GET /api/reports/daily?date=YYYY-MM-DD` — Daily summary & readings
- `GET /api/reports/month-to-date?date=YYYY-MM-DD` — 1st of month through `date`
- `GET /api/reports/previous-month?date=YYYY-MM-DD` — Full previous calendar month

### Doctor Endpoints (Authenticated + `role === 'doctor'`)
- `GET /api/doctor/patients` — List patients assigned to the authenticated doctor
- `GET /api/doctor/patients/:patientId` — Get details for an assigned patient
- `GET /api/doctor/patients/:patientId/reports/daily?date=YYYY-MM-DD` — Patient's daily report
- `GET /api/doctor/patients/:patientId/reports/month-to-date?date=YYYY-MM-DD` — Patient's month-to-date report
- `GET /api/doctor/patients/:patientId/reports/previous-month?date=YYYY-MM-DD` — Patient's previous-month report

---

## 16. Docker Setup

`docker-compose.yml` orchestrates five services (`postgres`, `redis`, `backend`, `worker`, and `frontend`):

- **Start all services** (builds images, waits for PostgreSQL & Redis health checks, runs migrations & seed, starts API, BullMQ worker, and Nginx frontend):
  ```bash
  docker compose up --build
  ```
- Access the application:
  - **Frontend UI**: `http://localhost:5173`
  - **Backend API**: `http://localhost:5000/api/health`
- **Stop services**:
  ```bash
  docker compose down
  ```
- **Stop and remove persisted volumes** (resets database and Redis):
  ```bash
  docker compose down -v
  ```

---

## 17. Redis Configuration

Redis is configured via `REDIS_URL`, `REPORT_CACHE_ENABLED`, and `REPORT_CACHE_TTL_SECONDS` (default `300` seconds).

- Cache keys follow the pattern:
  `sweety:reports:user:<userId>:<reportType>:<startDate>:<endDate>`
- Creating, updating, or deleting a reading invalidates `sweety:reports:user:<userId>:*` via non-blocking `SCAN` + `DEL`.
- If `REDIS_URL` is empty, `REPORT_CACHE_ENABLED=false`, or Redis is unreachable, reports are computed directly from PostgreSQL without failing requests.

---

## 18. BullMQ Worker Setup

The daily reminder worker (`server/src/jobs/reminderWorker.js`) runs independently from the API server:

- **Start the worker**:
  ```bash
  npm run worker
  ```
- **Run a one-off reminder check immediately** (useful for local demos/testing):
  ```bash
  npm --prefix server run reminder:once
  ```
  Or for a specific date (with `--force` to bypass the per-date Redis deduplication key):
  ```bash
  npm --prefix server run reminder:once -- 2026-12-13 --force
  ```

How it works:
1. Upserts a repeatable BullMQ job scheduler using `REMINDER_CRON` (default `0 20 * * *`) and `REMINDER_TIMEZONE` (default `Asia/Kolkata`).
2. Queries PostgreSQL for patients with fewer than 4 readings on the target calendar date.
3. Logs reminder status for each eligible patient (no medical advice is generated or sent).
4. Records `sweety:reminders:processed:<YYYY-MM-DD>` in Redis (48-hour TTL) and uses a short Redis lock key so duplicate runs on the same date are skipped safely.

---

## 19. Doctor Role Explanation

- Users have a `role` column (`'patient'` or `'doctor'`), defaulting to `'patient'`.
- Public registration (`POST /api/auth/register`) ignores any `role` field in the request body and always creates a `'patient'`.
- The `doctor_patients` join table links `doctor_id` to `patient_id`.
- `requireRole('doctor')` blocks patients from `/api/doctor/*` with HTTP `403`.
- Every doctor patient/report endpoint verifies the assignment in `doctor_patients` before querying reports, returning HTTP `404` for unassigned or non-existent patient IDs.

---

## 20. Backend Test Commands

Run the Vitest + Supertest suite against `TEST_DATABASE_URL`:

```bash
npm test
```

Covers authentication, reading CRUD & validation & concurrency, reports & date boundaries, pagination, Redis caching & fallback, BullMQ reminder job, and doctor authorization.

---

## 21. Frontend Test Commands

Run the Vitest + React Testing Library suite:

```bash
npm run test:client
```

Covers `ReadingForm` (rendering, empty/min/max/decimal/future-date validation, slot & date selection, loading/disabled states, API error display, editing) and `MonthlyChart` (chronological multi-slot grouping and empty state).

---

## 22. Assumptions

1. **Dates**: Stored as SQL `DATE` (`YYYY-MM-DD`) without timezones so measurements always stay on the user's chosen calendar date.
2. **Slots**: Restricted to `morning`, `after_breakfast`, `after_lunch`, and `after_dinner` via application validators and PostgreSQL `CHECK` + `UNIQUE (user_id, date, slot)` constraints.
3. **Doctor Onboarding**: Doctor accounts and doctor-patient assignments are provisioned via database seed/admin migration rather than public self-registration, preventing privilege escalation.

---

## 23. Future Improvements

- Export patient reports as CSV or PDF for clinical visits.
- Add configurable target glucose thresholds and out-of-range highlights.
- Add email or push notification delivery adapters to the BullMQ reminder worker.
- Add an admin interface for managing doctor-patient assignments.
