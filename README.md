# CRM Enterprise Edition

A full-stack, production-ready Customer Relationship Management platform built with
FastAPI (Python) and React (TypeScript).

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend API** | FastAPI 0.11, Python 3.12, SQLAlchemy 2 (async), Alembic |
| **Database** | PostgreSQL 16 |
| **File Storage** | MinIO (S3-compatible) |
| **PDF Generation** | Gotenberg (Chromium-based HTML→PDF) |
| **Background Tasks** | TaskIQ + Redis |
| **Email** | aiosmtplib (SMTP) + Gmail/Outlook OAuth2 |
| **Frontend** | React 19, TypeScript, Vite, TanStack Query v5, Tailwind CSS |
| **Observability** | Sentry, Jaeger / OpenTelemetry |
| **Auth** | JWT access tokens + rotating HttpOnly refresh cookies, 2FA (TOTP) |

---

## Modules

| Module | Features |
|---|---|
| **Leads** | Full CRUD, kanban board, status pipeline, bulk assign/delete, merge, score, date filters |
| **Customers** | Full CRUD, tagging, company linking, primary contact |
| **Contacts** | Company-linked contacts, primary flag |
| **Companies** | Full CRUD, deal + contact relationships, detail page |
| **Deals** | Kanban + list view, stage pipeline, won/lost with reason, rotting indicator |
| **Tasks** | CRUD, subtasks, status tracking, SLA |
| **Tickets** | Support lifecycle, SLA tracking, canned responses, priority |
| **Quotations** | Line items, PDF generation, customer acceptance link, Accept/Decline email buttons |
| **Invoices** | Line items, partial payments, recurring invoices, PDF generation |
| **Products** | Catalog with unit price and tax rate |
| **Emails** | Template management (14 templates), connected accounts (Gmail/Outlook OAuth), send with PDF attachment |
| **Automations** | 15 trigger types, Send Email + Notify User actions, execution history, dead-letter queue |
| **Import/Export** | CSV + Excel import with field mapping, export to CSV, async job processing |
| **Reports** | Dashboard KPIs, sales pipeline, leads funnel, finance, support metrics |
| **Settings** | Company, SMTP, API keys, branding, tax rate, integrations |
| **Users & Roles** | RBAC, role permissions matrix, field-level permissions, invitations, login history |
| **Notifications** | Real-time bell, sidebar badge, mark read/all-read, type filtering |
| **Activities** | Timeline per entity, log call/email/meeting/note |
| **Scheduled Reports** | Cron-based report scheduling |
| **Audit Log** | All write operations logged |
| **Global Search** | Leads, customers, deals, invoices, tickets |

---

## Getting Started

### Prerequisites

- Docker + Docker Compose
- Node.js 20+ (for local frontend dev)

### 1. Clone & configure

```bash
git clone <repo-url>
cd backend
cp .env.example .env
# Edit .env — set MINIO_PUBLIC_ENDPOINT to your host IP/domain
```

### 2. Start all services

```bash
cd backend
docker compose up -d
```

This starts: PostgreSQL, Redis, MinIO, Gotenberg, Jaeger, the FastAPI backend, and the TaskIQ worker.

### 3. Run frontend (development)

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### 4. Default credentials

After first run, seed a tenant and admin user:

```bash
docker exec crm_backend python -c "
from app.db.session import AsyncSessionLocal
# see scripts/README.md for seeding instructions
"
```

---

## Environment Variables (backend `.env`)

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql+asyncpg://user:pass@localhost/crm_db` |
| `REDIS_URL` | Redis connection string | `redis://redis:6379/0` |
| `MINIO_ENDPOINT` | MinIO internal host (Docker) | `minio:9000` |
| `MINIO_PUBLIC_ENDPOINT` | MinIO public URL (for presigned URLs) | `http://localhost:9000` |
| `MINIO_ACCESS_KEY` | MinIO access key | `minioadmin` |
| `MINIO_SECRET_KEY` | MinIO secret key | `minioadmin` |
| `SECRET_KEY` | JWT signing key (32+ chars) | `your-secret-key` |
| `SMTP_HOST` | SMTP server host | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_USER` | SMTP username | `you@gmail.com` |
| `SMTP_PASSWORD` | SMTP password / app password | `xxxx xxxx xxxx xxxx` |
| `SMTP_FROM_EMAIL` | From address | `you@gmail.com` |
| `GOTENBERG_URL` | Gotenberg PDF service | `http://gotenberg:3000` |
| `SENTRY_DSN` | Sentry error tracking (optional) | `https://...@sentry.io/...` |

---

## Running Tests

```bash
# All backend tests (118 tests, ~4 min)
cd backend
docker exec crm_backend python -m pytest tests/ -v

# Specific test file
docker exec crm_backend python -m pytest tests/test_finance.py -v

# Frontend TypeScript check
cd frontend
npm run build  # or: npx tsc --noEmit --skipLibCheck
```

**Current test results**: 118 passed, 1 skipped (intentional concurrency skip), 0 failed.

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Browser                          │
│              React + TanStack Query                 │
└────────────────────┬────────────────────────────────┘
                     │ HTTP / WebSocket
┌────────────────────▼────────────────────────────────┐
│              FastAPI (Uvicorn, 2 workers)           │
│  ┌──────────┐  ┌──────────┐  ┌─────────────────┐  │
│  │   Auth   │  │  API v1  │  │  Background     │  │
│  │  JWT+2FA │  │ 32 routers│  │  TaskIQ+Redis  │  │
│  └──────────┘  └──────────┘  └─────────────────┘  │
└─────┬──────────────┬──────────────┬────────────────┘
      │              │              │
┌─────▼─────┐  ┌─────▼─────┐  ┌────▼──────┐
│PostgreSQL │  │   MinIO   │  │Gotenberg  │
│  (data)   │  │  (files)  │  │  (PDFs)   │
└───────────┘  └───────────┘  └───────────┘
```

---

## Key Design Decisions

- **Optimistic locking** on all mutable entities (version field + 409 on conflict)
- **Tenant isolation** — every query filtered by `tenant_id`
- **Soft deletes** — records marked `is_deleted=True`, never physically removed
- **Presigned MinIO URLs** — files uploaded/downloaded directly from browser; backend only issues signed URLs
- **Fresh DB sessions for background triggers** — automation triggers use their own `AsyncSession` to avoid asyncpg "operation in progress" errors during concurrent requests
- **Direct asyncio.create_task for background work** — bypasses TaskIQ broker (which had task-registration timing issues) in favour of running directly in the API event loop

---

## Project Structure

```
.
├── backend/
│   ├── app/
│   │   ├── api/v1/          # 32 FastAPI routers
│   │   ├── core/            # Config, security, MinIO client, rate limiting
│   │   ├── db/              # Repository pattern, session, base model
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   ├── services/        # Business logic (35 service modules)
│   │   └── tasks/           # Background tasks (email, import, automation)
│   ├── alembic/versions/    # 33 database migrations
│   ├── tests/               # 119 tests across 14 test files
│   └── docker-compose.yml
│
└── frontend/
    └── src/
        ├── api/             # Axios API clients
        ├── components/      # UI components + layout
        ├── data/            # Static data (email templates)
        ├── hooks/           # TanStack Query hooks
        ├── lib/             # Config (automation triggers, permissions)
        ├── pages/           # Route pages
        ├── router/          # React Router config
        ├── stores/          # Zustand state (auth, theme)
        └── types/           # TypeScript interfaces
```

---

## License

Proprietary — All rights reserved.
