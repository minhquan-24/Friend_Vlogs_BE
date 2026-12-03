# Daily Crew — Backend API (NestJS + PostgreSQL)

Modular monolith REST API for **Daily Crew: Private Daily Photo Challenges**, developed for **Mobile Application Development (CO3043)** at Ho Chi Minh City University of Technology (HCMUT).

---

## 1. Architecture & Modules

The backend exposes a versioned REST API under `/api/v1` using **NestJS**, **TypeScript**, **PostgreSQL**, and **Sequelize**:

```text
src/
├── main.ts                  # Application bootstrap (port 3000, /api/v1)
├── app.module.ts            # Root module wiring
└── modules/
    ├── auth/                # Register, login, rotating refresh-token sessions
    ├── users/               # User profile & display name management
    ├── groups/              # Private crews, 8-char invite codes, membership & roles
    ├── challenges/          # One daily challenge per crew per UTC date & timeline
    ├── posts/               # Photo submission/replacement, Give-to-Get feed, reactions
    ├── storage/             # Authenticated multipart upload & private file streaming
    ├── r2/                  # Optional object-storage adapter (if R2 env vars configured)
    └── common/              # Guards, DTO validation, idempotency & error utilities

sequelize/
├── config/                  # Sequelize CLI database configuration
├── migrations/              # 12 versioned schema migrations
└── seeders/                 # Development seed data
```

---

## 2. Prerequisites

- **Node.js** (v20+ recommended)
- **Yarn Classic (v1)**
- **PostgreSQL** (local instance or Neon PostgreSQL)

---

## 3. Setup & Database Migration

### 3.1 Install Dependencies

```bash
yarn install
```

### 3.2 Configure Environment Variables

Copy `.env.example` to `.env` and fill in your PostgreSQL connection string (`DATABASE_URL` / `DATABASE_URL_POOLED`) and port (`PORT=3000`):

PowerShell:
```powershell
Copy-Item .env.example .env
```

macOS / Linux:
```bash
cp .env.example .env
```

### 3.3 Run Migrations & Seeders

```bash
# Apply all 12 Sequelize migrations
yarn db:migrate

# (Optional) Seed sample data for local development/demo
yarn db:seed
```

---

## 4. Running the Server

```bash
# Development mode (watch)
yarn start:dev

# Production build & run
yarn build
yarn start:prod
```

The API listens at `http://localhost:3000` by default (routes prefixed with `/api/v1`).

---

## 5. Testing & Code Quality

```bash
# Unit tests
yarn test

# End-to-end tests
yarn test:e2e

# Test coverage
yarn test:cov

# Lint & format check
yarn lint
```

---

## 6. Core API Surface (`/api/v1`)

| Domain | Key Endpoints |
| :--- | :--- |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh` |
| **Groups (Crews)** | `GET /groups`, `POST /groups`, `POST /groups/join`, `POST /groups/:groupId/invite/rotate`, `PATCH /groups/:groupId` |
| **Challenges** | `GET /groups/:groupId/challenges/today`, `POST /groups/:groupId/challenges`, `GET /groups/:groupId/timeline` |
| **Posts & Feed** | `POST /groups/:groupId/posts` (multipart + `Idempotency-Key`), `GET /groups/:groupId/posts`, `PUT/DELETE /groups/:groupId/posts/:postId/reaction` |
| **Private Storage** | `GET /storage/files/:fileId/download` (authorized stream; no public static `/uploads/` route) |

---

## 7. Security & Data Integrity Rules

- **Server-Authoritative Identity:** Caller identity is derived strictly from the verified JWT access token, never from request body fields.
- **Give-to-Get & Membership Checks:** Every protected route and image stream verifies active `group_memberships` and today's submission status before returning posts or image bytes.
- **Refresh Token Rotation:** Refresh tokens are stored hashed and rotated per use; token reuse revokes the entire session family.
- **Idempotency & Cleanup:** Write operations support `Idempotency-Key` to prevent duplicate crews/posts on network retries, with compensating cleanup for unreferenced files.
