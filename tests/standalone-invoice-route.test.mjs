import { beforeEach, describe, expect, it, vi } from 'vitest';

const stubs = vi.hoisted(() => ({ from: vi.fn(), adminFrom: vi.fn(), sendMail: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'mock-admin' } } }) }, from: stubs.from }),
}));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: stubs.adminFrom }) }));
vi.mock('@/lib/mailer', () => ({ sendMail: stubs.sendMail }));
vi.mock('@react-pdf/renderer', () => ({ renderToBuffer: vi.fn() }));
vi.mock('@/lib/invoice-pdf', () => ({ InvoicePDF: vi.fn() }));

import { POST } from '../src/app/api/invoices/route.ts';

function request(fields) {
  return new Request('http://localhost/api/invoices', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      standalone_guest: true,
      type: 'invoice',
      status: 'draft',
      send_email: false,
      is_recurring: false,
      items: [{ description: 'Fictieve dienst', quantity: 1, unit_price: 25 }],
      ...fields,
    }),
  });
}
const mockInsert = (row) => ({ select: () => ({ single: async () => ({ data: row, error: null }) }) });

describe('create standalone draft invoice', () => {
  const guestDossierInsert = vi.fn();
  const invoiceInsert = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    guestDossierInsert.mockImplementation(() => mockInsert({ id: 'new-guest-dossier' }));
    invoiceInsert.mockImplementation((row) => mockInsert({ ...row, id: 'new-invoice' }));
    stubs.adminFrom.mockImplementation((table) => {
      if (table !== 'client_dossiers') throw new Error('Standalone creation must not load a portal profile');
      return { insert: guestDossierInsert }; // deliberately has no lookup/select on the table
    });
    stubs.from.mockImplementation((table) => {
      if (table === 'profiles') return { select: () => ({ eq: () => ({ single: async () => ({ data: { role: 'admin' } }) }) }) };
      if (table === 'invoices') return {
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }),
        insert: invoiceInsert,
      };
      if (table === 'invoice_items' || table === 'activity_logs') return { insert: async () => ({ error: null }) };
      throw new Error(`Unexpected table ${table}`);
    });
  });

  it.each([
    { guest_name: 'Fictieve Particulier' },
    { guest_company: 'Voorbeeld BV', guest_email: 'fictief@example.test', guest_vat_number: 'BE TEST' },
  ])('creates a draft and only an internal dossier for %o', async (fields) => {
    const response = await POST(request(fields));
    expect(response.status).toBe(201);
    expect(guestDossierInsert).toHaveBeenCalledWith(expect.objectContaining({ profile_id: null, ...fields }));
    expect(invoiceInsert).toHaveBeenCalledWith(expect.objectContaining({
      profile_id: null, dossier_id: 'new-guest-dossier', status: 'draft', is_recurring: false,
      invoice_number: expect.stringMatching(/^DRAFT-GUEST-[A-F0-9]{32}$/), ...fields,
    }));
    expect(stubs.sendMail).not.toHaveBeenCalled();
  });

  it.each([{ status: 'sent' }, { send_email: true, guest_email: 'fictief@example.test' }])(
    'does not issue or send an unnumbered standalone invoice (%o)', async (fields) => {
      const response = await POST(request({ guest_name: 'Fictief', ...fields }));
      expect(response.status).toBe(409);
      expect(guestDossierInsert).not.toHaveBeenCalled();
      expect(invoiceInsert).not.toHaveBeenCalled();
      expect(stubs.sendMail).not.toHaveBeenCalled();
    },
  );

  it('rejects a conflicting existing portal profile without storing anything', async () => {
    const response = await POST(request({ guest_name: 'Fictief', profile_id: 'existing-profile' }));
    expect(response.status).toBe(400);
    expect(guestDossierInsert).not.toHaveBeenCalled();
    expect(invoiceInsert).not.toHaveBeenCalled();
  });
});
