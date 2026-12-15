export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import React from 'react';
import { createClient } from '@/lib/supabase/server';
import { InvoicePDF } from '@/lib/invoice-pdf';
import type { Invoice } from '@/lib/types';

type Params = { params: Promise<{ id: string }> };
const CLIENT_PDF_STATUSES = ['sent', 'paid', 'overdue'];

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Niet ingelogd.' }, { status: 401 });

  const { data: profile, error: roleError } = await supabase
    .from('profiles').select('role').eq('id', user.id).single();
  if (roleError || !profile || !['admin', 'user', 'klant'].includes(profile.role)) {
    return NextResponse.json({ error: 'Geen toegang.' }, { status: 403 });
  }

  const isAdmin = profile.role === 'admin';
  let query = supabase
    .from('invoices')
    .select(`
      *,
      profile:profiles(full_name, email, company, vat_number, address, postal_code, city),
      items:invoice_items(*)
    `)
    .eq('id', id);
  if (!isAdmin) query = query.eq('profile_id', user.id).in('status', CLIENT_PDF_STATUSES);
  const { data: invoice, error } = await query.single();

  if (error || !invoice || (!isAdmin &&
      (invoice.profile_id !== user.id || !CLIENT_PDF_STATUSES.includes(invoice.status)))) {
    return NextResponse.json({ error: 'Factuur niet gevonden.' }, { status: 404 });
  }

  let linkedInvoiceNumber: string | null = null;
  if (invoice.type === 'credit_note' && invoice.linked_invoice_id) {
    let sourceQuery = supabase.from('invoices').select('invoice_number, profile_id, status')
      .eq('id', invoice.linked_invoice_id);
    if (!isAdmin) sourceQuery = sourceQuery.eq('profile_id', user.id).in('status', CLIENT_PDF_STATUSES);
    const { data: source } = await sourceQuery.maybeSingle();
    if (source && (isAdmin ||
        (source.profile_id === user.id && CLIENT_PDF_STATUSES.includes(source.status)))) {
      linkedInvoiceNumber = source.invoice_number;
    }
  }

  // The renderer's overload expects a resolved Document element rather than the wrapper.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const element = React.createElement(InvoicePDF, { invoice: invoice as Invoice, linkedInvoiceNumber }) as any;
  const buffer = await renderToBuffer(element);
  const uint8  = new Uint8Array(buffer);

  const fileNumber = String(invoice.invoice_number).replace(/[^a-zA-Z0-9._-]/g, '-');
  return new NextResponse(uint8, {
    status: 200,
    headers: {
      'Content-Type':        'application/pdf',
      'Content-Disposition': `inline; filename="factuur-${fileNumber}.pdf"`,
      'Cache-Control':       'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Length':      String(uint8.byteLength),
    },
  });
}
