import { expect, test } from 'vitest';
import { brusselsSlotToInstant, brusselsToday, getBookingSlots } from '../src/lib/booking-time';

test('civil time converts consistently to Brussels winter and summer instants', () => {
  expect(brusselsSlotToInstant(new Date('2026-12-21'), '09:00')?.toISOString()).toBe('2026-12-21T08:00:00.000Z');
  expect(brusselsSlotToInstant(new Date('2027-07-12'), '09:00')?.toISOString()).toBe('2027-07-12T07:00:00.000Z');
  expect(brusselsToday(new Date('2026-12-21T23:15:00Z')).toISOString()).toBe('2026-12-22T00:00:00.000Z');
});

test('missing spring time is skipped and repeated autumn time resolves once', () => {
  expect(brusselsSlotToInstant(new Date('2027-03-28'), '02:30')).toBeNull();
  expect(brusselsSlotToInstant(new Date('2027-10-31'), '02:30')?.toISOString()).toBe('2027-10-31T00:30:00.000Z');
});

test('available slots respect the lead time, appointment length and the full break', () => {
  const day = new Date('2026-12-21');
  const hours = { start_time: '09:00:00', end_time: '17:00:00', is_active: true, break_start: '12:00', break_end: '13:00' };
  const slots = getBookingSlots(day, hours, 60, new Date('2026-12-21T07:20:00Z'));
  expect(slots[0]).toBe('09:30');
  expect(slots).not.toContain('11:30');
  expect(slots).not.toContain('12:30');
  expect(slots).toContain('13:00');
  expect(slots.at(-1)).toBe('16:00');
});
