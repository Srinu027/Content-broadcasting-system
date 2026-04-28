# Content Broadcasting System

A **production-ready Content Broadcasting System** built for educational environments. Teachers upload subject-based content (images), a Principal reviews and approves/rejects submissions, and students can access live, rotating content through public API endpoints. The system features deterministic wall-clock-based content rotation, JWT authentication with role-based access control, Redis caching, and full Docker containerization with PostgreSQL.

---

## Tech Stack

| Technology | Purpose |
|-----------|---------|
| **Node.js 20** | Runtime |
| **Express.js** | Web framework |
| **PostgreSQL 16** | Primary database |
| **JWT (jsonwebtoken)** | Authentication |
| **bcrypt** | Password hashing |
| **Multer** | File upload handling |
| **express-validator** | Input validation |
| **pg (node-postgres)** | Database driver |
| **express-rate-limit** | Rate limiting |
| **ioredis** | Redis caching (bonus) |
| **Docker + docker-compose** | Containerization |
| **Helmet** | Security headers |
| **Morgan** | HTTP request logging |

---

## Setup Instructions

### Prerequisites
- **Docker** and **Docker Compose** installed
- **Git** installed

### Quick Start

```bash
# Clone the repository
git clone <repo-url>
cd content-broadcasting-system

# Copy environment file
cp .env.example .env

# Start all services with Docker
docker-compose up --build

# App runs at:       http://localhost:3000
# PostgreSQL at:     localhost:5432
# Redis at:          localhost:6379
```

### Local Development (without Docker)

```bash
# Install dependencies
npm install

# Copy and configure environment
cp .env.example .env
# Edit .env with your local PostgreSQL and Redis connection details

# Run database migrations manually
psql -U postgres -d content_broadcasting -f src/db/migrations/001_init.sql
psql -U postgres -d content_broadcasting -f src/db/seeds/seed.sql

# Start the dev server
npm run dev
```

---

## Seeded Credentials

All demo users are created automatically when the database initializes:

| Role | Email | Password |
|------|-------|----------|
| Principal | principal@school.com | password123 |
| Teacher 1 | teacher1@school.com | password123 |
| Teacher 2 | teacher2@school.com | password123 |

---

## API Documentation

### Authentication Routes (`/api/auth`)

| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| POST | `/api/auth/register` | Public | `{ name, email, password, role }` | Register a new user |
| POST | `/api/auth/login` | Public | `{ email, password }` | Login and receive JWT |
| GET | `/api/auth/me` | Private (any) | — | Get current user profile |

### Content Routes (`/api/content`)

| Method | Endpoint | Auth | Body/Query | Description |
|--------|----------|------|------------|-------------|
| POST | `/api/content/upload` | Teacher | `multipart/form-data: file, title, subject, description?, start_time?, end_time?, rotation_duration?` | Upload content with image |
| GET | `/api/content/my` | Teacher | `?status=&subject=&page=&limit=` | Get teacher's own content |
| GET | `/api/content/:id` | Teacher (own) / Principal | — | Get single content item |
| DELETE | `/api/content/:id` | Teacher (own) | — | Delete own pending content |
| GET | `/api/content` | Principal | `?page=&limit=&status=&subject=&teacher_id=` | All content, paginated |

### Approval Routes (`/api/approval`)

| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| GET | `/api/approval/all` | Principal | `?status=&subject=&page=&limit=` | Get all content |
| GET | `/api/approval/pending` | Principal | `?page=&limit=` | Get pending content |
| PUT | `/api/approval/:id/approve` | Principal | — | Approve content |
| PUT | `/api/approval/:id/reject` | Principal | `{ reason }` | Reject with reason |

### Public Broadcast Routes (`/content`)

| Method | Endpoint | Auth | Query | Description |
|--------|----------|------|-------|-------------|
| GET | `/content/live/:teacherId` | **Public** | `?subject=maths` | Get active live content |

### Analytics Routes (`/api/analytics`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/analytics/subjects` | Principal | Subject-wise analytics |

### Utility Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | API info |
| GET | `/health` | Health check |

---

## Scheduling / Rotation Logic

The system uses a **deterministic, wall-clock-based rotation algorithm** — no cron jobs or background workers required.

### How It Works

1. **Each teacher-subject pair** maintains its own independent rotation cycle
2. When a student requests live content, the server computes which content is active **right now** using the current time
3. Content items rotate based on their `rotation_duration` (in minutes)

### Algorithm

```
For each subject group:
  1. Filter: approved content where NOW() is between start_time and end_time
  2. Sort by rotation_order ASC, then created_at ASC
  3. total_cycle = sum of all rotation_duration values
  4. epoch = earliest start_time in the group (anchor point)
  5. elapsed = (NOW - epoch) in minutes
  6. position = elapsed % total_cycle (modulo loops the cycle)
  7. Walk through items, accumulating durations, to find which item
     "owns" the current position
```

### Example

```
Teacher1, Maths, window: 09:00 — 17:00
  Content A: 5 min, order 0
  Content B: 5 min, order 1
  Content C: 10 min, order 2
  Total cycle = 20 minutes

  09:03 → position=3  → A (range 0-5)
  09:07 → position=7  → B (range 5-10)
  09:15 → position=15 → C (range 10-20)
  09:22 → position=2  → A again (22%20=2)
```

---

## Edge Cases Handled

| Scenario | Behavior |
|----------|----------|
| No approved content | Returns `{ activeContent: [] }` |
| Approved but no start/end times | Content is skipped (not active) |
| Time outside active window | Content is skipped |
| Invalid teacher ID | Returns empty (no 404 error) |
| Invalid subject filter | Returns empty (no error) |
| Single content item | Always displayed (no rotation) |
| Duplicate approval | Returns 409 Conflict |
| Missing rejection reason | Returns 400 Bad Request |

---

## Assumptions Made

1. **Subjects are free-form strings** — no predefined enum. Teachers can create any subject.
2. **One principal can exist** — the system doesn't restrict multiple principals, but assumes a single-school context.
3. **File uploads are images only** — JPEG, PNG, GIF. Max 10MB per file.
4. **Content must have start/end times to appear in live broadcast** — approval alone doesn't make content live.
5. **Rotation is based on the first content's start_time as epoch** — all items in a subject group share the same anchor.
6. **Teachers can only delete pending content** — once approved/rejected, content is immutable.
7. **BCrypt hash cost is 10 rounds** — suitable for production use.

---

## Bonus Features Implemented

- ✅ **Redis Caching** — Live broadcast endpoint caches results for 60 seconds with automatic invalidation on approval/rejection
- ✅ **Subject Analytics** — Principal can view subject-wise content statistics
- ✅ **Pagination** — All list endpoints support `?page=&limit=` query parameters
- ✅ **Rate Limiting** — Broadcast endpoint (100 req/15min) and auth endpoints (20 req/15min)
- ✅ **Security Headers** — Helmet middleware for XSS, HSTS, etc.
- ✅ **Graceful Shutdown** — SIGTERM handling with connection pool cleanup
- ✅ **Health Check** — `/health` endpoint for load balancer integration
- ✅ **Request Logging** — Morgan HTTP logger (dev mode in development, combined in production)

---

## Project Structure

```
content-broadcasting-system/
├── docker-compose.yml          # Docker services (app, PostgreSQL, Redis)
├── Dockerfile                  # Node.js production image
├── .env.example                # Environment variable template
├── .gitignore
├── architecture-notes.txt      # Detailed architecture documentation
├── README.md                   # This file
├── package.json
└── src/
    ├── app.js                  # Express app configuration
    ├── server.js               # Server entry point
    ├── config/
    │   ├── db.js               # PostgreSQL connection pool
    │   └── redis.js            # Redis client (graceful fallback)
    ├── controllers/
    │   ├── auth.controller.js
    │   ├── content.controller.js
    │   ├── approval.controller.js
    │   └── broadcast.controller.js
    ├── routes/
    │   ├── index.js            # Root router
    │   ├── auth.routes.js
    │   ├── content.routes.js
    │   ├── approval.routes.js
    │   └── broadcast.routes.js
    ├── services/
    │   ├── auth.service.js
    │   ├── content.service.js
    │   ├── approval.service.js
    │   ├── scheduling.service.js  # Core rotation algorithm
    │   └── upload.service.js
    ├── middlewares/
    │   ├── auth.middleware.js
    │   ├── rbac.middleware.js
    │   ├── upload.middleware.js
    │   ├── rateLimiter.middleware.js
    │   └── errorHandler.middleware.js
    ├── models/
    │   ├── user.model.js
    │   ├── content.model.js
    │   └── schedule.model.js
    ├── utils/
    │   ├── jwt.utils.js
    │   ├── response.utils.js
    │   └── validators.js
    └── db/
        ├── migrations/
        │   └── 001_init.sql
        └── seeds/
            └── seed.sql
```

---

## License

ISC
