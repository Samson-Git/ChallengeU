import type { SupportedTimezone } from './common';

export interface CoachDto {
  id: string;
  name: string;
  timezone: SupportedTimezone;
}
