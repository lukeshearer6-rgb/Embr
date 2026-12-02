-- Private star reviews (R11 item 7, flow 15).
-- Decision (Luke, 2026-12-02): "Brands rate after sign-off; talent never see stars; ratings only feed ranking."
--
-- After a booking is signed off (status 'completed'), the brand can rate the person once, on three separate
-- 1-5 scales: punctuality, communication, and "as on their profile" (looks and skills matched the profile),
-- plus an optional private note to Embr. Like Airtasker's "Usama won't see your star rating".
--
-- Who can see what:
--   * talent: nothing, ever. No function, view, booking detail, card or notification returns a rating, a
--     count or the fact that a review exists. The table has no grants and no policies.
--   * brands: can submit a review for their own completed booking, once, and can ask whether they still
--     need to rate that booking (yes or no). They never read anyone's scores, including other brands'.
--   * Embr staff: read-only averages and notes on the admin site (ops_reviews).
--   * ranking: _rank_role and _rank use a small, bounded nudge from the ratings (see _review_nudge_for).

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  talent_id uuid not null references public.talents (id) on delete cascade,
  punctuality smallint not null check (punctuality between 1 and 5),
  communication smallint not null check (communication between 1 and 5),
  as_profile smallint not null check (as_profile between 1 and 5),
  note text check (note is null or char_length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists reviews_talent on public.reviews (talent_id);
alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;

-- THE ONE PLACE for the ranking threshold and weight.
-- n = number of reviews, avg = mean of all three scales across those reviews (1 to 5).
--   * fewer than 3 reviews: 0, no effect at all (one brand's bad day shouldn't move anyone).
--   * 3 or more: round((avg - 3) * 2), so between -4 and +4. A 3.0 average is neutral.
-- The nudge is added to the portfolio-depth key in _rank_role and _rank (photos plus links for the role),
-- which is the second-to-last tie-breaker. So it only reorders people who are already equal on day rate fit,
-- locality, casting and the 18+ check; it can never lift someone out of range or above a closer match.
create or replace function public._review_nudge_for(n bigint, avg numeric) returns int
language sql immutable as $$
  select case when coalesce(n, 0) < 3 or avg is null then 0
              else greatest(-4, least(4, round((avg - 3) * 2)::int)) end $$;

create or replace function public._review_nudge(p_talent uuid) returns int
language sql stable security definer set search_path = public as $$
  select _review_nudge_for(count(*), avg((punctuality + communication + as_profile) / 3.0))
  from reviews where talent_id = p_talent $$;

-- the ranked list for a brief role: as 20261202000001, plus the review nudge on the portfolio-depth key.
-- The card itself carries no rating fields.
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
               + (select count(*) from talent_links l where l.talent_id = t.id and l.role = r.category)
               + _review_nudge(t.id) desc, t.created_at) rk
    from talents t
    where t.published and r.category = any (t.roles) and _is_free(t.id, b.shoot_date, r.days)
      and (t.city = b.city or (r.travel = 'covered' and _travels_to(t, b.city)))
      and (r.category <> 'Model' or _fits(t, r.specs))
      and (r.gender = 'any' or t.gender is null or t.gender = r.gender)
      and (not b.only_in_range or t.day_rate between r.rate_min and r.rate_max)
    order by rk limit 12) x $$;

-- the older single-role ranking (staff Open briefs list): as 20261125000004, plus the same nudge
create or replace function public._rank(b briefs) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(card order by rk), '[]') from (
    select _talent_card(t) || jsonb_build_object('away', t.city <> b.city,
             'offered', exists (select 1 from bookings k where k.brief_id = b.id and k.talent_id = t.id)) card,
           row_number() over (order by (t.city <> b.city), abs(coalesce(t.day_rate, 0) - b.day_rate), t.age_verified desc,
             (select count(*) from talent_photos p where p.talent_id = t.id and p.role = b.category)
               + (select count(*) from talent_links l where l.talent_id = t.id and l.role = b.category)
               + _review_nudge(t.id) desc, t.created_at) rk
    from talents t
    where t.published and b.category = any (t.roles) and _is_free(t.id, b.shoot_date, b.days)
      and (t.city = b.city or (b.travel = 'covered' and _travels_to(t, b.city)))
      and (b.category <> 'Model' or _fits(t, b.specs))
    order by rk limit 6) x $$;

-- Brand: does this booking still need rating? Only for the brand's own booking. Returns yes/no, never scores.
create or replace function public.booking_review(p_booking uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare u uuid := _need('brand'); k bookings;
begin
  select * into k from bookings where id = p_booking;
  if k.id is null or k.brand_id <> u then raise exception 'Booking not found'; end if;
  return jsonb_build_object('rated', exists (select 1 from reviews where booking_id = k.id),
    'can_rate', k.status = 'completed' and not exists (select 1 from reviews where booking_id = k.id));
end $$;

-- Brand: rate the person on their own completed booking, once.
create or replace function public.submit_review(p_booking uuid, p_punctuality int, p_communication int, p_as_profile int, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := _need('brand'); k bookings; v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  select * into k from bookings where id = p_booking for update;
  if k.id is null or k.brand_id <> u then raise exception 'Booking not found'; end if;
  if k.status <> 'completed' then raise exception 'You can rate once the booking is signed off'; end if;
  if exists (select 1 from reviews where booking_id = k.id) then raise exception 'You''ve already rated this booking'; end if;
  if p_punctuality is null or p_communication is null or p_as_profile is null
     or p_punctuality not between 1 and 5 or p_communication not between 1 and 5 or p_as_profile not between 1 and 5 then
    raise exception 'Tap a star on each row';
  end if;
  if char_length(coalesce(v_note, '')) > 1000 then raise exception 'Keep the note under 1,000 characters'; end if;
  insert into reviews (booking_id, brand_id, talent_id, punctuality, communication, as_profile, note)
  values (k.id, k.brand_id, k.talent_id, p_punctuality, p_communication, p_as_profile, v_note);
  -- no notification and no booking log line: the talent must not learn a review exists
  return jsonb_build_object('rated', true, 'can_rate', false);
end $$;

-- Embr staff: each reviewed person's averages and notes, read-only.
create or replace function public.ops_reviews() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if _role() is distinct from 'ops' then raise exception 'Not allowed'; end if;
  return coalesce((select jsonb_agg(x order by x->>'name') from (
    select jsonb_build_object('talent_id', t.id, 'name', t.name, 'count', count(*),
        'punctuality', round(avg(v.punctuality), 1), 'communication', round(avg(v.communication), 1),
        'as_profile', round(avg(v.as_profile), 1),
        'overall', round(avg((v.punctuality + v.communication + v.as_profile) / 3.0), 1),
        'nudge', _review_nudge_for(count(*), avg((v.punctuality + v.communication + v.as_profile) / 3.0)),
        'notes', coalesce(jsonb_agg(jsonb_build_object('note', v.note, 'brand', br.name, 'title', k.title, 'at', v.created_at)
            order by v.created_at desc) filter (where v.note is not null), '[]')) x
    from reviews v join talents t on t.id = v.talent_id join brands br on br.id = v.brand_id join bookings k on k.id = v.booking_id
    group by t.id, t.name) y), '[]');
end $$;

revoke execute on function public._review_nudge_for(bigint, numeric), public._review_nudge(uuid) from public, anon, authenticated;
revoke execute on function public.booking_review(uuid), public.submit_review(uuid, int, int, int, text), public.ops_reviews() from public, anon;
grant execute on function public.booking_review(uuid), public.submit_review(uuid, int, int, int, text), public.ops_reviews() to authenticated;
grant execute on all functions in schema public to service_role;
