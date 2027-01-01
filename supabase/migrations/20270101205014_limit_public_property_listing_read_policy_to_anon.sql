-- Public website uses the anon key. Authenticated access is reserved for enabled CRM admins.
drop policy if exists "Published property listings are public" on public.property_listings;
create policy "Published property listings are public"
  on public.property_listings
  for select
  to anon
  using (is_published = true);
