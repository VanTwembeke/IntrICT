const guestFields = [
  'guest_name', 'guest_company', 'guest_email', 'guest_vat_number',
  'guest_address', 'guest_postal_code', 'guest_city', 'guest_phone',
] as const;
type GuestField = (typeof guestFields)[number];

export function validateStandaloneInvoice(body: Partial<Record<GuestField, unknown>> & {
  profile_id?: unknown;
  dossier_id?: unknown;
  send_email?: unknown;
}) {
  if (body.profile_id != null || body.dossier_id != null) {
    return 'Een factuur zonder portaalaccount kan niet tegelijk aan een bestaand dossier of profiel gekoppeld zijn.';
  }
  if (guestFields.some((field) => body[field] != null && typeof body[field] !== 'string')) {
    return 'Vul de klantgegevens in als tekst.';
  }
  const supplied = (field: GuestField) => {
    const value = body[field];
    return typeof value === 'string' && value.trim().length > 0;
  };
  if (!supplied('guest_name') && !supplied('guest_company')) {
    return 'Vul de naam van de klant of de bedrijfsnaam in.';
  }
  if (body.send_email === true && !supplied('guest_email')) {
    return 'Vul een e-mailadres in om de factuur te verzenden.';
  }
  if (supplied('guest_email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.guest_email).trim())) {
    return 'Vul een geldig e-mailadres in of laat dit veld leeg.';
  }
  return null;
}
