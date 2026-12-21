# FieldKit Pro — complete equipment report backend

## What Send Report submits
The PWA builds one `complete_equipment_interface` payload from all visible equipment-form fields, OCR status/raw OCR text, and the current nameplate image when present. The Edge Function stores the structured report as JSONB and moves the original image into a private Storage bucket. The browser queue remains the offline fallback.

## Current limitation
This repository contains the secure backend scaffold, not a connected Supabase project. Cloud delivery is not active until an owner creates/configures a Supabase project, applies the migration, deploys the Edge Function, configures allowed origin and auth, and supplies a valid short-lived user access token to `window.FKStorage.accessToken`. The app must never contain the service-role key. Do not claim a report was delivered unless the endpoint returns success.

## Deployment sequence
1. Create a Supabase project and keep its project URL, anon key and service-role key private in the appropriate settings.
2. Apply `migrations/202612210001_fieldkit_equipment_reports.sql`.
3. Deploy `functions/submit-equipment-report/index.ts` as `submit-equipment-report`.
4. Set Edge Function secret `FIELDKIT_ALLOWED_ORIGIN` to the exact production PWA origin (no wildcard). Supabase supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in the function environment.
5. Configure exact CORS origin and add the authenticated sign-in/session values in the app Cloud reporting section. The app stores the public project URL and publishable key locally; its refresh token is session-scoped. Set:
   - `window.FKStorage.reportEndpoint = "https://PROJECT_REF.supabase.co/functions/v1/submit-equipment-report"`
   - `window.FKStorage.accessToken = <current authenticated user's access token>`
6. Test with two separate accounts and verify neither can read the other's reports or nameplate photos.
7. Configure a database webhook/queue consumer or scheduled Edge Function to process rows with `processing_status='received'`. The optional AI analysis worker is included as source but is not deployed or connected by this scaffold. Configure its Gemini model/key, a database INSERT webhook, retention, cost limits, human review and safety policy before enabling it.

## Privacy and safety
- Report payloads may include site identifiers, serial numbers, OCR text and equipment images. Obtain user consent, publish a clear privacy notice, define retention/deletion/export procedures, and restrict staff access.
- Do not upload customer personal data or facility-sensitive details unless necessary and authorised.
- AI output must be advisory. Never autonomously operate equipment, approve electrical/refrigerant/gas work, or close safety-critical corrective actions. Require a qualified technician's approval and preserve an audit trail.
- Configure backups, rate limits, request-size limits, monitoring and incident response before production.

## Acceptance tests
- Offline Send Report persists a complete payload and does not claim cloud delivery.
- Online authenticated Send Report stores the full unit payload and optional photo once (idempotent report ID).
- Invalid/expired JWT and wrong origin are rejected.
- Account A cannot read Account B's reports or photos.
- Network retry does not duplicate reports.
- Image upload failure is visible and does not silently discard the report.
