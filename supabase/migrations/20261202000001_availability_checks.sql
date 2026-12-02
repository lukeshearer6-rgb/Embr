-- Brand-asked availability checks (D19, R11 item 1).
-- Decision (Luke, 2026-11-30): availability checks only, option A in docs/research/r9-talent-interest-signals.md.
--
-- A brand taps "Check availability" on someone in a brief's ranked matches. Embr asks that person, without naming
-- the brand or showing the brief, whether they're free on the date. They answer "I'm free" or "Not this time",
-- and the answer shows on the brand's ranked list. Talent only ever answer: nothing here lets talent start
-- contact, browse briefs or apply (CLAUDE.md hard rule 2). Talent never read briefs: they see only the role,
-- the date, the number of days and the city, through my_checks().

create table if not exists public.availability_checks (
  id uuid primary key default gen_random_uuid(),
  brief_id uuid not null references public.briefs (id) on delete cascade,
  role_id uuid not null references public.brief_roles (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  talent_id uuid not null references public.talents (id) on delete cascade,
  status text not null default 'asked' check (status in ('asked','free','not_free')),
  asked_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (role_id, talent_id)
);
create index if not exists availability_checks_talent on public.availability_checks (talent_id, status);
create index if not exists availability_checks_brief on public.availability_checks (brief_id);
alter table public.availability_checks enable row level security;
revoke all on public.availability_checks from anon, authenticated;

-- "Thu 18 Dec"
create or replace function public._dshort(d date) returns text
language sql immutable as $$ select to_char(d, 'FMDy FMDD FMMon') $$;

-- the ranked list, now with each person's availability answer for this role (asked / free / not_free / null)
create or replace function public._rank_role(b briefs, r brief_roles) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(card order by rk), '[]') from (
    select _talent_card(t) || jsonb_build_object('away', t.city <> b.city,
             'in_range', coalesce(t.day_rate between r.rate_min and r.rate_max, false),
             'gender_unstated', r.gender <> 'any' and t.gender is null,
             'offered', exists (select 1 from bookings k where k.brief_id = b.id and k.talent_id = t.id and k.status not in ('declined','withdrawn','cancelled')),
             'optioned', exists (select 1 from brief_options o where o.role_id = r.id and o.talent_id = t.id and o.status in ('held','offered')),
             'check', (select c.status from availability_checks c where c.role_id = r.id and c.talent_id = t.id)) card,
           row_number() over (order by coalesce(t.day_rate between r.rate_min and r.rate_max, false) desc, (t.city <> b.city),
             (r.gender <> 'any' and t.gender is null),
             greatest(r.rate_min - coalesce(t.day_rate, 0), coalesce(t.day_rate, 0) - r.rate_max, 0), t.age_verified desc,
             (select count(*) from talent_photos p where p.talent_id = t.id and p.role = r.category)
               + (select count(*) from talent_links l where l.talent_id = t.id and l.role = r.category) desc, t.created_at) rk
    from talents t
    where t.published and r.category = any (t.roles) and _is_free(t.id, b.shoot_date, r.days)
      and (t.city = b.city or (r.travel = 'covered' and _travels_to(t, b.city)))
      and (r.category <> 'Model' or _fits(t, r.specs))
      and (r.gender = 'any' or t.gender is null or t.gender = r.gender)
      and (not b.only_in_range or t.day_rate between r.rate_min and r.rate_max)
    order by rk limit 12) x $$;

-- the next people in a role's ranked list the brand hasn't asked, optioned or sent an offer to
create or replace function public._check_next(b briefs, r brief_roles, n int) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by ord), '[]') from (
    select e.value || jsonb_build_object('role_id', r.id) x, e.ordinality ord
    from jsonb_array_elements(_rank_role(b, r)) with ordinality e
    where (e.value->>'check') is null and not (e.value->>'offered')::boolean and not (e.value->>'optioned')::boolean
    order by e.ordinality limit n) y $$;

-- Brand: ask up to three people from a brief's ranked matches whether they're free. Only the brand's own open
-- brief, only people in that brief's matches (for the role given, or the first role they match), never twice.
create or replace function public.check_availability(p_brief uuid, p_talents uuid[], p_role uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := _need('brand'); b briefs; r brief_roles; tid uuid; got brief_roles; asked int := 0; first_role brief_roles; names text[] := '{}';
begin
  select * into b from briefs where id = p_brief;
  if b.id is null or b.brand_id <> u then raise exception 'Brief not found'; end if;
  if b.status <> 'open' then raise exception 'This brief is closed'; end if;
  if b.shoot_date < current_date then raise exception 'This brief''s date has passed'; end if;
  if coalesce(array_length(p_talents, 1), 0) = 0 then raise exception 'Pick someone to ask'; end if;
  if array_length(p_talents, 1) > 3 then raise exception 'Ask up to three people at once'; end if;
  foreach tid in array p_talents loop
    got := null;
    for r in select * from brief_roles where brief_id = b.id and (p_role is null or id = p_role) order by position loop
      if exists (select 1 from jsonb_array_elements(_rank_role(b, r)) e where (e.value->>'id')::uuid = tid) then got := r; exit; end if;
    end loop;
    if got.id is null then raise exception 'You can only ask people in this brief''s matches'; end if;
    if first_role.id is null then first_role := got; end if;
    if exists (select 1 from availability_checks where role_id = got.id and talent_id = tid) then continue; end if;
    insert into availability_checks (brief_id, role_id, brand_id, talent_id) values (b.id, got.id, u, tid);
    asked := asked + 1;
    names := names || _first((select name from talents where id = tid));
    -- the talent is told a brand is asking, never which brand or what the brief says
    perform _notify(tid, null, 'A brand wants to know if you''re free on ' || _dshort(b.shoot_date) ||
      case when got.days > 1 then ' for ' || got.days || ' days' else '' end || '. Answer on Today.', '/today', true);
  end loop;
  return jsonb_build_object('asked', asked, 'names', to_jsonb(names), 'shoot_date', b.shoot_date, 'role_id', first_role.id,
    'next', case when first_role.id is not null then _check_next(b, first_role, 2) else '[]'::jsonb end);
end $$;

-- Brand: every answer on one of their briefs (the talent detail screen shows it)
create or replace function public.brief_checks(p_brief uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('talent_id', c.talent_id, 'role_id', c.role_id, 'status', c.status,
      'asked_at', c.asked_at, 'answered_at', c.answered_at) order by c.asked_at), '[]')
  from availability_checks c join briefs b on b.id = c.brief_id
  where c.brief_id = p_brief and b.brand_id = _need('brand') $$;

-- Talent: their own open checks, anonymised. Role, date, days and city only: no brand, no brief title or text,
-- no fee. A check goes once the brief closes, the date passes or the brand sends that person an offer.
create or replace function public.my_checks() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'role', r.category, 'shoot_date', b.shoot_date, 'days', r.days,
      'city', b.city, 'status', c.status, 'asked_at', c.asked_at, 'answered_at', c.answered_at) order by b.shoot_date, c.asked_at), '[]')
  from availability_checks c join briefs b on b.id = c.brief_id join brief_roles r on r.id = c.role_id
  where c.talent_id = _need('talent') and b.status = 'open' and b.shoot_date >= current_date
    and (c.status = 'asked' or c.answered_at > now() - interval '7 days')
    and not exists (select 1 from bookings k where k.brief_id = b.id and k.talent_id = c.talent_id) $$;

-- Talent: answer one of their own checks. Declining carries no penalty and the brand sees no reason.
create or replace function public.answer_check(p_id uuid, p_free boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := _need('talent'); c availability_checks; b briefs; t talents;
begin
  select * into c from availability_checks where id = p_id;
  if c.id is null or c.talent_id <> u then raise exception 'Not found'; end if;
  select * into b from briefs where id = c.brief_id;
  if b.status <> 'open' or b.shoot_date < current_date then raise exception 'The brand no longer needs an answer'; end if;
  update availability_checks set status = case when p_free then 'free' else 'not_free' end, answered_at = now() where id = c.id;
  select * into t from talents where id = u;
  perform _notify(c.brand_id, null, _first(t.name) || case when p_free then ' is free on ' else ' isn''t free on ' end ||
    _dshort(b.shoot_date) || ' for “' || b.title || '”.' || case when p_free then ' Send an offer when you''re ready.' else '' end, '/jobs', true);
  return my_checks();
end $$;

revoke execute on function public._dshort(date), public._check_next(briefs, brief_roles, int) from public, anon, authenticated;
revoke execute on function public.check_availability(uuid, uuid[], uuid), public.brief_checks(uuid), public.my_checks(), public.answer_check(uuid, boolean) from public, anon;
grant execute on function public.check_availability(uuid, uuid[], uuid), public.brief_checks(uuid), public.my_checks(), public.answer_check(uuid, boolean) to authenticated;
grant execute on all functions in schema public to service_role;
