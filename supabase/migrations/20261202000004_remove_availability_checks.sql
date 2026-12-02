-- Remove brand-asked availability checks (D19).
-- Decision (Luke, 2026-12-02): talent already block out the dates they can't do, and a brief's ranked matches only
-- include people who are free on its dates (_is_free in _rank_role), so a separate "Check availability" step isn't
-- needed. Brands go straight from the matches to an offer. This undoes 20261202000001_availability_checks.sql
-- (already deployed, so it isn't edited): the ranked list loses its 'check' field, and the table and functions go.

-- the ranked list for a brief role: as 20261202000003 (review nudge kept), without the availability 'check' field
create or replace function public._rank_role(b briefs, r brief_roles) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(card order by rk), '[]') from (
    select _talent_card(t) || jsonb_build_object('away', t.city <> b.city,
             'in_range', coalesce(t.day_rate between r.rate_min and r.rate_max, false),
             'gender_unstated', r.gender <> 'any' and t.gender is null,
             'offered', exists (select 1 from bookings k where k.brief_id = b.id and k.talent_id = t.id and k.status not in ('declined','withdrawn','cancelled')),
             'optioned', exists (select 1 from brief_options o where o.role_id = r.id and o.talent_id = t.id and o.status in ('held','offered'))) card,
           row_number() over (order by coalesce(t.day_rate between r.rate_min and r.rate_max, false) desc, (t.city <> b.city),
             (r.gender <> 'any' and t.gender is null),
             greatest(r.rate_min - coalesce(t.day_rate, 0), coalesce(t.day_rate, 0) - r.rate_max, 0), t.age_verified desc,
             (select count(*) from talent_photos p where p.talent_id = t.id and p.role = r.category)
               + (select count(*) from talent_links l where l.talent_id = t.id and l.role = r.category)
               + _review_nudge(t.id) desc, t.created_at) rk
    from talents t
    where t.published and r.category = any (t.roles) and _is_free(t.id, b.shoot_date, r.days)
      and (t.city = b.city or (r.travel = 'covered' and _travels_to(t, b.city)))
      and (r.category <> 'Model' or _fits(t, r.specs))
      and (r.gender = 'any' or t.gender is null or t.gender = r.gender)
      and (not b.only_in_range or t.day_rate between r.rate_min and r.rate_max)
    order by rk limit 12) x $$;

drop function if exists public.check_availability(uuid, uuid[], uuid);
drop function if exists public.brief_checks(uuid);
drop function if exists public.my_checks();
drop function if exists public.answer_check(uuid, boolean);
drop function if exists public._check_next(briefs, brief_roles, int);
drop function if exists public._dshort(date);
drop table if exists public.availability_checks;
