import { beforeEach, expect, test, vi } from 'vitest';
import { nextRecurringDate } from '../src/lib/invoice-recurrence';
import { PUT } from '../src/app/api/appointments/[id]/route';

const { sendMail, createClient } = vi.hoisted(() => ({ sendMail: vi.fn(), createClient: vi.fn() }));
vi.mock('@/lib/mailer', () => ({ sendMail }));
vi.mock('@/lib/supabase/server', () => ({ createClient }));

beforeEach(() => {
  sendMail.mockReset();
  sendMail.mockResolvedValue(undefined);
});

test('bill dates clamp to the target month and restore the original anchor', () => {
  expect(nextRecurringDate('2027-01-31', 'monthly')).toBe('2027-02-28');
  expect(nextRecurringDate('2027-02-28', 'monthly', '2027-01-31')).toBe('2027-03-31');
  expect(nextRecurringDate('2027-01-31', 'quarterly')).toBe('2027-04-30');
  expect(nextRecurringDate('2028-02-29', 'yearly')).toBe('2029-02-28');
  expect(nextRecurringDate('2031-02-28', 'yearly', '2028-02-29')).toBe('2032-02-29');
});

function mockBooking(previousStatus, conflict = false) {
  const updateQuery = {};
  updateQuery.eq = vi.fn(() => updateQuery);
  updateQuery.select = vi.fn(() => updateQuery);
  updateQuery.single = vi.fn(async () => conflict ? { error: {} } : {
    data: { status: 'confirmed', starts_at: '2027-01-22T08:30:00Z', guest_email: 'guest@example.invalid', guest_name: '<guest>', type_name: 'Intro', user_id: null },
  });
  const read = ({ data }) => ({ select: () => ({ eq: () => ({ single: async () => ({ data }) }) }) });
  createClient.mockResolvedValue({
    auth: { getUser: async () => ({ data: { user: { id: 'admin' } } }) },
    from: (table) => table === 'profiles' ? read({ data: { role: 'admin' } }) : {
      ...read({ data: { status: previousStatus } }), update: () => updateQuery,
    },
  });
  return updateQuery;
}

async function confirm() {
  const req = new Request('https://example.invalid/appointment', {
    method: 'PUT', body: JSON.stringify({ status: 'confirmed' }),
  });
  const response = await PUT(req, { params: Promise.resolve({ id: 'appt' }) });
  return [response.status, await response.json()];
}

test('confirms a pending guest once and uses Belgian time', async () => {
  const q = mockBooking('pending');
  const [status, payload] = await confirm();
  expect(status).toBe(200);
  expect(q.eq).toHaveBeenCalledWith('status', 'pending');
  expect(payload.guestConfirmation).toBe('sent');
  expect(sendMail.mock.calls[0][0].html).toMatch(/09:30.*Belgische tijd/s);
  expect(sendMail.mock.calls[0][0].html).toContain('&lt;guest&gt;');
  mockBooking('confirmed');
  await confirm();
  expect(sendMail).toHaveBeenCalledTimes(1);
});

test('does not send when another write wins the transition', async () => {
  mockBooking('pending', true);
  expect((await confirm())[0]).toBe(503);
  expect(sendMail).not.toHaveBeenCalled();
});

test('reports email delivery failure separately from appointment state', async () => {
  mockBooking('pending');
  sendMail.mockRejectedValueOnce(new Error('Mock failure'));
  const [, payload] = await confirm();
  expect(payload.status).toBe('confirmed');
  expect(payload.guestConfirmation).toBe('failed');
});
