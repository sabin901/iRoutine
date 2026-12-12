import { zonedTimeToUtc } from 'date-fns-tz'

/** Supported timed ICS values. Ambiguous all-day/recurring imports need review. */
export function parseCalendarTime(value: string, timezone?: string): string {
  if (!/^\d{8}T\d{6}Z?$/.test(value)) throw new Error('Only timed calendar events are supported; all-day events need manual entry.')
  const local = `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}T${value.slice(9, 11)}:${value.slice(11, 13)}:${value.slice(13, 15)}`
  const parsed = value.endsWith('Z') ? new Date(`${local}Z`) : timezone ? zonedTimeToUtc(local, timezone) : new Date(local)
  if (!Number.isFinite(parsed.getTime())) throw new Error('Calendar event has an invalid date or timezone.')
  return parsed.toISOString()
}
