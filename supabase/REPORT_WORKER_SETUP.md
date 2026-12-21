# Automatic report analysis worker

The analysis worker is optional and disabled until explicitly configured. It reads a newly inserted report, calls Gemini using a server-side API key, and writes an advisory analysis back to `equipment_reports`. It never controls equipment or marks a corrective action as executed.

## Configure
1. Deploy both functions using the Supabase CLI.
2. Set Edge Function secrets: `REPORT_WORKER_SECRET`, `GEMINI_API_KEY`, and `GEMINI_MODEL`. For optional email alerts, also set `RESEND_API_KEY` and `ALERT_FROM_EMAIL` and verify the sending domain with Resend. Never put these in the PWA or GitHub.
3. In Supabase Database Webhooks, create an INSERT webhook on `public.equipment_reports` targeting the `analyse-equipment-report` Edge Function. Add header `x-fieldkit-worker-secret` with the same secret value. Send the inserted row JSON as the body.
4. Confirm the function updates a test report to `review_required` and writes an analysis object.
5. Configure provider data-processing terms, retention and regional data-transfer review before sending customer/site data to an AI provider.

## Operational safeguards
- The output is advisory and requires a qualified technician's review.
- Urgent safety flags must trigger human escalation; they must not cause automatic control changes.
- Do not auto-close, auto-dispatch, or execute safety-critical repairs based only on model output.
- Monitor failed jobs and retry them with a bounded retry policy.
- Optional email alerts are sent only when the technician checks the email opt-in box; the email contains a short summary and action/safety-flag counts, not site, serial or photo details. SMS, push alerts and work-order integrations are not included.
