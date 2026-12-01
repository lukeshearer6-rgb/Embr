-- Brand snag list 3 (Luke, 2026-12-01). Notes in docs/dev/brand-snags-3.md.
--  1. Booking agreement v4: section 9 "Booking through Embr" (the 12-month clause) is removed (Decision, Luke,
--     2026-12-01: "not necessary, will be too difficult to enforce"). Sections 10 and 11 become 9 and 10.
--     New 4e: a group booking's deposits can be paid together in one card payment, but each booking's balance,
--     sign-off, cancellation and any problem are still handled on their own. DRAFT for the solicitor (BPP).
--     Bookings already accepted keep the text they were signed with; offers not yet answered move to v4.
--  2. Group bookings: one card payment for every deposit due on a group booking (deposit_checkouts below).
--     Each booking still records the same payment, and refunds and payouts from it are per booking, so one
--     person's problem never holds up the others.
--  3. Brand logo (display picture) on the brand's account, shown to talent on offers and bookings.
--  4. bookings rows carry shoot_id so the app can show a group booking as one item.

-- ---------------------------------------------------------------- 1. agreement v4
update public.settings set agreement_version = 'pilot-2026-12-v4' where id = 1;

create or replace function public._agreement(b bookings) returns text
language plpgsql stable security definer set search_path = public as $$
declare t talents; br brands; s settings; rs text := _and_list(case when cardinality(b.roles) > 0 then b.roles else array_remove(array[b.role], null) end);
begin
  select * into t from talents where id = b.talent_id;
  select * into br from brands where id = b.brand_id;
  select * into s from settings where id = 1;
  return format(
'EMBR BOOKING AGREEMENT  %s
Pilot version %s. Draft for the invite-only pilot, waiting for review by a solicitor. Not legal advice.

1. Who this is between
Client: %s
Talent: %s%s
Embr provides the booking software and takes payments through its payment provider, Stripe. Embr is not an agency: it does not find work for the Talent, and the Client chose and booked the Talent.
The Talent confirms they are 18 or over, have passed Embr''s ID check, and are self-employed and responsible for their own tax.

2. The job
%s
%s
Location: %s
Call time: %s
Hours: %s

3. The money
Day rate for the Talent''s time (basic studio fee): %s (%s day%s at %s)
Usage fee for using the photos and video: %s
Talent fee: %s. The Talent receives this in full. Embr takes no commission from the Talent.
Embr booking fee, paid by the Client: %s (%s, %s)
Total for the Client: %s

4. When the money moves
a) Deposit: %s of the total (%s), paid by the Client when the Talent accepts. The booking is confirmed once it is paid. Stripe holds it until sign-off.
b) Balance: %s, charged to the same card at sign-off.
c) After the shoot the Talent marks the job wrapped. The Client signs off, or reports a problem, within %s hours. If the Client does neither, the booking signs off automatically.
d) At sign-off the Talent is paid the full talent fee.
e) If this booking is part of a group booking, the Client may pay its deposit together with the others in one card payment. The balance, sign-off, cancellation and any problem reported are still dealt with for this booking on its own.

5. What the Client can do with the photos
%s

6. What the Talent will be asked to do
%s
Nothing outside this may be asked of the Talent on the day. The Talent may bring a chaperone.

7. If plans change
a) Client cancels at least %s hours before the shoot day begins (by 11:59pm UK time on %s): the deposit is refunded in full.
b) Client cancels later than that: the Talent is paid %s of the day rate (%s) from the deposit and the rest is refunded.
c) Talent cancels: the Client''s deposit is refunded in full.

8. If something goes wrong
If the Client reports a problem, nothing is paid out until Embr has heard from both sides. Embr then decides how the money held is split, in line with this agreement.

9. The Talent''s own use
Unless agreed otherwise in messages, the Talent may use the images in their portfolio after the Client has published them.

10. Signing
%s
Both are electronic signatures and bind each side as if signed on paper. Embr keeps the signed copy, and either side can save a copy from the booking at any time.
This agreement is governed by the law of England and Wales.',
    b.ref, s.agreement_version,
    br.name, t.name, case when rs is not null then ' (booked as: ' || rs || ')' else '' end,
    b.title, _date_range(b.shoot_date, b.days),
    coalesce(nullif(b.location, ''), 'To be confirmed in Embr messages'),
    coalesce(nullif(b.call_time, ''), 'To be confirmed in Embr messages'),
    case when b.day_hours is null then 'As agreed in Embr messages'
         else 'Up to ' || b.day_hours || ' hours a day, including breaks. Anything longer must be agreed in Embr messages first.' end,
    _gbp(b.session_p), b.days, case when b.days > 1 then 's' else '' end, _gbp(b.day_rate * 100),
    case when b.usage_fee > 0 then _gbp(b.usage_fee * 100) else '£0 (no separate usage fee)' end
      || ' for ' || coalesce(_usage_summary(b.usage_terms), nullif(b.usage, ''), 'no usage beyond internal use'),
    _gbp(b.talent_fee_p),
    _gbp(b.embr_fee_p), (round(b.fee_rate * 100, 1))::text || '%', lower(b.fee_label),
    _gbp(b.total_p),
    (round(s.deposit_rate * 100))::text || '%', _gbp(b.deposit_p),
    _gbp(b.balance_p),
    s.auto_signoff_hours,
    _usage_clause(b),
    coalesce(nullif(b.content_agreed, ''), 'As described in the job above.'),
    s.free_cancel_hours, to_char(_free_cancel_last_day(b.shoot_date), 'FMDay FMDD FMMonth YYYY'), (round(s.late_cancel_share * 100))::text || '%',
    _gbp(round(b.session_p * s.late_cancel_share)::int),
    case when b.link_id is not null
      then 'The Talent set these terms and signed them by typing their full name when they created the booking link. The Client agreed by booking through the link.'
      else 'The Client agreed by sending the offer. The Talent signs by typing their full name and tapping Sign and accept in Embr.' end);
end $$;

-- unanswered offers move to the new wording (nothing has been signed on them yet)
do $$
declare b bookings;
begin
  for b in select * from bookings where status = 'offer' loop
    update bookings set agreement_version = (select agreement_version from settings where id = 1) where id = b.id returning * into b;
    update bookings set agreement_text = _agreement(b) where id = b.id;
  end loop;
end $$;

-- ---------------------------------------------------------------- 3. brand logo
alter table public.brands add column if not exists logo text;

create or replace function public.save_brand(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := _need('brand');
begin
  -- a logo must be an image the brand uploaded to its own folder in the photos bucket
  if p ? 'logo' and nullif(p->>'logo', '') is not null and split_part(p->>'logo', '/', 1) <> u::text then
    raise exception 'That logo isn''t one you uploaded';
  end if;
  update brands set
    name = coalesce(nullif(trim(p->>'name'), ''), name),
    contact_name = case when p ? 'contact_name' then nullif(trim(p->>'contact_name'), '') else contact_name end,
    city = coalesce(nullif(p->>'city', ''), city),
    website = case when p ? 'website' then nullif(trim(p->>'website'), '') else website end,
    instagram = case when p ? 'instagram' then nullif(trim(p->>'instagram'), '') else instagram end,
    logo = case when p ? 'logo' then nullif(p->>'logo', '') else logo end
  where id = u;
  return me();
end $$;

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
        'late_cancel_share', s.late_cancel_share));
end $$;

-- booking lists: the brand's logo for talent, and which group booking (shoot) a booking belongs to
create or replace function public._booking_row(b bookings, viewer text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare t talents; br brands; last_msg timestamptz; last_from uuid; seen timestamptz;
begin
  select * into t from talents where id = b.talent_id;
  select * into br from brands where id = b.brand_id;
  select created_at, sender into last_msg, last_from from messages where booking_id = b.id order by created_at desc limit 1;
  select read_at into seen from message_reads where booking_id = b.id and user_id = auth.uid();
  return jsonb_build_object('id', b.id, 'ref', b.ref, 'status', b.status, 'title', b.title,
    'shoot_date', b.shoot_date, 'days', b.days, 'total_p', b.total_p, 'talent_fee_p', b.talent_fee_p,
    'deposit_p', b.deposit_p, 'balance_p', b.balance_p, 'auto_signoff_at', b.auto_signoff_at,
    'wrapped_at', b.wrapped_at, 'created_at', b.created_at, 'updated_at', b.updated_at,
    'balance_checkout_url', case when viewer in ('brand','ops') then b.balance_checkout_url end,
    'talent', jsonb_build_object('id', t.id, 'name', t.name, 'photo', _photo(t.id), 'city', t.city, 'category', t.category),
    'brand', jsonb_build_object('id', br.id, 'name', br.name, 'city', br.city, 'logo', br.logo),
    'shoot_id', b.shoot_id,
    'last_message_at', last_msg,
    'unread', last_msg is not null and last_from <> auth.uid() and (seen is null or seen < last_msg));
end $$;

create or replace function public.booking_detail(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b bookings; v text;
begin
  select * into b from bookings where id = p_id;
  if b.id is null then raise exception 'Booking not found'; end if;
  v := _can_see(b);
  insert into message_reads (booking_id, user_id) values (b.id, auth.uid())
    on conflict (booking_id, user_id) do update set read_at = now();
  return jsonb_set(_booking_json(b, v), '{brand,logo}', coalesce(to_jsonb((select logo from brands where id = b.brand_id)), 'null'::jsonb)) || jsonb_build_object(
    'shoot_id', b.shoot_id,'role', b.role, 'roles', to_jsonb(b.roles), 'usage_terms', b.usage_terms, 'day_hours', b.day_hours,
    'agreement_version', b.agreement_version, 'talent_signed_name', b.talent_signed_name, 'agreement_sha', b.agreement_sha,
    'talent_phone', _talent_phone(b, v), 'phone_open', _phone_open(b));
end $$;

-- ---------------------------------------------------------------- 2. one deposit payment for a group booking
-- Which bookings one Checkout session pays for, and how much of it is each booking's deposit.
create table public.deposit_checkouts (
  session text not null,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  amount_p int not null check (amount_p > 0),
  created_at timestamptz not null default now(),
  primary key (session, booking_id)
);
alter table public.deposit_checkouts enable row level security;

-- every deposit due now on one of the brand's group bookings
create or replace function public.svc_shoot_deposits_due(p_shoot uuid, p_brand uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(svc_booking(b.id) order by b.created_at), '[]')
  from bookings b join shoots s on s.id = b.shoot_id
  where b.shoot_id = p_shoot and s.brand_id = p_brand and b.brand_id = p_brand and b.status = 'accepted'
    and (b.money_lock is null or b.money_lock < now() - interval '2 minutes') $$;

create or replace function public.svc_set_shoot_checkout(p_session text, p_items jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare x jsonb;
begin
  for x in select * from jsonb_array_elements(p_items) loop
    insert into deposit_checkouts (session, booking_id, amount_p) values (p_session, (x->>'id')::uuid, (x->>'amount_p')::int)
      on conflict do nothing;
    update bookings set deposit_checkout = p_session where id = (x->>'id')::uuid;
  end loop;
end $$;

create or replace function public.svc_shoot_checkout_items(p_session text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', booking_id, 'amount_p', amount_p) order by created_at, booking_id), '[]')
  from deposit_checkouts where session = p_session $$;

-- ---------------------------------------------------------------- grants
revoke execute on function public.svc_shoot_deposits_due(uuid, uuid), public.svc_set_shoot_checkout(text, jsonb),
  public.svc_shoot_checkout_items(text) from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
