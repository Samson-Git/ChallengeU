import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../../src/app/app.module';
import { configureApp } from '../../../src/app/configure-app';
import { CLOCK } from '../../../src/common/clock';
import { PrismaService } from '../../../src/database/prisma.service';
import { FakeClock } from './fake-clock';
import { apiFor, type Api } from './http';

export interface TestApp {
  app: INestApplication;
  api: Api;
  clock: FakeClock;
  prisma: PrismaService;
}

/** The real AppModule (real PostgreSQL), with CLOCK replaced by a FakeClock. */
export async function createTestApp(): Promise<TestApp> {
  const clock = new FakeClock();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CLOCK)
    .useValue(clock)
    .compile();

  const app = configureApp(moduleRef.createNestApplication({ logger: ['error', 'warn'] }));
  await app.init();
  // Listen on a random port so parallel supertest requests share one server.
  await app.listen(0);

  return { app, api: apiFor(app), clock, prisma: app.get(PrismaService) };
}

/** Empties every table (FK-safe thanks to CASCADE). Call in beforeEach. */
export async function resetDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "notifications", "bookings", "availability_slots", "enrollments", "users" CASCADE',
  );
}
