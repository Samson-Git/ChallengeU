export const ROLES = ['STUDENT', 'COACH', 'ENROLLMENT_STAFF'] as const;
export type Role = (typeof ROLES)[number];

export const ENROLLMENT_STATUSES = ['ACTIVE', 'SUSPENDED'] as const;
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number];

export const BOOKING_STATUSES = ['ACTIVE', 'CANCELLED'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const NOTIFICATION_TYPES = ['BOOKING_CONFIRMED', 'BOOKING_CANCELLED'] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const SLOT_DURATIONS_MINUTES = [30, 60] as const;
export type SlotDurationMinutes = (typeof SLOT_DURATIONS_MINUTES)[number];
