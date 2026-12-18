-- Step 6: analytics events, delivery rate limits, My Connections

create table public.contact_delivery_events (
  id bigint generated always as identity primary key,
  card_id uuid references public.nfc_cards(id) on delete cascade,
  channel text not null check (channel in ('email', 'sms')),
  recipient_hash text not null,   -- hashed: we never store the recipient's address/number
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index on public.contact_delivery_events (card_id, created_at);
create index on public.contact_delivery_events (recipient_hash, created_at);
create index on public.contact_delivery_events (ip_hash, created_at);
alter table public.contact_delivery_events enable row level security;
create policy delivery_owner_read on public.contact_delivery_events for select
  using (exists (select 1 from public.nfc_cards c where c.id = card_id and c.owner_id = auth.uid()));

-- Atomically checks limits AND records the attempt: 10/card/hour, 3/recipient/day, 5/ip/hour
create function public.allow_delivery(p_token text, p_channel text, p_recipient_hash text, p_ip_hash text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_card uuid;
begin
  select id into v_card from nfc_cards where card_token = p_token and status = 'active';
  if v_card is null then return false; end if;
  if (select count(*) from contact_delivery_events where card_id = v_card and created_at > now() - interval '1 hour') >= 10
  or (select count(*) from contact_delivery_events where recipient_hash = p_recipient_hash and created_at > now() - interval '1 day') >= 3
  or (select count(*) from contact_delivery_events where ip_hash = p_ip_hash and created_at > now() - interval '1 hour') >= 5
  then return false; end if;
  insert into contact_delivery_events (card_id, channel, recipient_hash, ip_hash) values (v_card, p_channel, p_recipient_hash, p_ip_hash);
  return true;
end $$;
revoke all on function public.allow_delivery(text, text, text, text) from public;
grant execute on function public.allow_delivery(text, text, text, text) to anon, authenticated;

-- Tap / download analytics
create function public.record_event(p_token text, p_type text) returns void
language sql security definer set search_path = public as $$
  insert into analytics_events (card_id, profile_id, event_type)
  select c.id, c.selected_profile_id, p_type from nfc_cards c
  where c.card_token = p_token and c.status = 'active' and p_type in ('view', 'vcard', 'delivery')
$$;
revoke all on function public.record_event(text, text) from public;
grant execute on function public.record_event(text, text) to anon, authenticated;

-- My Connections: recipients with an account keep a snapshot of the contact
create table public.saved_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  source_card_id uuid references public.nfc_cards(id) on delete set null,
  display_name text not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, source_card_id)
);
alter table public.saved_connections enable row level security;
create policy connections_owner on public.saved_connections for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create function public.save_connection(p_token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_card uuid; v_snap jsonb; v_id uuid;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  v_snap := public.get_public_card(p_token);
  if v_snap is null then return null; end if;
  select id into v_card from nfc_cards where card_token = p_token;
  insert into saved_connections (user_id, source_card_id, display_name, snapshot)
  values (auth.uid(), v_card, v_snap->>'display_name', v_snap)
  on conflict (user_id, source_card_id) do update set snapshot = excluded.snapshot, display_name = excluded.display_name
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.save_connection(text) from public, anon;
grant execute on function public.save_connection(text) to authenticated;
