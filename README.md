# ChallengeU

ChallengeU is a coaching-session booking platform. Coaches publish 30- or 60-minute availability slots, students book and cancel sessions, and the enrollment team controls who may book. Every booking rule is enforced in the backend, and the database itself guarantees the rules that concurrent requests could otherwise break. Each user sees times in their own time zone.

| Role | Can do |
|---|---|
| Student | Browse a coach's week, book a slot (up to 3 upcoming sessions), cancel a session up to 24 h before it starts, see upcoming sessions and history, read notifications. A suspended student can still log in and see their sessions, but cannot book. |
| Coach | Publish availability slots, see their week (booked or free), see upcoming sessions with student names, read notifications. |
| Enrollment staff | Register a student (this also creates their account), suspend or reactivate a student, see the student list. |

## Quick start

**Prerequisites:** Node 24 (see [.nvmrc](.nvmrc)), npm 11, Docker Desktop running.

| Step | Command | What it does |
|---|---|---|
| Install | `npm install` | Installs dependencies and generates the Prisma client. |
| Set up | `npm run setup` | Creates `.env` from [.env.example](.env.example) if it is missing, starts PostgreSQL (dev on :5432, tests on :5433), applies the migrations and seeds the demo data. |
| Run | `npm run dev` | Frontend on http://localhost:4200, API on http://localhost:3000/api (the Vite dev server proxies `/api`). |
| Test | `npm test` | Unit tests of all projects, plus the backend integration tests on a real PostgreSQL. Needs Docker. |

Other scripts:

| Script | What it does |
|---|---|
| `npm run test:unit` | Unit tests only (no database): contracts 11, backend 40, frontend 51. |
| `npm run test:integration` | Starts the test database, then runs the 45 backend integration tests (HTTP + real PostgreSQL). |
| `npm run verify` | Lint, typecheck, unit tests and build for all three projects. |
| `npm run lint` · `npm run typecheck` · `npm run build` | One target for all projects. |
| `npm run db:seed` | Resets the dev database to the demo data. The seed is relative to "now", so rerun it before a demo. |
| `npm run db:migrate` | `prisma migrate dev`: creates and applies a migration after a schema change. |
| `npm run db:reset` | Drops the dev database, reapplies every migration and reseeds. |
| `npm run db:studio` | Opens Prisma Studio on the dev database. |

Single projects: `npx nx test backend`, `npx nx test frontend`, `npx nx test contracts`, `npx nx typecheck backend`, `npx nx serve backend`, and so on.

## Demo accounts

The login page lists these accounts: click one to log in. Every email ends with `@challengeu.test`.

| Account | Role, time zone | What it demonstrates |
|---|---|---|
| Alice Martin, `alice.student@` | Student, America/Toronto | Has 2 upcoming sessions, so she can book exactly one more and then hits the 3-session limit. Her session in about 20 h cannot be cancelled (less than 24 h); the one in about 3 days can. |
| Ben Wong, `ben.student@` | Student, America/Vancouver | One upcoming session with Liam and one cancelled session in his history. |
| Chloe Bernard, `chloe.student@` | Student, Europe/Paris | A past session in her history. |
| David Roy, `david.student@` | Student, America/Toronto, **suspended** | Can log in and see his upcoming session, cannot book (banner and disabled slots). |
| Sophie Tremblay, `sophie.coach@` | Coach, America/Toronto | Coach in the student's zone; Alice's bookings are on her slots. |
| Liam Chen, `liam.coach@` | Coach, America/Vancouver | Coach on the west coast: his slots appear at earlier local times for a Toronto student. |
| Camille Dubois, `camille.coach@` | Coach, Europe/Paris | Coach in Europe: in winter, her 09:00 slot shows as 03:00 for a Toronto student. |
| Emma Gagnon, `emma.enrollment@` | Enrollment staff, America/Toronto | Registers, suspends and reactivates students. |

Each coach has slots on every weekday of the next 14 days at 09:00, 09:30 (30 min), 10:00, 14:00 (60 min) and 15:00 (30 min) in the coach's own zone; consecutive slots are deliberate. Each seeded booking has a confirmation notification for its student.

## Architecture

```
apps/
  backend/     NestJS API: src/modules/<auth|users|enrollment|availability|bookings|notifications>
               test/integration/: HTTP + real-PostgreSQL tests
  frontend/    React app: src/features/<auth|bookings|availability|enrollment|notifications>
libs/shared/contracts/   @challengeu/contracts: zod schemas, DTO types, enums, error codes
prisma/        schema.prisma, migrations/, seed.ts
tools/         ensure-env.mjs
```

**Backend.** A modular monolith: one NestJS module per business capability. A module writes only its own tables and reads other modules' data through their exported service. Inside a module: controller (HTTP and validation only) → service (use case) → repository (Prisma, transactions, locks), with a pure `domain/` folder for the rules and their errors.

```
auth ─────────────► users ◄─────────────── notifications
                      ▲                          ▲  @OnEvent: imports only bookings/booking.events.ts
availability ◄──── bookings ─────────────────────┘  emits booking.created / booking.cancelled after commit
                      │
                      └──► StudentAccessPort ──► EnrollmentStudentAccessAdapter ──► enrollment
```

- Bookings never imports notifications, and reaches enrollment only through `StudentAccessPort`: these are the two areas announced to change next year.
- Enrollment and availability depend on no other business module (their controllers only use the cross-cutting `@Roles` / `@CurrentUser` decorators from auth).
- `common/` holds the clock (`CLOCK`, injected wherever a rule needs "now"), `DomainError` and the global error filter, and the zod validation pipe.

**Frontend.** Each feature folder owns its `api.ts` (through the shared HTTP client), `hooks.ts` (TanStack Query), `pages/` and `components/`, and exports its pages from `index.ts`. Features never import each other: shared code is in `shared/` (api, auth, time, ui) and composition (providers, routes, layout) is in `app/`. The module-boundary lint rule enforces the project tags.

**Contracts.** `@challengeu/contracts` is the single API contract: the backend validates request bodies with its zod schemas, and the frontend uses the same schemas (for example for the registration form) and DTO types. It contains no Nest, Prisma or React import, and lint enforces it.

More detail, including the "book a slot" flow and how the code is meant to evolve: [docs/architecture.md](docs/architecture.md). Decisions and their consequences: [docs/decisions.md](docs/decisions.md).

## Business rules

The backend domain is the single source of truth. The UI only displays backend-computed fields (`isBookable`, `canCancel`, eligibility `canBook` / `reason`) and shows backend errors by code.

| # | Rule | Enforced in | Proved by |
|---|---|---|---|
| 1 | A slot lasts exactly 30 or 60 min and starts in the future | Contract schema → `assertValidNewSlot` in [availability.policy.ts](apps/backend/src/modules/availability/domain/availability.policy.ts) → database CHECK `availability_slots_duration_check` | `availability.policy.spec.ts`, `availability.int-spec.ts` |
| 2 | A coach's slots never overlap; intervals are half-open, so consecutive slots are allowed | `overlaps` in `availability.policy.ts`; overlap query under the coach's row lock in [availability.repository.ts](apps/backend/src/modules/availability/availability.repository.ts) | `availability.policy.spec.ts`, `availability.int-spec.ts`, `concurrency.int-spec.ts` (c) |
| 3 | A booking is one student and one slot; a slot has at most one active booking | UNIQUE `active_slot_id` + CHECK `bookings_active_slot_consistency_check`; P2002 → `SLOT_ALREADY_BOOKED` in [bookings.repository.ts](apps/backend/src/modules/bookings/bookings.repository.ts) | `bookings.int-spec.ts`, `concurrency.int-spec.ts` (a) |
| 4 | A student holds at most 3 upcoming active bookings | `MAX_UPCOMING_BOOKINGS` / `assertWithinUpcomingLimit` in [booking.policy.ts](apps/backend/src/modules/bookings/domain/booking.policy.ts), checked inside the booking transaction after the student's row lock | `booking.policy.spec.ts`, `bookings.int-spec.ts`, `concurrency.int-spec.ts` (b) |
| 5 | Only students with an active enrollment can book; suspended students still log in and see their sessions | `assertCanBook` in `booking.policy.ts`, fed by `StudentAccessPort` | `booking.policy.spec.ts`, `bookings.int-spec.ts`, `book-session-page.spec.tsx` |
| 6 | A student cancels their own active booking only if it starts in 24 h or more (exactly 24 h is allowed) | `canCancel` / `assertCanCancel` in `booking.policy.ts` | `booking.policy.spec.ts` (24 h, and 24 h minus 1 ms), `cancellation.int-spec.ts`, `my-sessions-page.spec.tsx` |
| 7 | Cancelling keeps the row (status `CANCELLED`, `cancelledAt`) and frees the slot | Conditional update `WHERE status = 'ACTIVE'` in `bookings.repository.ts` | `cancellation.int-spec.ts`, `concurrency.int-spec.ts` (d) |
| 8 | Booking and cancelling notify the student and the coach | [booking-notifications.listener.ts](apps/backend/src/modules/notifications/booking-notifications.listener.ts) → `NOTIFICATION_CHANNELS` | `booking-notifications.listener.spec.ts`, `notifications.int-spec.ts` |
| 9 | Instants are stored and exchanged in UTC; display uses the viewer's zone | Contract `IsoDateTimeSchema` (UTC `Z` only), `timestamptz` columns, `toISOString()` in mappers, frontend `shared/time` | `common.spec.ts` (contracts), `week.spec.ts`, `format.spec.ts`, `booking-messages.spec.ts` |

## Concurrency strategy

Every rule that two simultaneous requests could break is enforced by PostgreSQL, not by "check, then insert". A check followed by an insert has a gap in which another request can pass the same check: two students would then both see the slot as free, and both bookings would be stored.

- **One active booking per slot.** `bookings.active_slot_id` equals `slot_id` while the booking is active and is `NULL` once it is cancelled. It has a plain UNIQUE constraint (PostgreSQL treats NULLs as distinct, so any number of cancelled bookings can share a slot), and a CHECK constraint ties it to the status. A partial unique index (`UNIQUE (slot_id) WHERE status = 'ACTIVE'`) cannot be declared in a Prisma 6 schema; a hand-written one would sit outside what Prisma diffs against, and later migrations would treat it as drift. The `active_slot_id` column keeps the constraint visible in `schema.prisma` and typed in the client. The losing insert gets Prisma's P2002, mapped to `409 SLOT_ALREADY_BOOKED`.
- **At most 3 upcoming bookings.** Inside the booking transaction: `SELECT … FROM users WHERE id = <student> FOR UPDATE` first, then the count, then the insert. A student's concurrent bookings therefore run one after the other, and each count sees the previous insert. Other students are not blocked. The default READ COMMITTED isolation is kept.
- **No overlapping slots.** Inside the create-slot transaction: the coach's row is locked with `FOR UPDATE`, then the overlap query runs, then the insert.
- **Double cancel.** The cancellation is a single conditional `UPDATE … WHERE id = … AND status = 'ACTIVE'`; zero rows updated means `409 BOOKING_ALREADY_CANCELLED`.
- Interactive transactions use `{ maxWait: 5000, timeout: 10000 }`. No other service or remote port is called while a lock is held: the enrollment status and the slot are read before the transaction.

The constraints are also a safety net: no code path can store two active bookings on one slot, an inconsistent `active_slot_id`, or a 45-minute slot.

**How it is tested.** [concurrency.int-spec.ts](apps/backend/test/integration/concurrency.int-spec.ts) sends real parallel HTTP requests (`Promise.all`) against a real PostgreSQL, then checks the database state:

| Scenario | Result |
|---|---|
| 10 students book the same slot at the same time | one 201 and nine 409 `SLOT_ALREADY_BOOKED`; exactly 1 active booking in the database |
| A student with 2 upcoming bookings sends 5 bookings on 5 free slots at once | one 201 and four 422 `BOOKING_LIMIT_REACHED`; exactly 3 upcoming active bookings |
| A coach publishes 5 overlapping slots at once | one 201 and four 409 `SLOT_OVERLAP` |
| The same booking is cancelled twice at once | one 200 and one 409 `BOOKING_ALREADY_CANCELLED` |

The file was run 3 times in a row with identical results.

## Time zones

- Instants are stored as `timestamptz` and exchanged as ISO 8601 UTC strings ending in `Z`; the contract rejects offsets such as `+02:00`.
- Each user has an IANA zone (America/Toronto, America/Vancouver or Europe/Paris). The frontend always displays times in the viewer's zone, with date-fns-tz helpers in `shared/time`, and never computes an offset by hand. Notification messages are formatted on the backend in each recipient's zone (`Intl.DateTimeFormat`).
- The week shown in the calendar is Monday 00:00 to the next Monday 00:00 in the viewer's zone, converted to UTC with `fromZonedTime`. A week containing a DST change therefore lasts 167 h or 169 h; tests cover Toronto and Paris spring weeks (167 h).
- A coach enters a local date and time in their own zone, and the frontend converts it to a UTC instant. Local times that do not exist or happen twice around a DST change (near 02:00 in all three zones) cannot be chosen, because the publish form offers 07:00 to 20:00 only. The API accepts only UTC instants, so the backend never interprets a local time.
- Results depend on the IANA time-zone data shipped with Node and the browser. With current data, America/Vancouver is on UTC-7 all year (shown as "PDT" in winter): this is correct, not a bug.

## Authentication

- **Login is passwordless and demo-oriented.** The login page lists the demo accounts (`GET /auth/demo-accounts`) and also accepts a typed email. `POST /auth/login` returns a JWT signed with `JWT_SECRET` (payload `{ sub, role }`, valid 8 hours), and an unknown email gets `401 INVALID_CREDENTIALS`.
- **Global guards.** `AuthGuard` requires a valid Bearer token on every route except those marked `@Public()`, and `RolesGuard` applies `@Roles(...)`. The acting user always comes from the token (`@CurrentUser()`), never from the body or the query.
- **Live checks.** The enrollment status is checked at each booking, so a suspension applies immediately even with a token that is still valid.
- **Frontend.** The token is kept in `localStorage`. A 401 on an authenticated request clears the session and sends the user to `/login`.
- **Why this approach.** The English brief asks for "simple authentication", while the French brief says choosing a user from a list is enough. The login screen is that picker, backed by a real signed token, so the authorisation model (guards, roles, the identity taken from the token) is the one a real login would plug into.

## Assumptions

- "Upcoming" means `startsAt > now`; a booking whose start has passed no longer counts towards the limit and cannot be cancelled.
- A slot starting exactly now counts as in the past, both for publishing and for booking.
- Emails are normalised to lowercase at registration, and login ignores case and surrounding spaces.
- Coaches are notified too, on both booking and cancellation; each message names the other person.
- Slots are immutable once published. A booking keeps a snapshot of its slot's coach, start and end.
- Only students cancel, and only their own bookings. Someone else's booking answers `404 BOOKING_NOT_FOUND`, so its existence is not revealed.
- A suspension does not cancel existing bookings; a suspended student can still cancel their own sessions (the 24 h rule still applies).
- A freed slot can be booked again by anyone, including the student who cancelled it.
- Slot listings take a `[from, to)` range of at most 14 days. Weeks start on Monday.
- A notification failure never fails a booking or a cancellation: it is logged.
- The notification list shows the 50 most recent, newest first.
- The UI is in English.

## Trade-offs and what I chose not to do

- **Notifications are at-most-once.** Events are emitted in-process after the commit, so a crash between the commit and the listener loses the notification. There is no read tracking (`readAt` is never set: no unread counter, no mark-as-read), and only the in-app channel exists.
- **Authentication:** passwordless by email, 8-hour JWT with no refresh or revocation, token in `localStorage`, logout on the client only.
- **Coach tools:** coaches cannot edit or delete slots, or cancel bookings; `/coach/sessions` is read-only. No recurring or batch publishing.
- **Enrollment tools:** staff can only suspend and reactivate, not edit a student. No pagination: the student list is unbounded and notifications are capped at 50.
- **API:** `BookingDto` has no `slotId`.
- **Slot duration errors:** a 45-minute slot returns `400 VALIDATION_FAILED` from the contract schema rather than `422 INVALID_SLOT_DURATION`. The domain check and the database CHECK are deeper defences.
- **Email uniqueness** is case-insensitive in the application only (lowercase normalisation), not in the database (`citext` or a unique index on `lower(email)`).
- **Tests:** no browser end-to-end tests, no frontend test for the 401 redirect, no coverage threshold.
- **Not production-ready:** no CI pipeline, Dockerfile, rate limiting, request logging or monitoring.

## Next steps

In order of value:

1. **Transactional outbox for booking events:** write the event in the booking transaction and deliver it from a relay. This makes notifications at-least-once and is the prerequisite for several instances and for handing notifications to the communications team.
2. **CI and end-to-end tests:** a pipeline running `npm run verify` and the integration tests, plus a few Playwright scenarios (book, cancel, suspended student), a 401-redirect test and a coverage threshold.
3. **Real authentication:** SSO/OIDC or passwords, short-lived access token with refresh in an httpOnly cookie, server-side revocation.
4. **Coach tools:** delete an unbooked slot, cancel a booking with a notification to the student, publish recurring slots.
5. **Notification read tracking:** mark as read, unread counter in the header.
6. **Database-level email uniqueness:** `citext` or a unique index on `lower(email)`.
7. **Small API gaps:** `slotId` in `BookingDto`; pagination for students and notifications; editing a student.
8. **FR/EN internationalisation** with react-i18next. Error messages are already centralised per code in [error-messages.ts](apps/frontend/src/shared/api/error-messages.ts).
9. **Production readiness:** Dockerfile, rate limiting on login, structured request logging, monitoring.

## Technical choices beyond the required stack

- **Nx 24 integrated monorepo** with TypeScript path aliases: one install, one lint and test pipeline, a shared contracts library, and module-boundary rules enforced by project tags.
- **NestJS 12 (Express)**, bundled by Nx with webpack.
- **Vitest everywhere** (backend, frontend, contracts). NestJS 12 ships as ESM only, and Vitest runs ESM natively, where Jest's ESM support is still experimental. Integration tests use Vitest + supertest.
- **Prisma 6.19, pinned.** Prisma 7 and later need `prisma.config.ts`, which disables Prisma 6's automatic `.env` loading, and change the generated client. Prisma 6 with `prisma-client-js` is stable with the Nx/webpack build. The recent Prisma VS Code extension assumes Prisma 7: pin the extension to a v6 release to edit this schema.
- **PostgreSQL 17 in Docker Compose:** a persistent dev database (:5432) and an in-memory test database (:5433, tmpfs).
- **zod 4 schemas** in the shared contract, used by both the API (validation pipe) and the UI (form validation, DTO types).
- **TanStack Query 5** for server state: query keys in one place per feature, and invalidation after each booking or cancellation.
- **Tailwind CSS 4** with plain utility classes, and **React Router 6**.
- **date-fns 4 + date-fns-tz 3** for every time-zone conversion and format on the frontend.
- **Node 24** (`engines` and `.nvmrc`).

## AI usage

- **Before coding** (around 19:30), I used Claude (chat) to analyse the brief, in both its English and French versions, including the contradiction about authentication. I also used it to define the architecture: the modules, the boundaries for the two announced business changes, the database-level concurrency strategy and the time-zone strategy. Finally, I used it to design an ordered step-by-step plan with one scoped prompt per step.
- **Coding started at 20:18.** The implementation was done with Claude Code in VS Code, in a single session, one step at a time. [CLAUDE.md](CLAUDE.md) served as the project memory: architecture rules, business rules, conventions and forbidden actions. The API contract was written first.
- **My role:** I made the design decisions and trade-offs, reviewed every diff, ran the tests and the manual scenarios, asked for corrections when something was off, and made every commit myself.
- **Other tools:** Postman (VS Code extension) for manual API checks — the collection was generated with Claude (chat) and committed in `docs/postman/` [remove if not committed]; the PostgreSQL VS Code extension and Prisma Studio to inspect tables, constraints and seeded data; the Nx terminal UI to run both servers. [Add ChatGPT here if you used it, and for what.]
- **What I changed or rewrote myself:** I ran the workspace scaffolding commands myself and wrote `CLAUDE.md`. I made the design calls when options were discussed: shared zod contracts instead of backend-only class-validator DTOs, snake_case table names with `@@map` because the concurrency code relies on raw SQL, Prisma 6 pinned instead of 7, passwordless demo login, and keeping FR/EN internationalisation out of scope. I reviewed each step's output before committing and wrote every commit message.
- **What the AI got wrong and how I caught it:**
  - *Time zones in a test:* the first notification test expected 7:00 a.m. in Vancouver for 15:00 UTC in January 2027, but the installed IANA data keeps British Columbia on UTC-7 all year (8:00 a.m.). Caught by the failing test; the test now computes the expected local time for each recipient's zone instead of hardcoding it. Production code was correct.
  - *Parallel HTTP requests in tests:* concurrency tests with supertest against a non-listening server made parallel requests collide. Fixed by starting the test app with `app.listen(0)`.
  - *Final review findings:* a test factory used the real clock instead of the fake one, seeded notification messages were worded differently from live ones, and `CLAUDE.md` did not list `npx nx typecheck backend`. All three were fixed before the documentation step.
  - *Tooling mismatch:* the Prisma VS Code extension flagged `url` in `schema.prisma` as unsupported because it assumes Prisma 7. I checked the real CLI version (`npx prisma -v` → 6.19) and pinned the extension to Prisma 6 instead of changing working code.
  - *Generated Postman collection:* the first version failed to import into the VS Code extension; I asked for a simplified version that imports correctly. [Remove if you didn't end up using it.]
  - *Checks I ran myself rather than trusting the summary:* grepped that `bookings` never imports `notifications`, confirmed demo emails only appear in test fixtures (not in UI code), and verified the cancellation flow in the browser with the seeded accounts.

## Known warnings

These appear during normal use and are not problems:

- React Router prints v7 future-flag warnings in the frontend tests.
- Vite prints a config-loader warning for `apps/backend/vitest.integration.config.mts`.
- Prisma warns that `package.json#prisma` is deprecated in Prisma 7. This is expected: in Prisma 6, `prisma.config.ts` would disable `.env` loading.
- npm prints "install-scripts … allowScripts" notices during `npm install`.
- The backend unit tests print `ERROR [BookingNotificationsListener] Error: SMTP down`: a test deliberately makes one channel fail, to check that the others still deliver.
