import type { Clock } from '../../../src/common/clock';

/** A Monday afternoon, far enough in the future that real time never interferes. */
export const DEFAULT_NOW = new Date('2027-01-11T15:00:00Z');

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

/** Controllable CLOCK for tests: time only moves when the test says so. */
export class FakeClock implements Clock {
  private current = DEFAULT_NOW.getTime();

  now(): Date {
    return new Date(this.current);
  }

  set(instant: Date): void {
    this.current = instant.getTime();
  }

  reset(): void {
    this.current = DEFAULT_NOW.getTime();
  }

  /** An instant relative to the fake "now". */
  fromNow(ms: number): Date {
    return new Date(this.current + ms);
  }
}
