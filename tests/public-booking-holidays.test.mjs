import { describe, expect, it } from 'vitest';
import { brusselsToday, getBookingSlots, isPublicBookingClosed } from '../src/lib/booking-time';

const hours = { start_time: '19:00', end_time: '21:00', is_active: true };
const now = new Date('2026-12-15T12:00:00Z');

describe('public booking holiday exceptions', () => {
  it.each(['2026-12-25', '2027-01-01', '2027-12-25', '2028-01-01'])('has no available times on %s', (date) => {
    expect(getBookingSlots(new Date(date), hours, 30, now)).toEqual([]);
  });

  it.each(['2026-12-24', '2026-12-26', '2026-12-31', '2027-01-02'])('keeps regular hours on %s', (date) => {
    expect(getBookingSlots(new Date(date), hours, 30, now)).toEqual(['19:00', '19:30', '20:00', '20:30']);
  });

  it('identifies the holiday in Brussels even before midnight UTC', () => {
    expect(isPublicBookingClosed(brusselsToday(new Date('2026-12-24T23:15:00Z')))).toBe(true);
    expect(isPublicBookingClosed(brusselsToday(new Date('2026-12-24T22:59:00Z')))).toBe(false);
  });
});
