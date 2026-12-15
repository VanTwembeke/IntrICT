export type RecurringInterval = 'monthly' | 'quarterly' | 'yearly';

export function nextRecurringDate(base: string, interval: RecurringInterval, anchor = base): string {
  const d = new Date(base + 'T00:00:00Z');
  const anchorDay = new Date(anchor + 'T00:00:00Z').getUTCDate();
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + { monthly: 1, quarterly: 3, yearly: 12 }[interval], 1));
  const monthEnd = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(anchorDay, monthEnd));
  return next.toISOString().slice(0, 10);
}
