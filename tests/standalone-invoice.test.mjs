import { describe, expect, it } from 'vitest';
import { validateStandaloneInvoice as validate } from '../src/lib/standalone-invoice.ts';

describe('standalone invoice recipient validation', () => {
  it('accepts a walk-in individual without an email address', () => {
    expect(validate({ guest_name: 'Fictieve Klant' })).toBeNull();
  });
  it('accepts a business with only a company name', () => {
    expect(validate({ guest_company: 'Voorbeeld BV', guest_name: null })).toBeNull();
  });
  it('requires an invoice recipient and text values', () => {
    expect(validate({ guest_name: '  ', guest_email: 'walk-in@example.test' })).not.toBeNull();
    expect(validate({ guest_name: 'Fictieve Klant', guest_address: 14 })).not.toBeNull();
  });
  it('rejects linking a standalone invoice to a portal profile or prior dossier', () => {
    expect(validate({ guest_company: 'Voorbeeld BV', profile_id: 'profile' })).not.toBeNull();
    expect(validate({ guest_company: 'Voorbeeld BV', dossier_id: 'dossier' })).not.toBeNull();
  });
  it('validates email only if present and requires it for an explicit send', () => {
    expect(validate({ guest_company: 'Voorbeeld BV', send_email: true })).not.toBeNull();
    expect(validate({ guest_company: 'Voorbeeld BV', guest_email: 'not-an-address' })).not.toBeNull();
    expect(validate({ guest_company: 'Voorbeeld BV', guest_email: ' walk-in@example.test ', send_email: true })).toBeNull();
  });
});
