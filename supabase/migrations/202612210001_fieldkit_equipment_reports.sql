-- FieldKit Pro: private, per-user report ingestion.
-- Apply with Supabase SQL Editor or Supabase CLI after reviewing the project settings.
create table if not exists public.equipment_reports (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  app_version text not null default 'unknown',
  report_type text not null default 'complete_equipment_interface',
  payload jsonb not null,
  nameplate_photo_path text,
  processing_status text not null default 'received'
    check (processing_status in ('received','queued','analysing','review_required','action_created','completed','failed')),
  analysis jsonb,
  email_notified_at timestamptz,
  created_server_at timestamptz not null default now()
);
create index if not exists equipment_reports_owner_created_idx
  on public.equipment_reports(owner_id, created_at desc);
create index if not exists equipment_reports_status_idx
  on public.equipment_reports(processing_status, created_server_at);

alter table public.equipment_reports enable row level security;
revoke all on public.equipment_reports from anon;
grant select on public.equipment_reports to authenticated;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='equipment_reports' and policyname='users_read_own_equipment_reports') then
    create policy users_read_own_equipment_reports on public.equipment_reports
      for select to authenticated using (auth.uid() = owner_id);
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fieldkit-private-nameplates','fieldkit-private-nameplates',false,8388608,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false, file_size_limit=8388608,
  allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists fieldkit_users_read_own_nameplates on storage.objects;
create policy fieldkit_users_read_own_nameplates on storage.objects
  for select to authenticated using (
    bucket_id='fieldkit-private-nameplates' and (storage.foldername(name))[1]=auth.uid()::text
  );

-- Inserts are performed by the Edge Function using its server-only service-role key
-- after it validates the caller's JWT. Never expose the service-role key in the PWA.

-- Human-review queue for suggested corrective actions. No equipment commands are executed.
create table if not exists public.equipment_report_actions (
  id uuid primary key default gen_random_uuid(),
  report_id text not null references public.equipment_reports(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  source_key text not null unique,
  action text not null,
  priority text not null check (priority in ('low','medium','high','urgent')),
  requires_qualified_technician boolean not null default true,
  status text not null default 'pending_review'
    check (status in ('pending_review','approved','assigned','in_progress','completed','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists equipment_report_actions_owner_status_idx
  on public.equipment_report_actions(owner_id, status, created_at desc);
alter table public.equipment_report_actions enable row level security;
revoke all on public.equipment_report_actions from anon;
grant select, update, delete on public.equipment_report_actions to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='equipment_report_actions' and policyname='users_read_own_report_actions') then
    create policy users_read_own_report_actions on public.equipment_report_actions
      for select to authenticated using (auth.uid() = owner_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='equipment_report_actions' and policyname='users_update_own_report_actions') then
    create policy users_update_own_report_actions on public.equipment_report_actions
      for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='equipment_report_actions' and policyname='users_delete_own_report_actions') then
    create policy users_delete_own_report_actions on public.equipment_report_actions
      for delete to authenticated using (auth.uid() = owner_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='equipment_reports' and policyname='users_delete_own_equipment_reports') then
    create policy users_delete_own_equipment_reports on public.equipment_reports
      for delete to authenticated using (auth.uid() = owner_id);
  end if;
end $$;
grant delete on public.equipment_reports to authenticated;

drop policy if exists fieldkit_users_delete_own_nameplates on storage.objects;
create policy fieldkit_users_delete_own_nameplates on storage.objects
  for delete to authenticated using (
    bucket_id='fieldkit-private-nameplates' and (storage.foldername(name))[1]=auth.uid()::text
  );
