# CLAUDE.md — ChallengeU

Coaching-session booking platform (take-home, about 4 hours). Small, well-structured and correct beats big.
Evaluation focus: modularity (backend AND frontend), business rules that read clearly in code, tests that prove them, documented decisions.

## Stack (installed — do not change versions)
- Nx 24 integrated monorepo (tsconfig path aliases), npm. Projects: `backend`, `frontend`, `contracts`.
- Backend: NestJS 12 (Express; ESM-only packages bundled by webpack through Nx), Vitest + supertest.
- Frontend: React 19 + Vite 8, React Router 6 (react-router-dom), TanStack Query 5, Tailwind CSS 4 (@tailwindcss/vite), Vitest + Testing Library.
- Shared: `@challengeu/contracts` (libs/shared/contracts) — zod 4 schemas + DTO types + enums + error codes.
- Database: PostgreSQL 17 (docker compose: dev on :5432, tests on :5433), Prisma 6.19 with `prisma-client-js`.
  NO prisma.config.ts (Prisma 6 would stop loading .env). Seed command is declared in package.json.
- Dates: date-fns 4 + date-fns-tz 3 (frontend), Intl.DateTimeFormat (backend messages).
- Nx loads the root `.env` automatically for every task.

## Commands
- `npm run setup` · `npm run dev` · `npm test` · `npm run test:unit` · `npm run test:integration` · `npm run verify`
- `npx nx test backend` · `npx nx run backend:test-integration` · `npx nx test frontend` · `npx nx test contracts`
- `npx nx lint <project>` · `npx nx build <project>` · `npx nx typecheck frontend` · `npx nx typecheck backend` · `npx nx serve backend` · `npx nx serve frontend`
- `npx prisma migrate dev --name <name> [--create-only]` · `npx prisma db seed` · `npx prisma studio`
- `docker compose up -d --wait` · `docker compose ps`

## Repository map
- apps/backend/src: main.ts · app/ (app.module.ts = composition root, configure-app.ts, health.controller.ts) · config/env.ts · database/ (PrismaService, global) · common/ (clock, errors + global filter, zod validation pipe) · modules/<auth|users|enrollment|availability|bookings|notifications>/
- apps/backend/test/integration: real-PostgreSQL tests (`*.int-spec.ts`)
- apps/frontend/src: app/ (providers, router, layout — composition only) · shared/ (api, auth, time, ui) · features/<auth|bookings|availability|enrollment|notifications>/ (api.ts, hooks.ts, pages/, components/, index.ts) · testing/
- libs/shared/contracts/src/lib: API contract · prisma/: schema.prisma, migrations/, seed.ts · docs/ · tools/

## Backend architecture rules
- One NestJS module per business capability. A module WRITES only its own tables. Other modules' data is read through their exported service, never their repository.
  Documented exception: enrollment's registration creates the student's `users` row in the same transaction.
- Per module: controller (HTTP only: validate with ZodValidationPipe + contracts schema, call the service, return a DTO) → service (use-case orchestration) → repository (Prisma, transactions, row locks, Prisma-error translation). domain/ = pure policies + DomainError subclasses: no Nest, no Prisma, unit-tested.
- Allowed dependencies: auth → users; bookings → availability, users, StudentAccessPort; notifications → booking events contract, users. enrollment and availability depend on no other business module. No cycles.
- Enrollment boundary (moving to an external system next year): bookings depends ONLY on `StudentAccessPort` (bookings/ports/student-access.port.ts, token STUDENT_ACCESS, `getStatus(studentId): Promise<'ACTIVE' | 'SUSPENDED' | 'NOT_ENROLLED'>`), implemented by bookings/adapters/enrollment-student-access.adapter.ts, which calls EnrollmentService. Switching to an HTTP client = a new adapter + one provider line.
- Notifications boundary (communications team will own it; SMS/email next year): bookings emits `booking.created` / `booking.cancelled` (bookings/booking.events.ts) with EventEmitter2.emitAsync AFTER the transaction commits, inside try/catch (a notification failure never fails a booking). Notifications listens with @OnEvent and dispatches to `NotificationChannel[]` (token NOTIFICATION_CHANNELS); only InAppChannel exists. Bookings never imports notifications.
- Time: inject `CLOCK` ({ now(): Date }) wherever a rule needs "now". Never `new Date()` in domain code or services.
- Errors: domain code throws DomainError subclasses carrying an ErrorCode from contracts; the global filter maps code → HTTP status and returns { statusCode, code, message }. Never throw Nest HttpExceptions from domain code.
- Auth: global AuthGuard (JWT Bearer) + RolesGuard; use @Public(), @Roles(...), @CurrentUser(). Never trust a user id coming from the body or the query: the acting user comes from the token.

## Business rules (single source of truth: backend domain)
1. An availability slot is one published block of exactly 30 or 60 minutes, starting in the future.
2. A coach's slots never overlap. Intervals are half-open [startsAt, endsAt): consecutive slots are allowed.
3. A booking = one student + one slot (the coach is the slot's coach). A slot has at most ONE ACTIVE booking.
4. A student holds at most 3 upcoming ACTIVE bookings (upcoming = startsAt > now). Cancelled and past bookings do not count.
5. Only students whose enrollment is ACTIVE can book. SUSPENDED or not-enrolled students can still log in and see their sessions.
6. A student can cancel their own ACTIVE booking only if startsAt - now >= 24h (exactly 24h is allowed; less is rejected).
7. Cancelling keeps the row (status CANCELLED + cancelledAt: history is preserved) and frees the slot.
8. Booking and cancelling each create an in-app notification for the student (and the coach).
9. Instants are stored and exchanged in UTC (ISO 8601 with Z). Each user has an IANA zone (America/Toronto, America/Vancouver, Europe/Paris). Display always uses the viewer's zone (frontend).

## Concurrency (enforced by PostgreSQL, never by "check then insert")
- Slot double-booking: bookings.active_slot_id = slot_id while ACTIVE, NULL once CANCELLED; UNIQUE constraint (NULLs are distinct) + CHECK constraint tying it to status. Prisma P2002 on it → SLOT_ALREADY_BOOKED (409).
- 3-booking limit: inside the booking transaction, FIRST `SELECT id FROM "users" WHERE id = <student> FOR UPDATE`, THEN count, THEN insert. Keep the default READ COMMITTED.
- Coach overlap: inside the create-slot transaction, `SELECT ... FOR UPDATE` on the coach row, then the overlap query, then insert.
- Interactive transactions use { maxWait: 5000, timeout: 10000 }. Never call other services or remote ports while holding row locks.

## API (prefix /api, JSON, ISO 8601 UTC strings)
| Method | Path | Role | Body / query → response |
|---|---|---|---|
| POST | /auth/login | public | LoginRequest → LoginResponseDto |
| GET | /auth/demo-accounts | public | → DemoAccountDto[] |
| GET | /auth/me | any | → CurrentUserDto |
| GET | /coaches | any | → CoachDto[] |
| GET | /coaches/:coachId/slots?from&to | any | → SlotDto[] (bookings module "bookable slots" view) |
| POST | /availability | COACH | CreateSlotRequest → SlotDto |
| POST | /bookings | STUDENT | CreateBookingRequest → BookingDto |
| POST | /bookings/:id/cancel | STUDENT | → BookingDto |
| GET | /bookings/mine?scope=upcoming\|all | STUDENT, COACH | → BookingDto[] |
| GET | /bookings/eligibility | STUDENT | → BookingEligibilityDto |
| GET | /notifications | any | → NotificationDto[] |
| GET | /enrollment/students | ENROLLMENT_STAFF | → StudentDto[] |
| POST | /enrollment/students | ENROLLMENT_STAFF | RegisterStudentRequest → StudentDto |
| PATCH | /enrollment/students/:id/status | ENROLLMENT_STAFF | UpdateStudentStatusRequest → StudentDto |
| GET | /health | public | → { status: 'ok' } |
HTTP status per error code: ERROR_HTTP_STATUS in apps/backend/src/common/errors.

## Frontend architecture rules
- A feature folder owns its API calls (api.ts through the shared http client), its TanStack Query hooks (hooks.ts), pages and components, and exports its pages from index.ts.
- A feature never imports another feature. Shared code lives in shared/; composition (routes, layout, providers) lives in app/.
- Never re-implement a business rule in the UI: use backend-computed fields (isBookable, canCancel, eligibility canBook/reason) and display backend errors by `code`.
- Times: format with the shared/time helpers in the current user's zone; never compute offsets by hand.
- Every data view has loading, empty and error states; mutations show success feedback; booking and cancelling require an explicit confirmation.
- Tailwind utility classes, simple and readable (visual polish is not evaluated). UI language: English.

## Conventions
- TypeScript strict; no `any`; no non-null assertions to silence errors; kebab-case file names; named exports.
- contracts: schemas and types only — no Nest, Prisma or React imports (enforced by ESLint tags).
- IDs come from Prisma `uuid()`. In tests use crypto.randomUUID() (z.uuid() rejects hand-written fake UUIDs).
- Tests: unit tests next to the code (*.spec.ts, no DB); database tests in apps/backend/test/integration/*.int-spec.ts on real PostgreSQL (:5433), never mocked for concurrency. Deterministic: fake clock, isolated data, no order dependence.

## Rules for Claude Code
- Do NOT modify package.json (dependencies or scripts), package-lock.json, nx.json, tsconfig.base.json, docker-compose.yml or the root eslint.config.mjs unless the current prompt explicitly asks. Need a new dependency? Stop and ask me.
- Never run `prisma migrate reset` or `prisma db push --force-reset` (Prisma blocks them for AI agents anyway): ask me to run them.
- Schema changes: `npx prisma migrate dev --create-only --name <x>`, READ the SQL (it must not drop our CHECK constraints or anything unexpected), then `npx prisma migrate dev`.
- Never commit or push: I do it.
- Before saying "done": run lint + tests (+ build) for the projects you touched and fix failures. Never claim something works without running it.
- Keep token usage low: read only the files you need, no huge outputs, no unrelated refactors, no new abstraction without a concrete need.
- End every step with a short report: files changed, commands run and their results, assumptions made, remaining issues.