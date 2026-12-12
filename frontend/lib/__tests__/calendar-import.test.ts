import { parseCalendarTime } from '../calendar-import'
it('preserves UTC and honors explicit calendar timezones', () => {
  expect(parseCalendarTime('20261212T150000Z')).toBe('2026-12-12T15:00:00.000Z')
  expect(parseCalendarTime('20261212T150000', 'America/Chicago')).toBe('2026-12-12T21:00:00.000Z')
  expect(parseCalendarTime('20260712T150000', 'America/Chicago')).toBe('2026-07-12T20:00:00.000Z')
})
it('rejects unsupported dates and invalid timezones instead of inventing times', () => {
  expect(() => parseCalendarTime('20261212')).toThrow('all-day')
  expect(() => parseCalendarTime('20261212T150000', 'Invalid/Zone')).toThrow('invalid')
})
