# Decisions

Short architecture decision records: context, decision, consequences.

## 1. Nx integrated monorepo

**Context.** A backend, a frontend and an API contract that both must agree on, built in a few hours by one person.

**Decision.** One Nx 24 integrated monorepo with TypeScript path aliases: projects `backend`, `frontend` and `contracts` (`@challengeu/contracts`). Project tags (`scope:backend`, `scope:frontend`, `scope:shared`) are enforced by the ESLint module-boundary rule.

**Consequences.** One install and one `npm run verify` for everything, and a contract change breaks both sides at compile time. The contract library cannot import Nest, Prisma or React. The cost is Nx's own configuration and conventions.

## 2. Modular monolith with ports and events

**Context.** Two changes are announced for next year: enrollment moves to an external system, and the communications team will own notifications (SMS, email). Microservices now would be premature for a single team and a small product.

**Decision.** One NestJS module per business capability, each writing only its own tables and exposing a service. Bookings reaches enrollment only through `StudentAccessPort`, implemented by an in-process adapter. Bookings publishes `booking.created` and `booking.cancelled`, and notifications subscribes to them: bookings never imports notifications.

**Consequences.** Each announced change is local. For enrollment, it is a new adapter and one provider line. For notifications, it is new channels, then extraction behind the same event contract. The price is a little indirection (one port, one adapter, one event file). Business rules stay in pure, unit-tested `domain/` files.

## 3. `active_slot_id` instead of a partial unique index

**Context.** A slot must never have two active bookings, even under simultaneous requests, while cancelled bookings must be kept as history. The natural constraint is a partial unique index (`UNIQUE (slot_id) WHERE status = 'ACTIVE'`), but a Prisma 6 schema cannot declare one. A hand-written one would sit outside the schema Prisma diffs against, and later migrations would treat it as drift.

**Decision.** Add a nullable `active_slot_id` column with a plain UNIQUE constraint: it equals `slot_id` while the booking is active, and is `NULL` once it is cancelled (PostgreSQL treats NULLs as distinct). A hand-written CHECK constraint keeps it consistent with `status`.

**Consequences.** The database itself rejects the second active booking, and the resulting P2002 maps to `409 SLOT_ALREADY_BOOKED`. The constraint is visible in `schema.prisma`, and a migration check showed Prisma leaves the CHECK constraints alone. The cost is one redundant column that every write must set correctly; the CHECK constraint catches any mistake.

## 4. Row locks instead of SERIALIZABLE and retries

**Context.** Two rules depend on a count or a search followed by an insert: at most 3 upcoming bookings per student, and no overlapping slots per coach. Under READ COMMITTED, two concurrent transactions can both pass the check.

**Decision.** Keep READ COMMITTED. Lock the owner's row first (`SELECT … FROM users WHERE id = … FOR UPDATE`): the student's row for bookings, the coach's row for slots. Then count or search, then insert, all in one interactive transaction (`{ maxWait: 5000, timeout: 10000 }`). No other service or remote port is called while the lock is held.

**Consequences.** Only one person's concurrent requests wait for each other; everyone else proceeds. There are no serialization failures to retry, and the behaviour is deterministic, as the concurrency tests show. The lock is on the `users` row, so the rule depends on that row existing, which login already requires.

## 5. Events after commit, without an outbox (yet)

**Context.** Booking and cancelling must create notifications, but a notification problem must never fail or roll back a booking.

**Decision.** Emit the event with EventEmitter2 `emitAsync` after the transaction commits, inside try/catch: failures are logged. Listeners deliver through every channel and isolate failures per recipient and per channel.

**Consequences.** It is simple, and a booking never fails because of notifications. Delivery is at-most-once: a crash between the commit and the listener loses the notification. A transactional outbox is the next step, and is also required for several instances or a separate notifications service.

## 6. Passwordless JWT demo authentication

**Context.** The English brief asks for "simple authentication"; the French brief says choosing a user from a list is enough. The evaluation focuses on business rules and modularity, not on credentials.

**Decision.** The login page lists the demo accounts and accepts an email. `POST /auth/login` returns a JWT (`{ sub, role }`, 8 hours). A global `AuthGuard` and `RolesGuard` protect every route not marked `@Public()`, and the acting user always comes from the token.

**Consequences.** The authorisation model is the real one, and a proper identity provider can replace the login step without touching the modules. There are no passwords, refresh or revocation. The token is in `localStorage` and logout is client-side; all of this is listed as a trade-off.

## 7. Vitest everywhere

**Context.** NestJS 12 ships as ESM only, Jest's ESM support is still experimental, and the frontend already uses Vite.

**Decision.** Vitest for every project: backend unit tests, backend integration tests (Vitest + supertest on a real PostgreSQL, with a dedicated config and target `backend:test-integration`), frontend (Vitest + Testing Library) and contracts.

**Consequences.** One test API and runner across the monorepo, with native ESM. Integration tests run in sequence (`fileParallelism: false`) on an in-memory PostgreSQL, using a fake clock and data reset between tests.

## 8. Time-zone strategy

**Context.** Users are in America/Toronto, America/Vancouver and Europe/Paris. Rules such as "upcoming" and "24 h before" are about instants, while users think in local wall-clock time.

**Decision.** Store and exchange instants only: `timestamptz` columns, ISO 8601 UTC strings ending in `Z`, and offsets are rejected by the contract. Each user has an IANA zone. The frontend converts and formats with date-fns-tz in `shared/time`, always in the viewer's zone, and never computes offsets by hand. Week ranges are computed in the viewer's zone with `fromZonedTime`. The backend formats notification messages in each recipient's zone with `Intl.DateTimeFormat`, and reads "now" only from the injected `CLOCK`.

**Consequences.** Rules never depend on a zone. DST weeks (167 h or 169 h) come out right and are tested. Displayed times depend on the IANA data shipped with Node and the browser (America/Vancouver is currently on UTC-7 all year). Tests that need "now" use a fake clock and are deterministic.

## 9. Defence in depth for slot duration

**Context.** A slot must last exactly 30 or 60 minutes.

**Decision.** Three layers:

1. **Contract.** The schema accepts only `30 | 60` and answers `400 VALIDATION_FAILED`.
2. **Domain.** `assertValidNewSlot` rejects any other duration with `INVALID_SLOT_DURATION`, for callers that bypass HTTP.
3. **Database.** The CHECK constraint `availability_slots_duration_check` rejects any row whose interval is not 30 or 60 minutes.

**Consequences.** An invalid slot cannot be stored by any path. The visible downside is that over HTTP a 45-minute slot gets 400 rather than 422, because the contract layer answers first.
