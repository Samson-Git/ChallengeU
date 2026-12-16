# Architecture

ChallengeU is a modular monolith: one NestJS backend, one React frontend and a shared contract library, in one Nx monorepo. This page describes who owns what, which dependencies are allowed, the main flow, and how the design is meant to absorb the changes announced for next year.

## Backend modules

| Module | Owns (writes) | Responsibility |
|---|---|---|
| `users` | `users` (read-only directory) | Who exists: find by id or email, list coaches, resolve names (`findManyByIds`). Serves `GET /coaches`. |
| `auth` | none | Passwordless login → JWT, `GET /auth/me`, demo accounts. Global `AuthGuard` and `RolesGuard`; decorators `@Public()`, `@Roles()`, `@CurrentUser()`. |
| `enrollment` | `enrollments` | Register, suspend and reactivate students; `getStatus(studentId)` → `ACTIVE`, `SUSPENDED` or `NOT_ENROLLED`. Documented exception: registration also creates the student's `users` row, in the same transaction. |
| `availability` | `availability_slots` | Publish a slot (30 or 60 min, in the future, no overlap); list a coach's slots; get a slot. |
| `bookings` | `bookings` | Book, cancel, list "my bookings", eligibility, and the "bookable slots" view (`GET /coaches/:coachId/slots`), which adds `isBooked` and `isBookable` to the slots. Emits `booking.created` and `booking.cancelled`. |
| `notifications` | `notifications` | Listens to booking events, builds one message per recipient in their own zone, sends it through every `NotificationChannel`. Serves `GET /notifications`. |

Cross-cutting code lives outside the modules: `config/env.ts` (validated environment), `database/` (global `PrismaService`), `common/clock.ts` (`CLOCK`), `common/errors/` (`DomainError`, the code → HTTP status map, the global filter) and `common/http/` (zod validation pipe).

Inside a module:

- **Controller:** HTTP only. Validates the input with a contract schema, takes the acting user from the token, calls the service, returns a DTO.
- **Service:** orchestrates the use case. Reads "now" from `CLOCK`.
- **Repository:** Prisma, transactions, row locks, translation of Prisma errors into domain errors.
- **`domain/`:** pure rules and `DomainError` subclasses; no Nest, no Prisma; unit-tested.

## Dependency rules

```
auth ─────────────► users ◄─────────────── notifications
                      ▲                          ▲  @OnEvent: imports only bookings/booking.events.ts
availability ◄──── bookings ─────────────────────┘  emits booking.created / booking.cancelled after commit
                      │
                      └──► StudentAccessPort ──► EnrollmentStudentAccessAdapter ──► enrollment
```

- A module writes only its own tables, and reads other modules' data through their exported service, never their repository. Each module's `index.ts` exports its module, its service and plain types, never its repository.
- `bookings` depends on `availability`, `users` and `StudentAccessPort` (`bookings/ports/student-access.port.ts`). It imports `EnrollmentModule` only to wire the adapter, in one provider line.
- `bookings` never imports `notifications`. `notifications` depends on `users` and on the event contract `bookings/booking.events.ts`, nothing else from bookings.
- `enrollment` and `availability` depend on no other business module. Their controllers use the auth decorators, which are cross-cutting.
- No cycles.

**Frontend.** `features/<name>/` holds `api.ts`, `hooks.ts`, `pages/`, `components/` and `index.ts` (its public pages). A feature never imports another feature. `shared/` holds the HTTP client and error messages, the auth context and route guards, the time helpers and the UI kit. `app/` only composes providers, routes and layout. The ESLint module-boundary rule enforces the `scope:` tags between projects.

## Flow: a student books a slot

1. **Controller.** `POST /api/bookings` with `{ slotId }`. `AuthGuard` verifies the JWT and `RolesGuard` requires `STUDENT`. `BookingsController` validates the body with `CreateBookingRequestSchema` and takes the student id from the token.
2. **Service reads, before any transaction.** `BookingsService.book` asks `StudentAccessPort.getStatus(studentId)` for the enrollment status, then `AvailabilityService.getSlot(slotId)` for the slot (`404 SLOT_NOT_FOUND`). Neither call holds a lock, so the port can later become a remote call.
3. **Policy.** `assertCanBook` rejects a suspended or non-enrolled student (403) and a slot that has already started (422).
4. **Repository transaction** (`BookingsRepository.createActiveBooking`, READ COMMITTED, `{ maxWait: 5000, timeout: 10000 }`):
   1. `SELECT id FROM "users" WHERE id = <student> FOR UPDATE`: the student's concurrent bookings now run one after the other.
   2. Count the student's active bookings starting after now, then `assertWithinUpcomingLimit` (`422 BOOKING_LIMIT_REACHED`).
   3. Insert the booking with `active_slot_id = slot_id` and a snapshot of the slot's coach, start and end. If another active booking already holds the slot, the UNIQUE constraint raises P2002, mapped to `409 SLOT_ALREADY_BOOKED`.
   4. Commit.
5. **Event, after commit.** The service emits `booking.created` with `emitAsync`, inside try/catch: a listener failure is logged and never fails the booking.
6. **Notifications.** `BookingNotificationsListener` loads the student and the coach through `UsersService.findManyByIds`, builds one message per recipient with the time in their own zone, and sends it to every channel in `NOTIFICATION_CHANNELS`. Today that is only `InAppChannel`, which writes a `notifications` row. A failing recipient or channel does not stop the others.
7. **Response.** `201` with a `BookingDto`, including `canCancel` computed by the policy.

Cancelling follows the same shape. The service returns `404 BOOKING_NOT_FOUND` for a missing booking and for someone else's booking alike. `assertCanCancel` applies the 24 h rule. A conditional `UPDATE … WHERE status = 'ACTIVE'` sets `CANCELLED`, `cancelledAt` and `active_slot_id = NULL`, and zero updated rows mean `409 BOOKING_ALREADY_CANCELLED`. The service then emits `booking.cancelled`.

## Evolution scenarios

These are designs, not implemented code.

### (a) Enrollment moves to an external system

- **Bookings.** Write an HTTP adapter implementing `StudentAccessPort` (`getStatus(studentId)`) and change the provider line in `bookings.module.ts`. Nothing else in bookings changes, and the call already happens outside any transaction, so a slow remote system never holds a lock. Timeouts, and a decision on what to do when the system is unreachable (fail closed: refuse the booking), belong in that adapter.
- **Registration UI.** The `features/enrollment` UI and the enrollment endpoints move to the external system's own application.
- **Identity.** Local users keep their identity: `users` stays the identity directory, used for login, names and time zones. The documented exception (registration creating the `users` row) is replaced by provisioning from the external system, for example a webhook or a sync job that creates or updates `users` rows. The `enrollments` table and module are then removed.

### (b) SMS and email, owned by the communications team

- **New channels.** Add `NotificationChannel` implementations (`SmsChannel`, `EmailChannel`) to the `NOTIFICATION_CHANNELS` provider list. The bookings module is untouched, and recipients' contact details and preferences live with notifications.
- **Hand-over to the team.** Extract notifications into its own service. Bookings writes each event to an outbox table in the same transaction as the booking, and a relay publishes it to a message broker that the communications team's service consumes. The event contract (`BookingEvent`: booking, student, coach, start, end, occurred at) stays the same.

### (c) Several backend instances

- **Guarantees.** The guarantees still hold: the UNIQUE and CHECK constraints and the row locks live in PostgreSQL, so they serialise requests whichever instance receives them.
- **Authentication.** JWT verification is stateless.
- **Events.** In-process events still work, since each instance notifies for the requests it handled, but delivery stays at-most-once and is lost if that instance crashes after the commit. The transactional outbox from (b) fixes both, and is the step to take before scaling out.
