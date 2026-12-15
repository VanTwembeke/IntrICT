import { beforeEach, expect, test, vi } from 'vitest';
import { GET } from '../src/app/api/invoices/[id]/pdf/route';

const { createClient, renderToBuffer } = vi.hoisted(() => ({ createClient: vi.fn(), renderToBuffer: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createClient }));
vi.mock('@react-pdf/renderer', () => ({ renderToBuffer }));
vi.mock('@/lib/invoice-pdf', () => ({ InvoicePDF: () => null }));

const run = () => GET(new Request('https://example.test/api/invoices/fixture/pdf'), { params: Promise.resolve({ id: 'fixture' }) });
const invoice = { invoice_number: 'INV-FIXTURE', type: 'invoice', profile_id: 'owner', status: 'sent' };

function source({ user = { id: 'owner' }, role = 'user', row = invoice, original = null } = {}) {
  const roles = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue({ data: { role } }) };
  const makeQuery = () => ({ select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), in: vi.fn().mockReturnThis() });
  const primary = { ...makeQuery(), single: vi.fn().mockResolvedValue({ data: row }) };
  const linked = { ...makeQuery(), maybeSingle: vi.fn().mockResolvedValue({ data: original }) };
  let reads = 0;
  const from = vi.fn(table => table === 'profiles' ? roles : ++reads === 1 ? primary : linked);
  createClient.mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) }, from });
  return { primary, linked, from };
}

beforeEach(() => {
  vi.clearAllMocks();
  renderToBuffer.mockResolvedValue(Buffer.from('%PDF-1.7 fixture'));
});

test('owner can download a published invoice with explicit query guards and no-store', async () => {
  const { primary } = source({ role: 'klant' });
  const result = await run();
  expect(result.status).toBe(200);
  expect(primary.eq).toHaveBeenCalledWith('profile_id', 'owner');
  expect(primary.in).toHaveBeenCalledWith('status', ['sent', 'paid', 'overdue']);
  expect(result.headers.get('cache-control')).toBe('private, no-store');
  expect(await result.text()).toContain('%PDF');
});

test.each([
  { status: 'draft' }, { status: 'cancelled' }, { status: 'unexpected' },
  { profile_id: 'another-owner' }, { profile_id: null },
])('customer cannot render %j even if source returned that row', async (changes) => {
  source({ row: { ...invoice, ...changes } });
  expect((await run()).status).toBe(404);
  expect(renderToBuffer).not.toHaveBeenCalled();
});

test('admin can still render a guest draft', async () => {
  const { primary } = source({ role: 'admin', row: { ...invoice, profile_id: null, status: 'draft' } });
  expect((await run()).status).toBe(200);
  expect(primary.in).not.toHaveBeenCalled();
});

test('anonymous access is denied before any record lookup', async () => {
  const { from } = source({ user: null });
  expect((await run()).status).toBe(401);
  expect(from).not.toHaveBeenCalled();
});

test('credit-note original reference stays scoped to the same customer', async () => {
  const { linked } = source({
    row: { ...invoice, type: 'credit_note', linked_invoice_id: 'original' },
    original: { invoice_number: 'OTHER-ORIGINAL', profile_id: 'another-owner', status: 'sent' },
  });
  expect((await run()).status).toBe(200);
  expect(linked.eq).toHaveBeenCalledWith('profile_id', 'owner');
  expect(renderToBuffer.mock.calls[0][0].props.linkedInvoiceNumber).toBeNull();
});
