-- Multiple photos/flyers per rave
alter table public.events add column if not exists images text[] not null default '{}';
alter table public.event_submissions add column if not exists images text[] not null default '{}';

create or replace function public.approve_submission(sub_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare s public.event_submissions; new_id uuid;
begin
  select * into s from public.event_submissions where id = sub_id and status = 'pending';
  if not found then raise exception 'Submission not found or already processed'; end if;
  insert into public.events (title, starts_at, venue, city, genres, lineup, ticket_url, presale_at, image_url, images, organizer, description, source, external_id)
  values (s.title, s.starts_at, s.venue, s.city, s.genres, s.lineup, s.ticket_url, s.presale_at, s.image_url, s.images, s.organizer, s.description, 'organizer', s.id::text)
  returning id into new_id;
  update public.event_submissions set status = 'approved' where id = sub_id;
  return new_id;
end $$;
revoke execute on function public.approve_submission(uuid) from public, anon, authenticated;
