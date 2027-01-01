-- Owner-managed property inventory for the public website and CRM.
create table if not exists public.property_listings (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 3 and 140),
  property_type text not null check (char_length(btrim(property_type)) between 2 and 60),
  listing_type text not null check (listing_type in ('sale','rent','lease')),
  location text not null check (char_length(btrim(location)) between 2 and 180),
  price text not null check (char_length(btrim(price)) between 1 and 80),
  area text not null check (char_length(btrim(area)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 3000),
  image_url text not null default '' check (image_url = '' or image_url ~ '^https://'),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.property_listings enable row level security;

drop policy if exists "Published property listings are public" on public.property_listings;
create policy "Published property listings are public"
  on public.property_listings for select to anon, authenticated
  using (is_published = true);

drop policy if exists "CRM admins manage property listings" on public.property_listings;
create policy "CRM admins manage property listings"
  on public.property_listings for all to authenticated
  using (exists (
    select 1 from private.crm_admins a
    where a.user_id = (select auth.uid()) and a.enabled = true
  ))
  with check (exists (
    select 1 from private.crm_admins a
    where a.user_id = (select auth.uid()) and a.enabled = true
  ));

grant select on public.property_listings to anon, authenticated;
grant insert, update, delete on public.property_listings to authenticated;
