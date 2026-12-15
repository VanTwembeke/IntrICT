export const BOOKING_TIME_ZONE = 'Europe/Brussels';
const brusselsClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: BOOKING_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function brusselsParts(instant: Date) {
  const values = Object.fromEntries(brusselsClock.formatToParts(instant).map(({ type, value }) => [type, value]));
  return Date.UTC(+values.year, +values.month - 1, +values.day, +values.hour, +values.minute);
}

// The calendar stores civil dates as UTC midnight, independent of the viewer's time zone.
export function brusselsToday(now = new Date()): Date {
  return new Date(Math.floor(brusselsParts(now) / 86_400_000) * 86_400_000);
}

export function brusselsSlotToInstant(date: Date, time: string): Date | null {
  const [hour, minute] = time.split(':').map(Number);
  const local = date.getTime() + (hour * 60 + minute) * 60_000;
  if (!Number.isFinite(local)) return null;
  // Brussels uses UTC+1 or UTC+2. Round-trip to exclude the missing spring hour.
  // During the repeated autumn hour, use the earlier of the two instants.
  for (const offset of [2, 1]) {
    const candidate = new Date(local - offset * 3_600_000);
    if (brusselsParts(candidate) === local) return candidate;
  }
  return null;
}

// These exceptions apply only to public introductory calls.
const CLOSED_PUBLIC_BOOKING_DAYS = new Set(['01-01', '12-25']);

export function isPublicBookingClosed(date: Date): boolean {
  return CLOSED_PUBLIC_BOOKING_DAYS.has(date.toISOString().slice(5, 10));
}

type BookingHours = {
  start_time: string; end_time: string;
  break_start?: string | null; break_end?: string | null; is_active: boolean;
};

const minutes = (clock: string) => {
  const [hour, minute] = clock.split(':').map(Number);
  return hour * 60 + minute;
};

export function getBookingSlots(date: Date, hours: BookingHours, duration: number, now = new Date()): string[] {
  if (isPublicBookingClosed(date) || !hours.is_active || !Number.isFinite(duration) || duration <= 0) return [];
  const start = minutes(hours.start_time);
  const end = minutes(hours.end_time);
  const breakStart = hours.break_start ? minutes(hours.break_start) : null;
  const breakEnd = hours.break_end ? minutes(hours.break_end) : null;
  const slots: string[] = [];
  for (let t = start; t + duration <= end; t += 30) {
    if (breakStart !== null && breakEnd !== null && t < breakEnd && t + duration > breakStart) continue;
    const time = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
    const instant = brusselsSlotToInstant(date, time);
    if (instant && instant.getTime() >= now.getTime() + 3_600_000) slots.push(time);
  }
  return slots;
}
