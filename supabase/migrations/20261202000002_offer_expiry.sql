-- OPTIONAL: offers lapse if not accepted within a reply window (R11 item 2, the expiry option).
-- This migration and its commit can be dropped without touching anything else: the "Offer sent" sheet works
-- without it. Luke decides whether to keep it.
--
-- One setting, settings.offer_reply_hours (48 by default), is the reply window. Each new offer gets a
-- reply_by time. When the brand changes the offer's terms (date, days, money, usage), the clock restarts.
-- Option offers from a brief keep their own respond_by time and nudge (20261126000003_brand_snags_2.sql), so
-- they get no reply_by and never lapse here. Offers sent before this migration have no reply_by either.
-- A lapsed offer becomes 'withdrawn' with a plain reason, the same status a brand's own withdrawal uses, so
-- every list, sheet and payment rule already handles it. Nothing is ever charged on an offer.
--
-- Following svc_option_nudge: a service function every 15 minutes through pg_cron where it exists, plus a
-- check when someone opens the booking, and a trigger that refuses an accept after the window has closed.

alter table public.settings add column if not exists offer_reply_hours int not null default 48
  check (offer_reply_hours between 1 and 336);
alter table public.bookings add column if not exists reply_by timestamptz;
create index if not exists bookings_reply_by on public.bookings (reply_by) where status = 'offer';

create or replace function public._offer_hours() returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select offer_reply_hours from settings where id = 1), 48) $$;

-- set the clock on a new offer, restart it when the terms change, and refuse an accept once it has run out
create or replace function public._offer_reply_by() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'offer' and new.reply_by is null then new.reply_by := now() + make_interval(hours => _offer_hours()); end if;
    return new;
  end if;
  if old.status = 'offer' and new.status = 'accepted' and old.reply_by is not null and old.reply_by <= now() then
    raise exception 'This offer has lapsed because it wasn''t accepted in time. The brand can send a new one.';
  end if;
  if old.status = 'offer' and new.status = 'offer' and old.reply_by is not null and new.reply_by is not distinct from old.reply_by
     and (new.shoot_date, new.days, new.day_rate, new.usage_fee, new.total_p, new.usage_terms)
         is distinct from (old.shoot_date, old.days, old.day_rate, old.usage_fee, old.total_p, old.usage_terms) then
    new.reply_by := now() + make_interval(hours => _offer_hours());
  end if;
  if new.status <> 'offer' then new.reply_by := null; end if;
  return new;
end $$;
drop trigger if exists offer_reply_by on public.bookings;
create trigger offer_reply_by before insert or update on public.bookings for each row execute function public._offer_reply_by();

-- an option offer keeps its own respond_by (the brand decides when to move on), so it never lapses here
create or replace function public._option_no_lapse() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.booking_id is not null then update bookings set reply_by = null where id = new.booking_id and reply_by is not null; end if;
  return new;
end $$;
drop trigger if exists option_no_lapse on public.brief_options;
create trigger option_no_lapse after insert or update of booking_id on public.brief_options for each row execute function public._option_no_lapse();

-- lapse one offer whose time has run out; true if it lapsed
create or replace function public._lapse_offer(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare b bookings; t talents; h int := _offer_hours();
begin
  select * into b from bookings where id = p_id and status = 'offer' and reply_by <= now() for update skip locked;
  if b.id is null then return false; end if;
  select * into t from talents where id = b.talent_id;
  update bookings set status = 'withdrawn', cancel_reason = 'Not accepted within ' || h || ' hours, so the offer lapsed', updated_at = now() where id = b.id;
  perform _log(b.id, 'embr', 'The offer lapsed: it wasn''t accepted within ' || h || ' hours.');
  perform _notify(b.brand_id, b.id, _first(t.name) || ' didn''t reply to “' || b.title || '” in time, so the offer has lapsed. Nothing was charged. You can send a new offer.');
  perform _notify(b.talent_id, b.id, 'The offer for “' || b.title || '” has lapsed because it wasn''t accepted in time.');
  return true;
end $$;

-- every 15 minutes (pg_cron on the live project)
create or replace function public.svc_expire_offers() returns int
language plpgsql security definer set search_path = public as $$
declare x uuid; n int := 0;
begin
  for x in select id from bookings where status = 'offer' and reply_by <= now() order by reply_by limit 200 loop
    if _lapse_offer(x) then n := n + 1; end if;
  end loop;
  return n;
end $$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('embr-expire-offers', '*/15 * * * *', 'select public.svc_expire_offers()');
  end if;
end $$;

-- the booking sheet: lapse on open if the time has run out, and give the reply_by time while it's an offer
-- (same as 20261201000001_brand_snags_3.sql, plus the lapse check and reply_by)
create or replace function public.booking_detail(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b bookings; v text;
begin
  select * into b from bookings where id = p_id;
  if b.id is null then raise exception 'Booking not found'; end if;
  v := _can_see(b);
  if b.status = 'offer' and b.reply_by <= now() and _lapse_offer(b.id) then select * into b from bookings where id = p_id; end if;
  insert into message_reads (booking_id, user_id) values (b.id, auth.uid())
    on conflict (booking_id, user_id) do update set read_at = now();
  return jsonb_set(_booking_json(b, v), '{brand,logo}', coalesce(to_jsonb((select logo from brands where id = b.brand_id)), 'null'::jsonb)) || jsonb_build_object(
    'shoot_id', b.shoot_id,'role', b.role, 'roles', to_jsonb(b.roles), 'usage_terms', b.usage_terms, 'day_hours', b.day_hours,
    'agreement_version', b.agreement_version, 'talent_signed_name', b.talent_signed_name, 'agreement_sha', b.agreement_sha,
    'talent_phone', _talent_phone(b, v), 'phone_open', _phone_open(b),
    'reply_by', case when b.status = 'offer' then b.reply_by end);
end $$;

-- the app reads the setting from me() (same as 20261201000001_brand_snags_3.sql, plus offer_reply_hours)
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
        'logo', br.logo, 'founding', br.founding, 'first_booking_free', _founding_free(br.id)) end,
    'unread', (select count(*) from notifications where user_id = u and read_at is null),
    'settings', jsonb_build_object('fee_first', s.fee_first, 'fee_repeat', s.fee_repeat, 'fee_loyal', s.fee_loyal,
        'loyal_after', s.loyal_after, 'fee_link', s.fee_link, 'deposit_rate', s.deposit_rate,
        'auto_signoff_hours', s.auto_signoff_hours, 'free_cancel_days', s.free_cancel_days,
        'free_cancel_hours', s.free_cancel_hours, 'option_hours', s.option_hours,
        'late_cancel_share', s.late_cancel_share, 'offer_reply_hours', s.offer_reply_hours));
end $$;

revoke execute on function public._offer_hours(), public._lapse_offer(uuid), public.svc_expire_offers() from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
