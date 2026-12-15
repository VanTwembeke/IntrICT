# IntrICT invoice draft operations

This private database operation creates a one-line **draft** for an explicitly requested one-off invoice. It is not a public API, does not associate an account or look up a client, and cannot issue or send anything. It relies on the existing authenticated SQL operations connection, not a new token. Install the migration through Supabase before use; it grants no access to the browser or the public Data API. The invoice appears in the administrator invoice list.

Pass a stable request UUID and the following JSON to `intrict_ops.create_one_off_invoice_draft(uuid, jsonb)` using bound parameters or safely encoded JSON. Read back only the returned reference and amounts for this specific request.

- `name` or `company`, and `description`
- `amount_ex_vat` (euros, maximum two decimal places) and the explicitly established `vat_rate`
- Optional billing snapshot: `email`, `vat_number`, `address`, `postal_code`, `city`
- Optional `issue_date` (defaults to today in Brussels), `due_date` (defaults to 30 days later), `language` (nl or en), and `notes` (include the tax reason if zero VAT).

The draft reference is not an official invoice number. Reusing the same request UUID and fields is safe; if the request has changed or the draft is no longer a matching draft, stop and inspect before proceeding. Draft creation and its line are atomic.

For issuance, verify the existing accounting number series and the correct tax treatment and channel. For domestic Belgian B2B in scope, use structured e-invoicing; an emailed PDF alone is not sufficient. For a PDF-eligible recipient, verify their details, show the owner the draft email and PDF and obtain send approval before using the connected business mailbox. Do not mark the draft as sent unless the official invoice was actually issued and dispatch was confirmed. This migration does not enable issuance or dispatch.
