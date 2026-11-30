-- Flat 10% brand fee on every booking (Decision, Luke, 2026-11-30: "scrap the lowering percentage and keep it at 10% flat").
-- The repeat-booking tiers (7% from the 2nd booking, 5% from the 5th) and the 5% booking-link rate are gone.
-- Founding pilot brands pay no Embr fee on their first booking (see below).
-- Bookings already made keep the fee they were made at (fee_rate is stored on each booking).
-- The old settings columns stay (set to 10%) so nothing that reads them breaks; only fee_first is used now.
-- The pay-later charge for brands who pay through Billie is separate and not part of this fee.

alter table public.settings
  alter column fee_repeat set default 0.10,
  alter column fee_loyal set default 0.10,
  alter column fee_link set default 0.10;
update public.settings set fee_repeat = fee_first, fee_loyal = fee_first, fee_link = fee_first where id = 1;

-- Founding pilot brands pay no Embr fee on their first booking (Decision, Luke, 2026-11-30).
-- A founding brand is one that joined while settings.founding_open is on (on for the whole pilot; staff
-- turn it off to stop new brands counting as founding). Their first booking is the first one that isn't
-- declined, withdrawn or cancelled: if that offer falls through, the next booking is still fee-free.
alter table public.settings add column founding_open boolean not null default true;
alter table public.brands add column founding boolean not null default true;

create or replace function public._brand_founding() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.founding := coalesce((select founding_open from settings where id = 1), false);
  return new;
end $$;
drop trigger if exists brands_founding on public.brands;
create trigger brands_founding before insert on public.brands for each row execute function public._brand_founding();

create or replace function public._founding_free(p_brand uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select founding from brands where id = p_brand), false)
     and not exists (select 1 from bookings where brand_id = p_brand and status not in ('declined', 'withdrawn', 'cancelled')) $$;

create or replace function public.fee_for(p_brand uuid, p_talent uuid, p_link boolean default false)
returns table (rate numeric, label text, done int)
language plpgsql stable security definer set search_path = public as $$
declare s settings; n int;
begin
  select * into s from settings where id = 1;
  select count(*) into n from bookings where brand_id = p_brand and talent_id = p_talent and status = 'completed';
  if _founding_free(p_brand) then return query select 0::numeric, 'No fee on a founding brand''s first booking'::text, n; return; end if;
  return query select s.fee_first, 'Same on every booking'::text, n;
end $$;

-- the link page shows the same rate as every other booking (or none, for a founding brand's first)
create or replace function public.public_link(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare l booking_links; t talents; s settings; m record; rate numeric; lbl text := 'Same on every booking';
begin
  select * into l from booking_links where code = upper(trim(p_code));
  if l.id is null or l.status = 'withdrawn' then return null; end if;
  select * into t from talents where id = l.talent_id;
  select * into s from settings where id = 1;
  rate := s.fee_first;
  if auth.uid() is not null and _role() = 'brand' and _founding_free(auth.uid()) then
    rate := 0; lbl := 'No fee on a founding brand''s first booking';
  end if;
  select * into m from _money(l.day_rate, l.days, l.usage_fee, rate);
  return jsonb_build_object('code', l.code, 'title', l.title, 'shoot_date', l.shoot_date, 'days', l.days, 'role', l.role,
    'day_rate', l.day_rate, 'usage', l.usage, 'usage_fee', l.usage_fee, 'note', l.note,
    'usage_terms', l.usage_terms, 'day_hours', l.day_hours, 'signed', l.talent_signed_name is not null,
    'open', l.status = 'open' and l.expires_at > now() and l.shoot_date >= current_date,
    'status', l.status, 'fee_rate', rate, 'fee_label', lbl, 'talent_fee_p', m.talent_fee_p,
    'embr_fee_p', m.embr_fee_p, 'total_p', m.total_p, 'deposit_p', m.deposit_p, 'balance_p', m.balance_p,
    'talent', _talent_card(t) || jsonb_build_object('bio', t.bio));
end $$;

-- no longer used: the link rate it decided has gone
drop function if exists public._found_on_embr(uuid, uuid);

-- a re-priced offer keeps the fee it was made with (so a founding brand's free first booking stays free)
create or replace function public.answer_change(p_change uuid, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := _need('brand'); c offer_changes; b bookings; f record; m record;
begin
  select * into c from offer_changes where id = p_change for update;
  if c.id is null then raise exception 'Change not found'; end if;
  select * into b from bookings where id = c.booking_id for update;
  if b.brand_id <> u then raise exception 'Change not found'; end if;
  if c.status <> 'open' then raise exception 'This change has already been answered'; end if;
  if b.status <> 'offer' then raise exception 'The offer has already been answered, so it can''t change now'; end if;
  if p_accept then
    if c.day_rate is not null then
      select b.fee_rate as rate, b.fee_label as label into f; -- the fee set when the offer was made stays
      select * into m from _money(c.day_rate, b.days, b.usage_fee, f.rate);
      update bookings set day_rate = c.day_rate, fee_rate = f.rate, fee_label = f.label, session_p = m.session_p,
        talent_fee_p = m.talent_fee_p, embr_fee_p = m.embr_fee_p, total_p = m.total_p, deposit_p = m.deposit_p,
        balance_p = m.balance_p, brand_agreed_at = now(), updated_at = now()
      where id = b.id returning * into b;
      update bookings set agreement_text = _agreement(b) where id = b.id returning * into b;
    end if;
    update offer_changes set status = 'accepted', answered_at = now() where id = c.id;
    perform _log(b.id, 'brand', 'Brand accepted the change' || coalesce(': offer updated to £' || c.day_rate || ' a day, ' || _gbp(b.talent_fee_p) || ' to the talent', '') ||
      '. ' || (select name from brands where id = u) || ' accepted the updated booking agreement.');
    perform _notify(b.talent_id, b.id, (select name from brands where id = u) || case when c.day_rate is not null
      then ' updated the offer for “' || b.title || '”: ' || _gbp(b.talent_fee_p) || ' to you. Review it and accept or decline.'
      else ' agreed to your change on “' || b.title || '”.' end);
  else
    update offer_changes set status = 'declined', answered_at = now() where id = c.id;
    perform _log(b.id, 'brand', 'Brand kept the original offer.');
    perform _notify(b.talent_id, b.id, (select name from brands where id = u) || ' kept the original offer for “' || b.title || '”. You can still accept or decline it.');
  end if;
  return shoot_detail(b.shoot_id);
end $$;

-- me(): the brand knows whether its next booking is its fee-free first
create or replace function public.me() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare u uuid := auth.uid(); p profiles; t talents; br brands; s settings;
begin
  if u is null then return null; end if;
  select * into p from profiles where id = u;
  select * into s from settings where id = 1;
  if p.id is null then
    return jsonb_build_object('id', u, 'email', coalesce(auth.jwt()->>'email', (select email from auth.users where id = u)), 'role', null);
  end if;
  select * into t from talents where id = u;
  select * into br from brands where id = u;
  return jsonb_build_object('id', u, 'email', p.email, 'role', p.role,
    'talent', case when t.id is not null then _talent_full(t) || jsonb_build_object(
        'dob', t.dob, 'identity_status', t.identity_status, 'stripe_account', t.stripe_account is not null,
        'payouts_enabled', t.payouts_enabled) end,
    'brand', case when br.id is not null then jsonb_build_object('id', br.id, 'name', br.name, 'contact_name', br.contact_name,
        'city', br.city, 'website', br.website, 'instagram', br.instagram, 'has_card', br.stripe_customer is not null,
        'founding', br.founding, 'first_booking_free', _founding_free(br.id)) end,
    'unread', (select count(*) from notifications where user_id = u and read_at is null),
    'settings', jsonb_build_object('fee_first', s.fee_first, 'fee_repeat', s.fee_repeat, 'fee_loyal', s.fee_loyal,
        'loyal_after', s.loyal_after, 'fee_link', s.fee_link, 'deposit_rate', s.deposit_rate,
        'auto_signoff_hours', s.auto_signoff_hours, 'free_cancel_days', s.free_cancel_days,
        'free_cancel_hours', s.free_cancel_hours, 'option_hours', s.option_hours,
        'late_cancel_share', s.late_cancel_share));
end $$;
