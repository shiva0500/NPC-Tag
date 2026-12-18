-- Step 5: claiming, pausing cards

-- Owner claims an unassigned card by its secret token (from the card link or activation code)
create function public.claim_card(p_token text) returns uuid
language sql security definer set search_path = public as $$
  update nfc_cards set owner_id = auth.uid(), status = 'active'
  where card_token = p_token and owner_id is null and status = 'inactive' and auth.uid() is not null
  returning id
$$;
revoke all on function public.claim_card(text) from public, anon;
grant execute on function public.claim_card(text) to authenticated;

-- Owner pauses / resumes a card (lost cards can only be reactivated by an admin)
create function public.set_card_active(p_card_id uuid, p_active boolean) returns void
language sql security definer set search_path = public as $$
  update nfc_cards set status = case when p_active then 'active'::card_status else 'inactive'::card_status end
  where id = p_card_id and owner_id = auth.uid() and status in ('active', 'inactive')
$$;
revoke all on function public.set_card_active(uuid, boolean) from public, anon;
grant execute on function public.set_card_active(uuid, boolean) to authenticated;

revoke all on function public.set_selected_profile(uuid, uuid) from public, anon;
grant execute on function public.set_selected_profile(uuid, uuid) to authenticated;
revoke all on function public.report_card_lost(uuid) from public, anon;
grant execute on function public.report_card_lost(uuid) to authenticated;
