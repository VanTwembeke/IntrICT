// Server-side only — do not import in client components.
// Generates an invoice PDF using @react-pdf/renderer.

import React from 'react';
import path from 'path';
import {
  Document, Page, Text, View, StyleSheet, Link, Image, Font,
} from '@react-pdf/renderer';
import { COMPANY } from './company';
import type { Invoice } from './types';

// ─── Fonts ───────────────────────────────────────────────────────────────────
const FONTS_DIR = path.join(process.cwd(), 'public', 'fonts');

Font.register({
  family: 'Inter',
  fonts: [
    { src: path.join(FONTS_DIR, 'Inter-Regular.ttf'),  fontWeight: 400 },
    { src: path.join(FONTS_DIR, 'Inter-SemiBold.ttf'), fontWeight: 600 },
    { src: path.join(FONTS_DIR, 'Inter-Bold.ttf'),     fontWeight: 700 },
  ],
});

// IntrICT print palette, from the public brand guide.
const INK = '#2B2F43';
const SECONDARY = '#505A70';
const BORDER = '#CDD1DF';
const CLOUD = '#EDF1F8';
const MUTED = '#8891A8';
const PAPER = '#FFFFFF';

// ─── Translations ─────────────────────────────────────────────────────────────
const T = {
  nl: {
    invoiceTitle:    'Factuur',
    creditNoteTitle: 'Creditnota',
    creditNoteRef:   'Verwijst naar factuur:',
    clientLabel:     'Gefactureerd aan',
    sampleLabel:     'VOORBEELD • geen betalingsverzoek',
    draftLabel:      'CONCEPT • geen betalingsverzoek',
    issueDateLabel:  'Factuurdatum',
    dueDateLabel:    'Vervaldatum',
    colDesc:         'Omschrijving',
    colQty:          'Aantal',
    colPrice:        'Eenheidsprijs excl.',
    colTotal:        'Bedrag excl.',
    subtotalLabel:   'Subtotaal excl. BTW',
    vatLabel:        'BTW',
    beneficiary:     'Begunstigde',
    iban:            'IBAN',
    communication:   'Mededeling',
    paymentNote: (days: number, dueDate: string | null) =>
      `Gelieve te betalen ${dueDate ? `uiterlijk op ${dueDate}` : `binnen ${days} dagen na factuurdatum`}. Bij laattijdige betaling is van rechtswege en zonder ingebrekestelling een intrest van 10% per jaar verschuldigd.`,
    termsLabel:      'Voorwaarden:',
    vatPrefix:       'BTW:',
    kboPrefix:       'KBO:',
    buildRef: (n: string) => `Factuur ${n}`,
    statuses: {
      draft: 'CONCEPT', sent: 'VERZONDEN', paid: 'BETAALD',
      overdue: 'VERVALLEN', cancelled: 'GEANNULEERD',
    },
    dateLocale: 'nl-BE',
  },
  en: {
    invoiceTitle:    'Invoice',
    creditNoteTitle: 'Credit note',
    creditNoteRef:   'Refers to invoice:',
    clientLabel:     'Bill to',
    sampleLabel:     'SAMPLE • not a payment request',
    draftLabel:      'DRAFT • not a payment request',
    issueDateLabel:  'Issue date',
    dueDateLabel:    'Due date',
    colDesc:         'Description',
    colQty:          'Qty',
    colPrice:        'Unit price excl.',
    colTotal:        'TOTAL (EXCL.)',
    subtotalLabel:   'Subtotal excl. VAT',
    vatLabel:        'VAT',
    beneficiary:     'Beneficiary',
    iban:            'IBAN',
    communication:   'Reference',
    paymentNote: (days: number, dueDate: string | null) =>
      `Please pay ${dueDate ? `by ${dueDate}` : `within ${days} days of the invoice date`}. In case of late payment, interest of 10% per year is due by operation of law without prior notice.`,
    termsLabel:      'Terms & conditions:',
    vatPrefix:       'VAT:',
    kboPrefix:       'Company nr:',
    buildRef: (n: string) => `Invoice ${n}`,
    statuses: {
      draft: 'DRAFT', sent: 'SENT', paid: 'PAID',
      overdue: 'OVERDUE', cancelled: 'CANCELLED',
    },
    dateLocale: 'en-GB',
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtEur(n: number, locale: string) {
  return `€ ${n.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
}

function fmtIban(raw: string) {
  return raw.replace(/(.{4})/g, '$1 ').trim();
}

const s = StyleSheet.create({
  page: { fontFamily: 'Inter', fontSize: 9.5, color: INK, paddingTop: 40, paddingBottom: 57, paddingHorizontal: 49, lineHeight: 1.4, backgroundColor: PAPER },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 17, borderBottomWidth: 1, borderBottomColor: INK },
  brand: { flexDirection: 'row', alignItems: 'center', flexGrow: 1, gap: 7 },
  logo: { width: 47, height: 22, objectFit: 'contain', marginLeft: -9 },
  wordmark: { fontSize: 16, lineHeight: 1.1, fontWeight: 700, letterSpacing: -0.5 },
  web: { fontSize: 9, color: SECONDARY, textDecoration: 'none' },
  flag: { maxWidth: '60%', color: SECONDARY, fontSize: 8, fontWeight: 600, textAlign: 'right' },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 33, marginBottom: 25, gap: 22 },
  titleBlock: { flex: 1 },
  title: { fontSize: 37, fontWeight: 700, letterSpacing: -1.6, lineHeight: 1.02 },
  reference: { color: SECONDARY, fontSize: 11, marginTop: 8, fontWeight: 600 },
  dates: { width: 179, paddingBottom: 1 },
  dateLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 5, gap: 8 },
  dateLabel: { color: SECONDARY, fontSize: 8.5, flexGrow: 1 },
  dateValue: { fontSize: 9.2, fontWeight: 600, textAlign: 'right', maxWidth: '61%' },
  overdue: { color: '#A22F38' },
  partyRow: { flexDirection: 'row', gap: 27, marginBottom: 28, paddingTop: 16, borderTopWidth: 1, borderTopColor: BORDER },
  party: { width: '50%', flexShrink: 1 },
  kicker: { fontSize: 8.2, fontWeight: 600, letterSpacing: 0.6, color: SECONDARY, marginBottom: 6 },
  partyName: { fontSize: 12, fontWeight: 700, marginBottom: 3 },
  partyLine: { fontSize: 9, color: SECONDARY, marginBottom: 1.5 },
  status: { fontSize: 8, fontWeight: 700, marginTop: 7, color: SECONDARY },
  table: { marginBottom: 17 },
  tableHead: { flexDirection: 'row', paddingHorizontal: 11, paddingVertical: 9, backgroundColor: CLOUD },
  tableRow: { flexDirection: 'row', paddingHorizontal: 11, paddingTop: 10, paddingBottom: 11, borderBottomWidth: 0.6, borderBottomColor: BORDER },
  desc: { flex: 5, paddingRight: 10 },
  quantity: { flex: 0.9, textAlign: 'center' },
  unit: { flex: 2, textAlign: 'right', paddingRight: 7 },
  lineTotal: { flex: 2, textAlign: 'right' },
  headText: { fontSize: 8.3, fontWeight: 700, color: INK },
  itemText: { fontSize: 9.4, fontWeight: 600 },
  itemNote: { fontSize: 8.4, color: SECONDARY, marginTop: 2 },
  numeric: { fontSize: 9.4, color: SECONDARY },
  numericTotal: { fontSize: 9.4, fontWeight: 700 },
  totalsWrap: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 23 },
  totals: { width: 230 },
  sumLine: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 3, paddingVertical: 4, gap: 7 },
  sumLabel: { fontSize: 9, color: SECONDARY },
  sumAmount: { fontSize: 9.3, fontWeight: 600 },
  grand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 7, paddingVertical: 11, paddingHorizontal: 13, backgroundColor: INK, color: PAPER, borderRadius: 2, gap: 7 },
  grandLabel: { fontSize: 9.5, fontWeight: 600, flexShrink: 1 },
  grandAmount: { fontSize: 20, fontWeight: 700, letterSpacing: -0.55 },
  payment: { borderLeftWidth: 2, borderLeftColor: MUTED, paddingLeft: 12, marginBottom: 19 },
  paymentRow: { flexDirection: 'row', gap: 20, marginBottom: 4 },
  paymentPart: { flex: 1 },
  paymentValue: { fontSize: 9.3, fontWeight: 600, marginBottom: 5 },
  note: { fontSize: 8.3, lineHeight: 1.45, color: SECONDARY, marginBottom: 7 },
  notes: { borderTopWidth: 0.7, borderTopColor: BORDER, paddingTop: 9, marginBottom: 10 },
  footer: { position: 'absolute', bottom: 17, left: 49, right: 49, height: 25, borderTopWidth: 0.7, borderTopColor: BORDER, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  footerText: { fontSize: 7.6, color: SECONDARY, textDecoration: 'none' },
  footerRef: { fontSize: 7.6, color: SECONDARY, textAlign: 'right' },
});

const LOGO_PATH = path.join(process.cwd(), 'public', 'brand', 'sticker_dark.png');

export function InvoicePDF({
  invoice, seller = COMPANY, linkedInvoiceNumber = null, sample = false,
}: {
  invoice: Invoice;
  seller?: typeof COMPANY;
  linkedInvoiceNumber?: string | null;
  sample?: boolean;
}) {
  const lang = invoice.language === 'en' ? 'en' : 'nl';
  const t = T[lang];
  const locale = t.dateLocale;
  const isCreditNote = invoice.type === 'credit_note';
  const isDraft = invoice.status === 'draft';
  const isOverdue = invoice.status === 'overdue';
  const isPaid = invoice.status === 'paid';
  const isCancelled = invoice.status === 'cancelled';
  const total = invoice.total ?? 0;
  const dueDate = invoice.due_date;
  const formattedDueDate = dueDate ? fmtDate(dueDate, locale) : null;
  const documentTitle = isCreditNote ? t.creditNoteTitle : t.invoiceTitle;
  const banner = sample ? t.sampleLabel : isDraft ? t.draftLabel : null;
  const showPayment = !sample && !isCreditNote && (invoice.status === 'sent' || isOverdue) && total > 0;
  const ref = t.buildRef(invoice.invoice_number);
  const titleRef = isDraft ? documentTitle : `${documentTitle} · ${invoice.invoice_number}`;
  const totalLabel = isCreditNote ? (lang === 'en' ? 'Credit total' : 'Totaal creditnota')
    : showPayment ? (lang === 'en' ? 'Amount due' : 'Te betalen') : (lang === 'en' ? 'Total' : 'Totaal');

  const profile = invoice.profile;
  const clientName = profile?.full_name || invoice.guest_name;
  const clientCompany = profile?.company || invoice.guest_company;
  const clientVat = profile?.vat_number || invoice.guest_vat_number;
  const clientEmail = profile?.email || invoice.guest_email;
  const clientStreet = profile?.address || invoice.guest_address;
  const clientCity = [profile?.postal_code || invoice.guest_postal_code, profile?.city || invoice.guest_city].filter(Boolean).join(' ');
  const primaryClient = clientCompany || clientName || clientEmail || '—';
  const website = seller.website.replace(/^https?:\/\//, '').replace(/\/$/, '');

  return (
    <Document title={banner ?? titleRef} author={seller.name} subject={documentTitle} creator={seller.name}>
      <Page size="A4" style={s.page}>
        <View style={s.brandRow} wrap={false}>
          <View style={s.brand}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={LOGO_PATH} style={s.logo} />
            <Text style={s.wordmark}>{seller.name}</Text>
          </View>
          {banner ? <Text style={s.flag}>{banner}</Text> : <Link src={seller.website} style={s.web}>{website}</Link>}
        </View>

        <View style={s.titleRow} wrap={false}>
          <View style={s.titleBlock}>
            <Text style={s.title}>{documentTitle}</Text>
            {!isDraft && <Text style={s.reference}>{invoice.invoice_number}</Text>}
            {isCreditNote && linkedInvoiceNumber && (
              <Text style={s.partyLine}>{t.creditNoteRef} {linkedInvoiceNumber}</Text>
            )}
            {!sample && (isPaid || isOverdue || isCancelled) && (
              <Text style={[s.status, ...(isOverdue ? [s.overdue] : [])]}>{t.statuses[invoice.status]}</Text>
            )}
          </View>
          <View style={s.dates}>
            <View style={s.dateLine}>
              <Text style={s.dateLabel}>{t.issueDateLabel}</Text>
              <Text style={s.dateValue}>{fmtDate(invoice.issue_date ?? invoice.created_at, locale)}</Text>
            </View>
            {!isCreditNote && (
              <View style={s.dateLine}>
                <Text style={s.dateLabel}>{t.dueDateLabel}</Text>
                <Text style={[s.dateValue, ...(isOverdue ? [s.overdue] : [])]}>
                  {formattedDueDate ?? `${seller.payment_days} ${lang === 'en' ? 'days after issue' : 'dagen na factuurdatum'}`}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={s.partyRow} wrap={false}>
          <View style={s.party}>
            <Text style={s.kicker}>{t.clientLabel}</Text>
            <Text style={s.partyName}>{primaryClient}</Text>
            {clientCompany && clientName && <Text style={s.partyLine}>{clientName}</Text>}
            {clientStreet && <Text style={s.partyLine}>{clientStreet}</Text>}
            {clientCity && <Text style={s.partyLine}>{clientCity}</Text>}
            {clientVat && <Text style={s.partyLine}>{t.vatPrefix} {clientVat}</Text>}
            {clientEmail && clientEmail !== primaryClient && <Text style={s.partyLine}>{clientEmail}</Text>}
          </View>
          <View style={s.party}>
            <Text style={s.kicker}>{lang === 'en' ? 'Issued by' : 'Uitgereikt door'}</Text>
            <Text style={s.partyName}>{seller.name}</Text>
            <Text style={s.partyLine}>{seller.address}</Text>
            <Text style={s.partyLine}>{seller.postal} {seller.city} · {seller.country}</Text>
            {seller.vat && <Text style={s.partyLine}>{t.vatPrefix} {seller.vat}</Text>}
            {seller.kbo && <Text style={s.partyLine}>{t.kboPrefix} {seller.kbo}</Text>}
          </View>
        </View>

        <View style={s.table}>
          <View style={s.tableHead} wrap={false} minPresenceAhead={28}>
            <Text style={[s.desc, s.headText]}>{t.colDesc}</Text>
            <Text style={[s.quantity, s.headText]}>{t.colQty}</Text>
            <Text style={[s.unit, s.headText]}>{t.colPrice}</Text>
            <Text style={[s.lineTotal, s.headText]}>{t.colTotal}</Text>
          </View>
          {(invoice.items ?? []).map((item) => (
            <View key={item.id} style={s.tableRow} wrap={false}>
              <View style={s.desc}>
                <Text style={s.itemText}>{item.description}</Text>
                {item.notes && <Text style={s.itemNote}>{item.notes}</Text>}
              </View>
              <Text style={[s.quantity, s.numeric]}>{item.quantity}</Text>
              <Text style={[s.unit, s.numeric]}>{fmtEur(item.unit_price, locale)}</Text>
              <Text style={[s.lineTotal, s.numericTotal]}>{fmtEur(item.total ?? item.quantity * item.unit_price, locale)}</Text>
            </View>
          ))}
        </View>

        <View style={s.totalsWrap} wrap={false}>
          <View style={s.totals}>
            <View style={s.sumLine}>
              <Text style={s.sumLabel}>{t.subtotalLabel}</Text>
              <Text style={s.sumAmount}>{fmtEur(invoice.subtotal ?? 0, locale)}</Text>
            </View>
            <View style={s.sumLine}>
              <Text style={s.sumLabel}>{t.vatLabel} {invoice.vat_rate ?? 21}%</Text>
              <Text style={s.sumAmount}>{fmtEur(invoice.vat_amount ?? 0, locale)}</Text>
            </View>
            <View style={s.grand}>
              <Text style={s.grandLabel}>{totalLabel}</Text>
              <Text style={s.grandAmount}>{fmtEur(total, locale)}</Text>
            </View>
          </View>
        </View>

        {showPayment && (
          <View style={s.payment} wrap={false}>
            <Text style={s.kicker}>{lang === 'en' ? 'Payment details' : 'Betalingsgegevens'}</Text>
            <View style={s.paymentRow}>
              <View style={s.paymentPart}>
                <Text style={s.partyLine}>{t.beneficiary}</Text>
                <Text style={s.paymentValue}>{seller.name} {seller.legal_form}</Text>
                <Text style={s.partyLine}>{t.iban}{seller.bic ? ' / BIC' : ''}</Text>
                <Text style={s.paymentValue}>{fmtIban(seller.iban)}{seller.bic ? ` · ${seller.bic}` : ''}</Text>
              </View>
              <View style={s.paymentPart}>
                <Text style={s.partyLine}>{t.communication}</Text>
                <Text style={s.paymentValue}>{ref}</Text>
                {formattedDueDate && <Text style={s.partyLine}>{t.dueDateLabel}: {formattedDueDate}</Text>}
              </View>
            </View>
            <Text style={s.note}>{t.paymentNote(seller.payment_days, formattedDueDate)}</Text>
          </View>
        )}

        {invoice.notes && (
          <View style={s.notes}>
            <Text style={s.kicker} minPresenceAhead={16}>{lang === 'en' ? 'Notes' : 'Opmerkingen'}</Text>
            <Text style={s.note}>{invoice.notes}</Text>
          </View>
        )}

        <View style={s.footer} fixed>
          <Text style={s.footerText}>{[seller.name, seller.legal_form, seller.email].filter(Boolean).join(' · ')}</Text>
          {!sample && <Link src={seller.terms_url} style={s.footerText}>{t.termsLabel.replace(/:$/, '')}</Link>}
          {!isDraft && <Text style={s.footerRef}>{invoice.invoice_number}</Text>}
        </View>
      </Page>
    </Document>
  );
}
