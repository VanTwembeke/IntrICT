// @vitest-environment node
import React from 'react';
import { writeFile } from 'node:fs/promises';
import { expect, test } from 'vitest';
import { renderToBuffer } from '@react-pdf/renderer';
import { InvoicePDF } from '../src/lib/invoice-pdf';

const seller = {
  name: 'IntrICT', legal_form: 'Fictieve onderneming',
  address: 'Voorbeeldstraat 1', postal: '9000', city: 'Gent', country: 'België',
  vat: 'BE 0000.000.000', kbo: '0000.000.000', iban: 'BE00000000000000', bic: 'DEMOXXXX',
  email: 'voorbeeld@example.test', phone: '', website: 'https://example.test',
  terms_url: 'https://example.test', payment_days: 30,
};
const line = {
  id: 'item-demo', description: 'IT-ondersteuning', quantity: 1, unit_price: 100, total: 100,
  notes: 'Configuratie en controle van de werkplek.',
};
const fixture = {
  invoice_number: 'DEMO-2026-001', issue_date: '2026-12-15', due_date: '2027-01-14',
  type: 'invoice', status: 'sent', language: 'nl', subtotal: 100, vat_rate: 21, vat_amount: 21, total: 121,
  profile: {
    full_name: 'Fictieve contactpersoon', company: 'Demoklant', address: 'Testlaan 10',
    postal_code: '9000', city: 'Gent', email: 'klant@example.test',
  },
  items: [line], notes: 'Dit document is uitsluitend bedoeld als voorbeeld van de opmaak.',
};

async function render(invoice, props = {}) {
  const buffer = await renderToBuffer(React.createElement(InvoicePDF, { invoice, seller, ...props }));
  expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
  expect(buffer.length).toBeGreaterThan(1000);
  return buffer;
}

test('renders a one-page fictitious example with real template/fonts and logo', async () => {
  const buffer = await render(fixture, { sample: true });
  if (process.env.INVOICE_SAMPLE_OUT) {
    await writeFile(process.env.INVOICE_SAMPLE_OUT, buffer);
  }
});

test('renders bilingual draft, paid and linked credit variants', async () => {
  await render({ ...fixture, status: 'draft', language: 'en' });
  await render({ ...fixture, status: 'paid' });
  await render({ ...fixture, type: 'credit_note', language: 'en', subtotal: -100, vat_amount: -21, total: -121 },
    { linkedInvoiceNumber: 'DEMO-ORIGINAL' });
});

test('renders a long fixture across pages', async () => {
  const items = Array.from({ length: 60 }, (_, i) => ({ ...line, id: `line-${i}`, description: `Test-item ${i + 1}` }));
  const buffer = await render({ ...fixture, items }, { sample: true });
  if (process.env.INVOICE_LONG_OUT) await writeFile(process.env.INVOICE_LONG_OUT, buffer);
});

test('renders optional concept and issued proofs using only invented recipient, seller and bank details', async () => {
  const proofs = [
    [process.env.INVOICE_DRAFT_OUT, { ...fixture, status: 'draft' }],
    [process.env.INVOICE_ISSUED_OUT, { ...fixture,
      invoice_number: 'VOORBEELD-2026-001',
      notes: 'Fictieve ontwerpweergave. Dit document is geen echte factuur of betalingsverzoek. Niet betalen.',
    }],
  ];
  for (const [file, invoice] of proofs) {
    const buffer = await render(invoice);
    if (file) await writeFile(file, buffer);
  }
});
