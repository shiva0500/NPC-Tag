-- Step 2: core schema, RLS and public card resolver
create extension if not exists pgcrypto;

create type account_type as enum ('individual', 'business');
create type card_status  as enum ('inactive', 'active', 'lost');

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text, email text, account_type account_type not null default 'individual',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete cascade,
  name text not null, logo_url text, created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  title text not null,                       -- private label, e.g. "Freelance"
  slug text not null,
  display_name text not null,
  job_title text, company text, phone text, email text, website text, bio text, photo_url text,
  public_fields text[] not null default array['display_name','job_title','company'],
  is_published boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, slug)
);

create table public.profile_links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  platform text not null, url text not null check (url ~* '^https?://'), position int not null default 0
);

create table public.nfc_cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.users(id) on delete set null,   -- null = unassigned inventory
  card_token text not null unique
    default translate(encode(gen_random_bytes(16), 'base64'), '+/=', '-_'),
  status card_status not null default 'inactive',
  selected_profile_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.analytics_events (
  id bigint generated always as identity primary key,
  card_id uuid references public.nfc_cards(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  event_type text not null, created_at timestamptz not null default now()
);

create index on public.profiles (user_id);
create index on public.nfc_cards (owner_id);

-- Auto-create public.users row on signup
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, name) values (new.id, new.email, new.raw_user_meta_data->>'name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.users            enable row level security;
alter table public.businesses       enable row level security;
alter table public.profiles         enable row level security;
alter table public.profile_links    enable row level security;
alter table public.nfc_cards        enable row level security;
alter table public.analytics_events enable row level security;

create function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select is_admin from public.users where id = auth.uid()), false) $$;

create policy users_self     on public.users      for select using (id = auth.uid() or public.is_admin());
create policy users_update   on public.users      for update using (id = auth.uid()) with check (id = auth.uid() and is_admin = false);
create policy biz_owner      on public.businesses for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy profiles_owner on public.profiles   for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy links_owner    on public.profile_links for all
  using (exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid()))
  with check (exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid()));
-- Owners can READ their cards; changes go through functions below. Admins manage inventory.
create policy cards_owner_read on public.nfc_cards for select using (owner_id = auth.uid() or public.is_admin());
create policy cards_admin_all  on public.nfc_cards for all using (public.is_admin()) with check (public.is_admin());
create policy events_owner_read on public.analytics_events for select
  using (exists (select 1 from public.nfc_cards c where c.id = card_id and c.owner_id = auth.uid()));

-- Owner switches which profile a card shows (token & status stay untouchable)
create function public.set_selected_profile(p_card_id uuid, p_profile_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from nfc_cards where id = p_card_id and owner_id = auth.uid())
     or not exists (select 1 from profiles where id = p_profile_id and user_id = auth.uid()) then
    raise exception 'not allowed';
  end if;
  update nfc_cards set selected_profile_id = p_profile_id where id = p_card_id;
end $$;

-- Owner marks a card lost (one-way; reactivation is admin-only)
create function public.report_card_lost(p_card_id uuid) returns void
language sql security definer set search_path = public as
$$ update nfc_cards set status = 'lost' where id = p_card_id and owner_id = auth.uid() $$;

-- Public resolver used by /c/[token]: returns ONLY fields the owner chose to publish
create function public.get_public_card(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'display_name', p.display_name,
    'job_title', case when 'job_title' = any(p.public_fields) then p.job_title end,
    'company',   case when 'company'   = any(p.public_fields) then p.company end,
    'phone',     case when 'phone'     = any(p.public_fields) then p.phone end,
    'email',     case when 'email'     = any(p.public_fields) then p.email end,
    'website',   case when 'website'   = any(p.public_fields) then p.website end,
    'bio',       case when 'bio'       = any(p.public_fields) then p.bio end,
    'photo_url', case when 'photo_url' = any(p.public_fields) then p.photo_url end,
    'links', case when 'links' = any(p.public_fields)
      then coalesce((select jsonb_agg(jsonb_build_object('platform', l.platform, 'url', l.url) order by l.position)
                     from profile_links l where l.profile_id = p.id), '[]'::jsonb)
      else '[]'::jsonb end)
  from nfc_cards c join profiles p on p.id = c.selected_profile_id
  where c.card_token = p_token and c.status = 'active' and p.is_published
$$;
revoke all on function public.get_public_card(text) from public;
grant execute on function public.get_public_card(text) to anon, authenticated;
