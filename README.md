# Healthcare Appointment Scheduling Platform

An enterprise-grade, multi-tenant scheduling platform built for modern hospitals and healthcare providers. It features a high-performance scheduling engine, walk-in queue management, automatic waitlist promotion, and Google/Outlook Calendar integration abstractions.

---

## Technical Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Lucide Icons, React Router
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Cache & Message Queue**: Redis with BullMQ
- **Logging**: Winston/Pino structured logging
- **Containerization**: Docker, Docker Compose

---

## Technical Architecture Overview

The system is engineered using **Clean Architecture** principles and domain-driven design boundaries to ensure loose coupling, high testability, and strict separation of concerns.

```mermaid
graph TD
  subgraph Interface Layer [Interface Layer: Controllers / Middlewares / Routes]
    A[Express Routes] --> B[Zod Validators]
    B --> C[Controllers]
  end
  
  subgraph Application Layer [Application Layer: Use Cases / Services]
    C --> D[Authentication Service]
    C --> E[Appointment Service]
    C --> F[Queue Service]
    E --> G[Repositories Interfaces]
    F --> G
  end

  subgraph Infrastructure Layer [Infrastructure Layer: DB / Cache / Queues]
    G --> H[Prisma Repositories]
    H --> I[PostgreSQL DB]
    E --> J[BullMQ Job Queues]
    J --> K[Redis Cache]
  end

  subgraph Domain Layer [Domain Layer: Entities / Core Rules]
    E --> L[Slot Generation Algorithm]
    E --> M[Domain Events Dispatcher]
  end
```

### Monorepo Structure

```
├── backend/
│   ├── prisma/             # Schema files & database seeders
│   ├── src/
│   │   ├── domain/         # Pure business logic: events, core slot generators
│   │   ├── application/    # Services interfaces & repository abstractions
│   │   ├── infrastructure/ # DB clients, redis connectors, background workers
│   │   └── interface/      # Express routes, controllers, and middlewares
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/     # UI elements: interactive calendars, command palettes
│   │   ├── pages/          # Consoles: receptionist queue, doctor clinical panel, etc.
│   │   └── App.tsx         # Routing & state distribution
│   └── tsconfig.json
```

---

## Key Enterprise Design Patterns

### 1. Concurrency Controls & Double-Booking Protection
To prevent race conditions during high-volume appointment bookings (double-booking the same doctor slot), the system executes conflict checks inside a **strict database transaction block**:
1. Checks for concurrent appointment overlaps using a time-boundary query (`startTime < requestedEndTime` AND `endTime > requestedStartTime`).
2. Validates the request against doctor availability templates, lunch breaks, and holidays.
3. Automatically increments the doctor's profile `version` column. If two threads request booking simultaneously, the first to complete increments the version, forcing the second thread to rollback due to **Optimistic Concurrency Control (OCC)** version-mismatch exceptions.

### 2. Priority Queue Preemption Algorithm
Check-ins and walk-ins are queued dynamically for the daily session:
- Standard check-ins are given sequential token numbers starting at `101`.
- Estimated wait times are recalculated on-the-fly when new patients check in or transition statuses (`WAITING` -> `CALLING` -> `IN_CONSULTATION` -> `COMPLETED`).
- The preemption formula sorts patients by priority: `EMERGENCY` (Weight 3) > `PRIORITY` (Weight 2) > `NORMAL` (Weight 1). Emergency patients immediately preempt others and are pushed to index `0` (estimated wait = `0` mins), pushing normal check-ins back in line by `15` minutes per position shift.

### 3. Asynchronous Operations via BullMQ
Fast HTTP response times are guaranteed by pushing slow network tasks (email notifications, SMS, external Google/Outlook Calendar synchronizations) to Redis-backed BullMQ queues:
- **`notification-jobs`**: Dispatches confirmation and delay notifications.
- **`calendar-sync-jobs`**: Updates third-party schedule feeds.
- **`waitlist-promotion-jobs`**: Triggered automatically when an appointment is cancelled. It scans the waitlist, selects the highest priority matching candidate, holds the slot under a `PENDING` booking, and notifies them to confirm.

---

## Local Setup Instructions

This project requires **PostgreSQL** and **Redis** to run.

### 1. Database & Cache Services Setup

#### Option A: Docker (Recommended)
If you have Docker installed, simply run the following command in the root directory:
```bash
docker compose up -d
```
This spins up PostgreSQL on port `5432` and Redis on port `6379` with health checks.

#### Option B: Native Installation
If you do not have Docker, ensure you have PostgreSQL and Redis installed and running on your system:
- **PostgreSQL**: Running on port `5432`, database: `healthcare_scheduling`, user: `postgres`, password: `postgres`.
- **Redis**: Running on port `6379`.

---

### 2. Install Dependencies

Install all monorepo dependencies by running the following command in the root directory:
```bash
npm run install:all
```

---

### 3. Database Initialization & Seeding

Navigate to the `backend/` folder and run the migration and seeding scripts:
```bash
cd backend
npx prisma generate
npx prisma db push
npm run prisma:seed
```

---

### 4. Running the Application

To run both the backend API server and Vite frontend dev server concurrently, run the following command in the root directory:
```bash
npm run dev
```

- **Backend API**: `http://localhost:5000`
- **Vite Frontend**: `http://localhost:3000`
- **API Health Check**: `http://localhost:5000/health`
- **Seeded Login Credentials**:
  - **Super Admin**: `superadmin@quantforgehealth.com` / `Password123!`
  - **Hospital Admin**: `admin@stjude.org` / `Password123!`
  - **Receptionist**: `reception@stjude.org` / `Password123!`
  - **Doctor**: `house@stjude.org` / `Password123!`
  - **Patient**: `john.doe@gmail.com` / `Password123!`

---

## Verification & Testing Scripts

We have provided offline, database-decoupled unit and integration test scripts to verify core system functionality:
- **Authentication**: `npm run test:auth` (Verifies token rotations, JTI Claims, RBAC role-guarding, and tenant isolation).
- **Queueing & Events**: `npm run test:queue` (Verifies token generation, preemption wait sorting, and cancellation event dispatches).
