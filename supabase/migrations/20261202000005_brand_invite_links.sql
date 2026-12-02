-- Brand invite links (Luke, 2026-12-02): a brand spots someone who isn't on Embr yet (on Instagram, say) and
-- wants them on a brief or a booking it already has. The brand sets the offer terms, ticks the booking agreement
-- and gets a link. The brand copies or shares the link itself (an Instagram DM, for example): Embr sends nothing
-- to outside people. The person opens the link, sees who invited them and the offer, and joins as a professional
-- with no invite code. Their account is created with the offer already waiting, and the usual rules then apply:
-- they verify their ID (18+) and set up payouts before they can accept and sign (respond_offer).
--
-- Fixed positions kept:
--   * the brand makes the offer and pays through Embr (same _new_booking, same fee_for: flat 10%, or none on a
--     founding brand's first booking), so this is the reverse of a talent's booking link, not a way in for talent
--   * talent can't browse, apply or flag interest: a link only ever carries one brand's offer to one person,
--     and the brief itself is never shown (only the offer, as on any offer)
--   * one link, one person: the first account to use it gets the offer, and the brand can withdraw it
--
-- A link is a row in invites (role 'talent') with the brand, the brief role or the booking (shoot) it is for, and
-- the offer terms frozen when the brand made it. It closes when it is used, withdrawn, the brief closes, or the
-- shoot date passes. Check availability was removed in 20261202000004; nothing here uses it.

alter table public.invites add column if not exists brand_id uuid references public.brands (id) on delete cascade;
alter table public.invites add column if not exists brief_id uuid references public.briefs (id) on delete cascade;
alter table public.invites add column if not exists role_id uuid references public.brief_roles (id) on delete set null;
alter table public.invites add column if not exists shoot_id uuid references public.shoots (id) on delete cascade;
alter table public.invites add column if not exists offer jsonb;
alter table public.invites add column if not exists label text check (length(label) <= 80);
alter table public.invites add column if not exists withdrawn_at timestamptz;
alter table public.invites add column if not exists booking_id uuid references public.bookings (id) on delete set null;
create index if not exists invites_brand on public.invites (brand_id, created_at desc) where brand_id is not null;

-- the offer an invite carries, filled in from its brief role or its booking (shoot)
create or replace function public._invite_terms(i invites) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s shoots; bf briefs; r brief_roles; p jsonb := coalesce(i.offer, '{}'); st int; n int;
begin
  if i.shoot_id is not null then
    select * into s from shoots where id = i.shoot_id;
    st := coalesce(nullif(p->>'start_day', '')::int, 0);
    n := coalesce(nullif(p->>'days', '')::int, s.days - st);
    return p || jsonb_build_object('title', s.title, 'shoot_date', s.shoot_date + st, 'location', s.location, 'call_time', s.call_time,
      'usage', s.usage, 'usage_terms', s.usage_terms, 'day_hours', s.day_hours, 'content_agreed', s.content_agreed,
      'brief_id', s.brief_id, 'days', n, 'city', null);
  end if;
  select * into bf from briefs where id = i.brief_id;
  select * into r from brief_roles where id = i.role_id;
  return p || jsonb_build_object('title', bf.title, 'shoot_date', bf.shoot_date, 'usage', bf.usage, 'usage_terms', bf.usage_terms,
    'brief_id', bf.id, 'days', coalesce(r.days, bf.days), 'usage_fee', coalesce(r.usage_fee, bf.usage_fee, 0),
    'notes', bf.description, 'city', bf.city);
end $$;

-- why a link can't be used any more, or null while it's open
create or replace function public._invite_closed(i invites) returns text
language plpgsql stable security definer set search_path = public as $$
declare t jsonb;
begin
  if i.brand_id is null then return 'not_brand'; end if;
  if i.withdrawn_at is not null then return 'withdrawn'; end if;
  if i.used_by is not null then return 'used'; end if;
  if i.shoot_id is null and i.brief_id is null then return 'gone'; end if;
  if i.shoot_id is null and (i.role_id is null or (select status from briefs where id = i.brief_id) <> 'open') then return 'closed'; end if;
  t := _invite_terms(i);
  if (t->>'shoot_date')::date < current_date then return 'passed'; end if;
  return null;
end $$;

-- turn a link into a real offer for this talent (the talent's own sign-up or claim calls this)
create or replace function public._invite_offer(p_code text, p_talent uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare i invites; br brands; t talents; p jsonb; b bookings; why text;
begin
  select * into i from invites where code = p_code for update;
  why := _invite_closed(i);
  if why = 'used' and i.used_by = p_talent and i.booking_id is not null then return i.booking_id; end if;
  if why is not null and not (why = 'used' and i.used_by = p_talent) then
    raise exception '%', case why when 'withdrawn' then 'The brand has withdrawn this invite.'
      when 'used' then 'This invite has already been used.' when 'passed' then 'The shoot date on this invite has passed.'
      else 'This invite has closed.' end;
  end if;
  select * into br from brands where id = i.brand_id;
  select * into t from talents where id = p_talent;
  p := _invite_terms(i);
  if not _is_free(t.id, (p->>'shoot_date')::date, coalesce((p->>'days')::int, 1)) then
    raise exception 'You aren''t free on those dates, so this offer can''t be added. Let % know.', br.name;
  end if;
  b := _new_booking(i.brand_id, t.id, p - 'city' - 'start_day');
  if i.shoot_id is not null then update bookings set shoot_id = i.shoot_id where id = b.id; end if;
  update invites set used_by = coalesce(used_by, t.id), used_at = coalesce(used_at, now()), booking_id = b.id where code = i.code;
  perform _log(b.id, 'brand', 'Offer sent by ' || br.name || ' through an invite link made ' || to_char(i.created_at at time zone 'Europe/London', 'FMDD FMMon') ||
    '. ' || br.name || ' accepted the booking agreement when making the link.');
  perform _notify(t.id, b.id, 'Your offer from ' || br.name || ' is waiting: “' || b.title || '” on ' || to_char(b.shoot_date, 'FMDD FMMon') ||
    ', ' || _gbp(b.talent_fee_p) || ' to you.');
  perform _notify(i.brand_id, b.id, coalesce(nullif(t.name, ''), 'Someone') || ' joined Embr from your invite link' ||
    coalesce(' (' || i.label || ')', '') || '. Their offer for “' || b.title || '” is with them now.');
  return b.id;
end $$;

-- brand: what the invite would cost, before anyone is attached (no talent yet, so it can't use quote())
create or replace function public.invite_quote(p_day_rate int, p_days int, p_usage_fee int default 0) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare u uuid := _need('brand'); f record; m record;
begin
  select * into f from fee_for(u, null, false);
  select * into m from _money(greatest(coalesce(p_day_rate, 0), 0), greatest(coalesce(p_days, 1), 1), greatest(coalesce(p_usage_fee, 0), 0), f.rate);
  return jsonb_build_object('fee_rate', f.rate, 'fee_label', f.label, 'session_p', m.session_p, 'talent_fee_p', m.talent_fee_p,
    'embr_fee_p', m.embr_fee_p, 'total_p', m.total_p, 'deposit_p', m.deposit_p, 'balance_p', m.balance_p);
end $$;

-- brand: make a link for a brief role ({brief_id, role_id}) or a sent booking ({shoot_id, role, start_day, days, usage_fee})
create or replace function public.create_talent_invite(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := _need('brand'); br brands; bf briefs; r brief_roles; s shoots; c text; i invites; o jsonb; rate int; st int; n int; ro text;
begin
  select * into br from brands where id = u;
  if coalesce(br.name, '') = '' then raise exception 'Add your brand name in Account first'; end if;
  if not coalesce((p->>'agree')::boolean, false) then raise exception 'Tick the box to accept the booking agreement'; end if;
  rate := nullif(p->>'day_rate', '')::int;
  if coalesce(rate, 0) < 1 then raise exception 'Set a day rate'; end if;
  if nullif(p->>'shoot_id', '') is not null then
    select * into s from shoots where id = (p->>'shoot_id')::uuid and brand_id = u;
    if s.id is null then raise exception 'Booking not found'; end if;
    st := coalesce(nullif(p->>'start_day', '')::int, 0);
    n := coalesce(nullif(p->>'days', '')::int, s.days - st);
    if st < 0 or n < 1 or st + n > s.days then raise exception 'Pick days inside the shoot'; end if;
    if s.shoot_date + st < current_date then raise exception 'The shoot date has passed'; end if;
    if coalesce((p->>'usage_fee')::int, 0) < 0 then raise exception 'The usage fee can''t be below £0'; end if;
    ro := nullif(trim(p->>'role'), '');
    if ro is null or not role_rules() ? ro then raise exception 'Pick the role you''re inviting them for'; end if;
    o := jsonb_build_object('role', ro, 'roles', jsonb_build_array(ro), 'day_rate', rate, 'start_day', st, 'days', n,
      'usage_fee', coalesce((p->>'usage_fee')::int, 0));
  else
    select * into bf from briefs where id = nullif(p->>'brief_id', '')::uuid and brand_id = u;
    if bf.id is null then raise exception 'Brief not found'; end if;
    if bf.status <> 'open' then raise exception 'This brief is closed'; end if;
    if bf.shoot_date < current_date then raise exception 'The shoot date has passed'; end if;
    select * into r from brief_roles where id = nullif(p->>'role_id', '')::uuid and brief_id = bf.id;
    if r.id is null then raise exception 'Pick the role you''re inviting them for'; end if;
    o := jsonb_build_object('role', r.category, 'roles', jsonb_build_array(r.category), 'day_rate', rate);
  end if;
  loop c := 'J-' || _code(10); exit when not exists (select 1 from invites where code = c); end loop;
  insert into invites (code, role, note, created_by, brand_id, brief_id, role_id, shoot_id, offer, label)
  values (c, 'talent', 'Brand invite link from ' || br.name, u, u, coalesce(bf.id, null), r.id, s.id, o, nullif(left(trim(p->>'label'), 80), ''))
  returning * into i;
  return jsonb_build_object('code', c, 'closes_on', (_invite_terms(i)->>'shoot_date')::date);
end $$;

create or replace function public._invite_json(i invites) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', i.code, 'label', i.label, 'role', i.offer->>'role', 'day_rate', (i.offer->>'day_rate')::int,
    'days', (_invite_terms(i)->>'days')::int, 'shoot_date', _invite_terms(i)->>'shoot_date', 'created_at', i.created_at,
    'brief_id', i.brief_id, 'role_id', i.role_id, 'shoot_id', i.shoot_id, 'booking_id', i.booking_id,
    'status', case when i.withdrawn_at is not null then 'withdrawn' when i.used_by is not null then 'joined'
                   when _invite_closed(i) is not null then 'closed' else 'open' end,
    'talent', case when i.used_by is not null then (select jsonb_build_object('id', t.id, 'name', t.name, 'photo', _photo(t.id)) from talents t where t.id = i.used_by) end) $$;

-- brand: links for one brief or one booking (or all of the brand's, newest first)
create or replace function public.my_talent_invites(p_brief uuid default null, p_shoot uuid default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(_invite_json(i) order by i.created_at desc), '[]') from invites i
  where i.brand_id = _need('brand') and (p_brief is null or i.brief_id = p_brief) and (p_shoot is null or i.shoot_id = p_shoot) $$;

create or replace function public.withdraw_talent_invite(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := _need('brand'); i invites;
begin
  select * into i from invites where code = upper(trim(p_code)) and brand_id = u for update;
  if i.code is null then raise exception 'Invite not found'; end if;
  if i.used_by is not null then raise exception 'Someone has already joined from this link. Withdraw their offer from the booking instead.'; end if;
  update invites set withdrawn_at = coalesce(withdrawn_at, now()) where code = i.code returning * into i;
  return _invite_json(i);
end $$;

-- anyone with the link: who invited them and the offer. Never the brand's private label or the brief text.
create or replace function public.public_invite(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare i invites; br brands; t jsonb; m record; why text;
begin
  select * into i from invites where code = upper(trim(p_code));
  if i.code is null or i.brand_id is null then return null; end if;
  select * into br from brands where id = i.brand_id;
  t := _invite_terms(i);
  why := _invite_closed(i);
  select * into m from _money((t->>'day_rate')::int, coalesce((t->>'days')::int, 1), coalesce((t->>'usage_fee')::int, 0), 0);
  return jsonb_build_object('code', i.code, 'open', why is null, 'status', coalesce(why, 'open'),
    'mine', auth.uid() is not null and i.used_by = auth.uid(), 'booking_id', case when auth.uid() is not null and i.used_by = auth.uid() then i.booking_id end,
    'brand', jsonb_build_object('name', br.name, 'logo', br.logo, 'city', br.city),
    'title', t->>'title', 'role', t->>'role', 'shoot_date', t->>'shoot_date', 'days', (t->>'days')::int,
    'day_rate', (t->>'day_rate')::int, 'usage_fee', coalesce((t->>'usage_fee')::int, 0), 'usage_terms', t->'usage_terms', 'usage', t->>'usage',
    'day_hours', nullif(t->>'day_hours', '')::int, 'city', coalesce(t->>'city', br.city), 'talent_fee_p', m.talent_fee_p);
end $$;

-- a talent who already has an account (or opened the link again after joining) adds the offer to it
create or replace function public.claim_invite(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare u uuid := _need('talent');
begin
  if (select role from profiles where id = u) <> 'talent' then raise exception 'Invite links are for professional accounts'; end if;
  return _invite_offer(upper(trim(p_code)), u);
end $$;

-- invite codes typed at sign-up: brand links say they're closed instead of "isn't valid"
create or replace function public.check_invite(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('ok', used_by is null and (brand_id is null or _invite_closed(i) is null), 'role', role,
                     'brand_link', brand_id is not null)
                   from invites i where upper(code) = upper(trim(p_code))),
                  jsonb_build_object('ok', false)) $$;

-- sign-up: as 20261125000001, plus a brand invite link creates the offer straight away
create or replace function public.create_profile(p_role text, p_invite text default null, p_link text default null,
  p_handle text default null, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := _uid(); inv invites; mail text; ok boolean := false; dob date; rs text[];
begin
  if exists (select 1 from profiles where id = u) then raise exception 'Your account is already set up'; end if;
  if p_role not in ('talent','brand','ops') then raise exception 'Choose talent or brand'; end if;
  if nullif(trim(p_invite), '') is not null then
    select * into inv from invites where upper(code) = upper(trim(p_invite)) for update;
    if inv.code is null or inv.used_by is not null then raise exception 'That invite code isn''t valid or has been used'; end if;
    if inv.role <> p_role then raise exception 'That invite is for a % account', case inv.role when 'talent' then 'professional' else inv.role end; end if;
    if inv.brand_id is not null and _invite_closed(inv) is not null then
      raise exception 'This invite link has closed. Ask the brand for a new one.';
    end if;
    ok := true;
  elsif p_role = 'brand' and (exists (select 1 from booking_links where code = upper(trim(p_link)) and status = 'open')
                           or exists (select 1 from talents where lower(handle) = lower(trim(leading '@' from trim(p_handle))) and published)) then
    ok := true;
  end if;
  if not ok then raise exception 'Embr is invite-only during the pilot. You need an invite code.'; end if;

  if p_role = 'talent' then
    dob := nullif(p_data->>'dob', '')::date;
    if dob is null or dob > (current_date - interval '18 years')::date then raise exception 'Embr is for talent aged 18 and over'; end if;
    rs := _roles_in(p_data->'roles');
    if coalesce(array_length(rs, 1), 0) = 0 and role_rules() ? (p_data->>'category') then rs := array[p_data->>'category']; end if;
    if coalesce(array_length(rs, 1), 0) = 0 then raise exception 'Pick at least one thing you do'; end if;
    if coalesce(p_data->>'agency', '') not in ('yes', 'true') then raise exception 'Confirm your agency status to continue'; end if;
  end if;

  mail := coalesce(auth.jwt()->>'email', (select email from auth.users where id = u));
  insert into profiles (id, role, email) values (u, p_role, mail);
  if inv.code is not null and inv.brand_id is null then update invites set used_by = u, used_at = now() where code = inv.code; end if;

  if p_role = 'talent' then
    insert into talents (id, name, category, roles, city, dob, agency_declared_at, agency_declaration)
    values (u, coalesce(nullif(trim(p_data->>'name'), ''), ''), rs[1], rs, coalesce(nullif(p_data->>'city', ''), 'Manchester'), dob,
            now(), agency_declaration());
    if inv.brand_id is not null then perform _invite_offer(inv.code, u); end if;
  elsif p_role = 'brand' then
    insert into brands (id, name, contact_name, city)
    values (u, coalesce(nullif(trim(p_data->>'name'), ''), ''), nullif(trim(p_data->>'contact_name'), ''),
            coalesce(nullif(p_data->>'city', ''), 'Manchester'));
    perform _notify_ops(null, 'New brand joined: ' || coalesce(nullif(trim(p_data->>'name'), ''), mail));
  end if;
  return me();
end $$;

revoke execute on function public._invite_terms(invites), public._invite_closed(invites), public._invite_offer(text, uuid),
  public._invite_json(invites) from public, anon, authenticated;
revoke execute on function public.invite_quote(int, int, int), public.create_talent_invite(jsonb), public.my_talent_invites(uuid, uuid),
  public.withdraw_talent_invite(text), public.claim_invite(text), public.public_invite(text) from public, anon;
grant execute on function public.invite_quote(int, int, int), public.create_talent_invite(jsonb), public.my_talent_invites(uuid, uuid),
  public.withdraw_talent_invite(text), public.claim_invite(text), public.public_invite(text) to authenticated;
grant execute on function public.public_invite(text), public.check_invite(text) to anon;
grant execute on all functions in schema public to service_role;
