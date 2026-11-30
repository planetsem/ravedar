-- RAVEDAR: database, permissions and automatic imports
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ───────────────────────── Raves ─────────────────────────
create table public.events (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  starts_at    timestamptz not null,
  ends_at      timestamptz,
  venue        text not null,
  city         text not null,
  lat          double precision,
  lng          double precision,
  genres       text[] not null default '{}',
  lineup       text[] not null default '{}',
  image_url    text,
  ticket_url   text,
  presale_at   timestamptz,
  presale_url  text,
  price_from   numeric(8,2),
  min_age      int,
  organizer    text,
  description  text,
  source       text not null check (source in ('ticketmaster','website','organizer','admin')),
  source_url   text,
  external_id  text,
  status       text not null default 'published' check (status in ('published','hidden')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (source, external_id)
);
create index events_starts_at_idx on public.events (starts_at) where status = 'published';
create index events_city_idx on public.events (city);
create index events_genres_idx on public.events using gin (genres);

alter table public.events enable row level security;
create policy "anyone can read published raves" on public.events
  for select using (status = 'published');
-- writes are done only by the importers (service role) and admins

-- ───────────────────────── Submissions ─────────────────────────
create table public.event_submissions (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) between 2 and 120),
  starts_at     timestamptz not null,
  venue         text not null,
  city          text not null,
  genres        text[] not null default '{}',
  lineup        text[] not null default '{}',
  ticket_url    text,
  presale_at    timestamptz,
  image_url     text,
  organizer     text,
  contact_email text not null,
  description   text check (char_length(description) <= 2000),
  status        text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at    timestamptz not null default now()
);
alter table public.event_submissions enable row level security;
create policy "anyone can submit a rave" on public.event_submissions
  for insert with check (status = 'pending');

-- Approve from the Supabase SQL editor: select public.approve_submission('<id>');
create or replace function public.approve_submission(sub_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare s public.event_submissions; new_id uuid;
begin
  select * into s from public.event_submissions where id = sub_id and status = 'pending';
  if not found then raise exception 'Submission not found or already processed'; end if;
  insert into public.events (title, starts_at, venue, city, genres, lineup, ticket_url, presale_at, image_url, organizer, description, source, external_id)
  values (s.title, s.starts_at, s.venue, s.city, s.genres, s.lineup, s.ticket_url, s.presale_at, s.image_url, s.organizer, s.description, 'organizer', s.id::text)
  returning id into new_id;
  update public.event_submissions set status = 'approved' where id = sub_id;
  return new_id;
end $$;
revoke execute on function public.approve_submission(uuid) from public, anon, authenticated;

-- ───────────────────────── Favourites ─────────────────────────
create table public.favorites (
  user_id    uuid not null references auth.users on delete cascade,
  event_id   uuid not null references public.events on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
alter table public.favorites enable row level security;
create policy "read own favourites"      on public.favorites for select using (auth.uid() = user_id);
create policy "add own favourites" on public.favorites for insert with check (auth.uid() = user_id);
create policy "delete own favourites"    on public.favorites for delete using (auth.uid() = user_id);

-- ───────────────────────── Websites to import ─────────────────────────
-- Only sites of clubs/organisers that gave permission (permission = true).
-- The importer reads the schema.org Event data they publish themselves for Google.
create table public.sources (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  url         text not null unique,
  permission  boolean not null default false,
  enabled     boolean not null default true,
  notes       text,
  last_run    timestamptz,
  last_count  int,
  last_error  text
);
alter table public.sources enable row level security; -- no policies: service role only

-- ───────────────────────── Clean up old raves ─────────────────────────
create or replace function public.hide_past_events() returns void language sql as $$
  update public.events set status = 'hidden'
  where status = 'published' and coalesce(ends_at, starts_at + interval '12 hours') < now() - interval '1 day';
$$;

-- ───────────────────────── Scheduling (cron) ─────────────────────────
-- First store your project URL and service key in the vault (see README).
select cron.schedule('import-ticketmaster', '15 */6 * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/import-ticketmaster',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'))
  );
$$);
select cron.schedule('import-websites', '45 */6 * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/import-websites',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'))
  );
$$);
select cron.schedule('hide-past-events', '0 5 * * *', $$ select public.hide_past_events(); $$);
