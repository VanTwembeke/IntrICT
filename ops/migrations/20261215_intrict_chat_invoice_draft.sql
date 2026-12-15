BEGIN;

-- Not an exposed Data API schema. The connected operations account already has SQL
-- access; this entry point makes its intended draft-only operation transactional.
CREATE SCHEMA intrict_ops AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA intrict_ops FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION intrict_ops.create_one_off_invoice_draft(request_id uuid, details jsonb)
RETURNS TABLE (invoice_id uuid, draft_reference text, subtotal numeric, vat_amount numeric, total numeric)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  customer_name text := nullif(btrim(details->>'name'), '');
  customer_company text := nullif(btrim(details->>'company'), '');
  customer_email text := nullif(btrim(details->>'email'), '');
  customer_vat text := nullif(btrim(details->>'vat_number'), '');
  customer_address text := nullif(btrim(details->>'address'), '');
  customer_postcode text := nullif(btrim(details->>'postal_code'), '');
  customer_city text := nullif(btrim(details->>'city'), '');
  description_text text := nullif(btrim(details->>'description'), '');
  notes_text text := nullif(btrim(details->>'notes'), '');
  doc_language text := coalesce(details->>'language', 'nl');
  issue_on date := coalesce((details->>'issue_date')::date, (now() AT TIME ZONE 'Europe/Brussels')::date);
  due_on date := coalesce((details->>'due_date')::date, issue_on + 30);
  ex_vat numeric := (details->>'amount_ex_vat')::numeric;
  tax_rate numeric := (details->>'vat_rate')::numeric;
  tax_amount numeric := round(ex_vat * tax_rate / 100, 2);
  reference text := 'DRAFT-NOX-' || upper(replace(request_id::text, '-', ''));
  did_insert uuid;
BEGIN
  IF request_id IS NULL OR details IS NULL OR jsonb_typeof(details) <> 'object'
    OR (customer_name IS NULL AND customer_company IS NULL) OR description_text IS NULL
    OR ex_vat IS NULL OR tax_rate IS NULL OR ex_vat <= 0 OR ex_vat > 1000000 OR ex_vat <> round(ex_vat, 2)
    OR tax_rate < 0 OR tax_rate > 100 OR tax_rate <> round(tax_rate, 2) OR (tax_rate = 0 AND notes_text IS NULL)
    OR length(description_text) > 500 OR length(notes_text) > 3000
    OR length(customer_name) > 200 OR length(customer_company) > 200
    OR length(customer_vat) > 32 OR length(customer_address) > 300
    OR length(customer_postcode) > 20 OR length(customer_city) > 150
    OR (customer_email IS NOT NULL AND (length(customer_email) > 254 OR customer_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'))
    OR doc_language NOT IN ('nl', 'en') OR NOT isfinite(issue_on) OR NOT isfinite(due_on) OR due_on < issue_on
  THEN RAISE EXCEPTION 'Invalid one-off invoice draft details' USING ERRCODE = '22023';
  END IF;

  -- Never match to a portal account and never invoke sending. A retry of the
  -- same operation returns precisely the already-created draft or fails closed.
  INSERT INTO public.invoices (
    id, invoice_number, profile_id, dossier_id, status, issue_date, due_date,
    subtotal, vat_rate, vat_amount, total, notes, is_recurring, language, type,
    guest_name, guest_email, guest_company, guest_vat_number, guest_address, guest_postal_code, guest_city
  ) VALUES (
    request_id, reference, NULL, NULL, 'draft', issue_on, due_on,
    ex_vat, tax_rate, tax_amount, ex_vat + tax_amount, notes_text, false, doc_language, 'invoice',
    customer_name, customer_email, customer_company, customer_vat, customer_address, customer_postcode, customer_city
  ) ON CONFLICT (id) DO NOTHING RETURNING id INTO did_insert;

  IF did_insert IS NOT NULL THEN
    INSERT INTO public.invoice_items (invoice_id, description, quantity, unit_price, total)
    VALUES (request_id, description_text, 1, ex_vat, ex_vat);
  ELSIF NOT EXISTS (
    SELECT 1 FROM public.invoices i JOIN public.invoice_items l ON l.invoice_id = i.id
    WHERE i.id = request_id AND i.invoice_number = reference AND i.status = 'draft' AND i.type = 'invoice'
      AND NOT i.is_recurring AND i.profile_id IS NULL AND i.dossier_id IS NULL
      AND i.issue_date = issue_on AND i.due_date = due_on AND i.subtotal = ex_vat AND i.vat_rate = tax_rate
      AND i.language = doc_language AND i.notes IS NOT DISTINCT FROM notes_text
      AND i.guest_name IS NOT DISTINCT FROM customer_name AND i.guest_company IS NOT DISTINCT FROM customer_company
      AND i.guest_email IS NOT DISTINCT FROM customer_email AND i.guest_vat_number IS NOT DISTINCT FROM customer_vat
      AND i.guest_address IS NOT DISTINCT FROM customer_address AND i.guest_postal_code IS NOT DISTINCT FROM customer_postcode
      AND i.guest_city IS NOT DISTINCT FROM customer_city
      AND l.description = description_text AND l.quantity = 1 AND l.unit_price = ex_vat
      AND 1 = (SELECT count(*) FROM public.invoice_items only_line WHERE only_line.invoice_id = i.id)
  ) THEN RAISE EXCEPTION 'Draft already exists with different details or is no longer a draft' USING ERRCODE = '23505';
  END IF;

  RETURN QUERY SELECT request_id, reference, ex_vat, tax_amount, ex_vat + tax_amount;
END;
$function$;

REVOKE ALL ON FUNCTION intrict_ops.create_one_off_invoice_draft(uuid, jsonb) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION intrict_ops.create_one_off_invoice_draft(uuid, jsonb) TO postgres;

COMMIT;
