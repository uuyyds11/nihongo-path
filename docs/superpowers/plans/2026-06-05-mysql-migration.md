# MySQL Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the local SQLite data layer with a MySQL-backed Next.js full-stack data layer.

**Architecture:** Keep the existing Next.js App Router frontend and API routes. Replace `node:sqlite` with a small async MySQL repository layer using `mysql2/promise`, seed the database on startup, and update all API/data reads to await query helpers.

**Tech Stack:** Next.js 15, React 19, TypeScript, MySQL, `mysql2/promise`, Vitest.

---

### Task 1: Add MySQL Dependency And Environment

**Files:**
- Modify: `package.json`
- Create: `.env.local`

- [x] **Step 1: Add dependency**

Add `"mysql2": "^3.11.5"` to `dependencies`.

- [x] **Step 2: Add local environment**

Create `.env.local`:

```env
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=nihongo_path
```

### Task 2: Replace SQLite Client With MySQL Pool

**Files:**
- Modify: `lib/db/client.ts`

- [x] **Step 1: Implement async MySQL helpers**

Export `getDb()`, `queryRows()`, `queryOne()`, `execute()`, and `ensureDatabaseReady()`. Use a server-global pool, connect without a selected database to create `nihongo_path`, then create a database-bound pool.

### Task 3: Convert Schema And Seed

**Files:**
- Modify: `lib/db/schema.ts`
- Modify: `lib/db/seed.ts`

- [x] **Step 1: Convert schema**

Use MySQL table syntax with `VARCHAR`, `INT`, `LONGTEXT`, and `UNIQUE KEY`.

- [x] **Step 2: Convert seed**

Use async `execute()` calls with `INSERT IGNORE`.

### Task 4: Update Data Reads

**Files:**
- Modify: `lib/app-data.ts`

- [x] **Step 1: Await MySQL reads**

Replace SQLite `prepare().all()` calls with `await queryRows<T>()`; keep the returned dashboard/review shape unchanged.

### Task 5: Update API Writes

**Files:**
- Modify: `app/api/daily/complete/route.ts`
- Modify: `app/api/practice/kana/route.ts`
- Modify: `app/api/practice/kana-mode/route.ts`
- Modify: `app/api/practice/pronunciation/route.ts`

- [x] **Step 1: Await MySQL operations**

Replace synchronous `prepare().get()` and `prepare().run()` with `await queryOne<T>()` and `await execute()`.

- [x] **Step 2: Use MySQL upserts**

Use `ON DUPLICATE KEY UPDATE` for all existing SQLite conflict updates.

### Task 6: Verify

**Files:**
- Modify: `vitest.config.ts` only if needed

- [x] **Step 1: Run unit tests**

Run Vitest through the bundled Node runtime. Expected: all existing unit tests pass.

- [x] **Step 2: Run production build**

Run `next build` through the bundled Node runtime. Expected: production build completes.

- [x] **Step 3: Smoke-check MySQL**

Run a small Node script that imports the DB client, initializes schema/seed, and verifies the `users` and `lesson_items` tables have rows.
