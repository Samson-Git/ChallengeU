import { z } from 'zod';

export const SUPPORTED_TIMEZONES = ['America/Toronto', 'America/Vancouver', 'Europe/Paris'] as const;
export type SupportedTimezone = (typeof SUPPORTED_TIMEZONES)[number];
export const TimezoneSchema = z.enum(SUPPORTED_TIMEZONES);

/** ISO 8601 instant in UTC only (must end with 'Z'; offsets such as +02:00 are rejected). */
export const IsoDateTimeSchema = z.iso.datetime();

export const IdSchema = z.uuid();

export const MAX_DATE_RANGE_DAYS = 14;
const MAX_DATE_RANGE_MS = MAX_DATE_RANGE_DAYS * 24 * 60 * 60 * 1000;

export const DateRangeQuerySchema = z
  .object({ from: IsoDateTimeSchema, to: IsoDateTimeSchema })
  .refine(({ from, to }) => Date.parse(to) > Date.parse(from), {
    message: '"to" must be after "from"',
    path: ['to'],
  })
  .refine(({ from, to }) => Date.parse(to) - Date.parse(from) <= MAX_DATE_RANGE_MS, {
    message: `The range cannot exceed ${MAX_DATE_RANGE_DAYS} days`,
    path: ['to'],
  });
export type DateRangeQuery = z.infer<typeof DateRangeQuerySchema>;
