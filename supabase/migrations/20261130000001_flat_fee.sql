-- Flat 10% brand fee on every booking (Decision, Luke, 2026-11-30: "scrap the lowering percentage and keep it at 10% flat").
-- The repeat-booking tiers (7% from the 2nd booking, 5% from the 5th) and the 5% booking-link rate are gone.
-- Bookings already made keep the fee they were made at (fee_rate is stored on each booking).
-- The old settings columns stay (set to 10%) so nothing that reads them breaks; only fee_first is used now.
-- The pay-later charge for brands who pay through Billie is separate and not part of this fee.

alter table public.settings
  alter column fee_repeat set default 0.10,
  alter column fee_loyal set default 0.10,
  alter column fee_link set default 0.10;
update public.settings set fee_repeat = fee_first, fee_loyal = fee_first, fee_link = fee_first where id = 1;

create or replace function public.fee_for(p_brand uuid, p_talent uuid, p_link boolean default false)
returns table (rate numeric, label text, done int)
language plpgsql stable security definer set search_path = public as $$
declare s settings; n int;
begin
  select * into s from settings where id = 1;
  select count(*) into n from bookings where brand_id = p_brand and talent_id = p_talent and status = 'completed';
  return query select s.fee_first, 'Same on every booking'::text, n;
end $$;

-- the link page shows the same flat rate as every other booking
create or replace function public.public_link(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare l booking_links; t talents; s settings; m record;
begin
  select * into l from booking_links where code = upper(trim(p_code));
  if l.id is null or l.status = 'withdrawn' then return null; end if;
  select * into t from talents where id = l.talent_id;
  select * into s from settings where id = 1;
  select * into m from _money(l.day_rate, l.days, l.usage_fee, s.fee_first);
  return jsonb_build_object('code', l.code, 'title', l.title, 'shoot_date', l.shoot_date, 'days', l.days, 'role', l.role,
    'day_rate', l.day_rate, 'usage', l.usage, 'usage_fee', l.usage_fee, 'note', l.note,
    'usage_terms', l.usage_terms, 'day_hours', l.day_hours, 'signed', l.talent_signed_name is not null,
    'open', l.status = 'open' and l.expires_at > now() and l.shoot_date >= current_date,
    'status', l.status, 'fee_rate', s.fee_first, 'fee_label', 'Same on every booking', 'talent_fee_p', m.talent_fee_p,
    'embr_fee_p', m.embr_fee_p, 'total_p', m.total_p, 'deposit_p', m.deposit_p, 'balance_p', m.balance_p,
    'talent', _talent_card(t) || jsonb_build_object('bio', t.bio));
end $$;

-- no longer used: the link rate it decided has gone
drop function if exists public._found_on_embr(uuid, uuid);
