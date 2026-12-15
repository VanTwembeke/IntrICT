// Server-side only — do not import in client components.
// Generates an invoice PDF using @react-pdf/renderer.

import React from 'react';
import path from 'path';
import {
  Document, Page, Text, View, StyleSheet, Link, Image, Font, Svg, Defs, LinearGradient, Stop, Rect, Path,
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

// IntrICT homepage: slate-950 and blue-950 hero, blue-400 signal, slate text on paper.
const INK = '#0F172A';
const SECONDARY = '#475569';
const BORDER = '#CBD5E1';
const CLOUD = '#EFF6FF';
const BLUE = '#1D4ED8';
const MUTED = '#BFDBFE';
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
  page: { fontFamily: 'Inter', fontSize: 9.5, color: INK, paddingTop: 32, paddingBottom: 57, paddingHorizontal: 42, lineHeight: 1.35, backgroundColor: PAPER },
  hero: { position: 'relative', height: 141, backgroundColor: '#020617', borderRadius: 13, overflow: 'hidden', paddingHorizontal: 22, marginBottom: 23 },
  artwork: { position: 'absolute', top: 0, left: 0 },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 45, borderBottomWidth: 0.6, borderBottomColor: '#334C78', gap: 12 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  logo: { width: 21, height: 21, objectFit: 'contain' },
  wordmark: { fontSize: 14, lineHeight: 1.1, fontWeight: 700, letterSpacing: -0.5, color: PAPER },
  stamp: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '68%' },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#60A5FA' },
  web: { fontSize: 8, color: MUTED, textDecoration: 'none' },
  flag: { color: MUTED, fontSize: 8, fontWeight: 700, textAlign: 'right' },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexGrow: 1, paddingBottom: 17, gap: 20 },
  titleBlock: { flex: 1 },
  title: { fontSize: 39, fontWeight: 700, letterSpacing: -1.8, lineHeight: 1.04, color: PAPER },
  reference: { color: MUTED, fontSize: 10, marginTop: 4, fontWeight: 600, letterSpacing: 0.45 },
  titleTag: { color: MUTED, fontSize: 8.5, marginTop: 4 },
  dates: { width: 151, paddingBottom: 3 },
  dateLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 5, gap: 8 },
  dateLabel: { color: MUTED, fontSize: 8, flexGrow: 1 },
  dateValue: { color: PAPER, fontSize: 9.2, fontWeight: 600, textAlign: 'right', maxWidth: '61%' },
  overdue: { color: '#FECACA' },
  partyRow: { flexDirection: 'row', gap: 27, marginBottom: 23, paddingHorizontal: 5 },
  party: { width: '50%', flexShrink: 1 },
  kicker: { fontSize: 8.2, fontWeight: 600, letterSpacing: 0.6, color: BLUE, marginBottom: 6 },
  partyName: { fontSize: 12, fontWeight: 700, marginBottom: 3 },
  partyLine: { fontSize: 9, color: SECONDARY, marginBottom: 1.5 },
  status: { fontSize: 8, fontWeight: 700, marginTop: 4, color: MUTED },
  table: { marginBottom: 17 },
  tableHead: { flexDirection: 'row', paddingHorizontal: 11, paddingVertical: 8, backgroundColor: CLOUD, borderTopWidth: 1, borderTopColor: BLUE, borderBottomWidth: 0.6, borderBottomColor: BORDER },
  tableRow: { flexDirection: 'row', paddingHorizontal: 11, paddingTop: 10, paddingBottom: 11, borderBottomWidth: 0.6, borderBottomColor: BORDER },
  desc: { flex: 5, paddingRight: 10 },
  quantity: { flex: 0.9, textAlign: 'center' },
  unit: { flex: 2, textAlign: 'right', paddingRight: 7 },
  lineTotal: { flex: 2, textAlign: 'right' },
  headText: { fontSize: 8.3, fontWeight: 700, color: BLUE },
  itemText: { fontSize: 9.4, fontWeight: 600 },
  itemNote: { fontSize: 8.4, color: SECONDARY, marginTop: 2 },
  numeric: { fontSize: 9.4, color: SECONDARY },
  numericTotal: { fontSize: 9.4, fontWeight: 700 },
  totalsWrap: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'flex-start', gap: 23, marginBottom: 19 },
  totals: { width: 205 },
  sumLine: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 3, paddingVertical: 4, gap: 7 },
  sumLabel: { fontSize: 9, color: SECONDARY },
  sumAmount: { fontSize: 9.3, fontWeight: 600 },
  grand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingVertical: 10, paddingHorizontal: 11, backgroundColor: CLOUD, color: BLUE, borderRadius: 7, gap: 7 },
  grandLabel: { fontSize: 9.5, fontWeight: 600, flexShrink: 1 },
  grandAmount: { fontSize: 21, fontWeight: 700, letterSpacing: -0.65 },
  payment: { flex: 1, borderWidth: 0.7, borderColor: BORDER, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 12 },
  paymentValue: { fontSize: 9.2, fontWeight: 600, marginBottom: 5 },
  note: { fontSize: 8.3, lineHeight: 1.45, color: SECONDARY, marginBottom: 7 },
  notes: { borderTopWidth: 0.7, borderTopColor: BORDER, paddingTop: 9, marginBottom: 10 },
  footer: { position: 'absolute', bottom: 17, left: 42, right: 42, height: 25, borderTopWidth: 0.7, borderTopColor: BORDER, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  footerText: { fontSize: 7.6, color: SECONDARY, textDecoration: 'none' },
  footerRef: { fontSize: 7.6, color: SECONDARY, textAlign: 'right' },
});

const LOGO_PATH = path.join(process.cwd(), 'public', 'brand', 'icon_outline_white_v2.png');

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
        <View style={s.hero} wrap={false}>
          <Svg width={511.28} height={141} viewBox="0 0 511.28 141" style={s.artwork}>
            <Defs>
              <LinearGradient id="intrict-hero" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#172554" />
                <Stop offset="58%" stopColor="#020617" />
                <Stop offset="100%" stopColor="#1E1B4B" />
              </LinearGradient>
            </Defs>
            <Rect width={511.28} height={141} rx={13} fill="url(#intrict-hero)" />
            <Path d="M296 141 410 27h101 M321 141 435 27h76 M346 141 460 27h51" stroke="#60A5FA" strokeWidth={0.7} strokeOpacity={0.24} fill="none" />
          </Svg>
          <View style={s.brandRow}>
            <View style={s.brand}>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image src={LOGO_PATH} style={s.logo} />
              <Text style={s.wordmark}>{seller.name}</Text>
            </View>
            <View style={s.stamp}>
              <View style={s.dot} />
              {banner ? <Text style={s.flag}>{banner}</Text> : <Link src={seller.website} style={s.web}>{website}</Link>}
            </View>
          </View>
          <View style={s.titleRow}>
            <View style={s.titleBlock}>
              <Text style={s.title}>{documentTitle}</Text>
              {!isDraft && <Text style={s.reference}>{invoice.invoice_number}</Text>}
              {isCreditNote && linkedInvoiceNumber && (
                <Text style={s.titleTag}>{t.creditNoteRef} {linkedInvoiceNumber}</Text>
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
          {showPayment && (
            <View style={s.payment}>
              <Text style={s.kicker}>{lang === 'en' ? 'Payment details' : 'Betalingsgegevens'}</Text>
              <Text style={s.partyLine}>{t.beneficiary}</Text>
              <Text style={s.paymentValue}>{seller.name} {seller.legal_form}</Text>
              <Text style={s.partyLine}>{t.iban}{seller.bic ? ' / BIC' : ''}</Text>
              <Text style={s.paymentValue}>{fmtIban(seller.iban)}{seller.bic ? ` · ${seller.bic}` : ''}</Text>
              <Text style={s.partyLine}>{t.communication}</Text>
              <Text style={s.paymentValue}>{ref}</Text>
              <Text style={s.note}>{t.paymentNote(seller.payment_days, formattedDueDate)}</Text>
            </View>
          )}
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
