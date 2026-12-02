// Shoot Roster: a brand groups several creatives under one shoot (date, days, location, call time),
// sees the combined cost, is told which roles are still missing, and sends every offer in one go.
// Evidence for each choice is in docs/dev/shoot-roster.md.
//
//   bar      a black bar on the board with the shoot, head count and combined day rates, opening
//            the roster (Instacart, Blinkit, Skip and DoorDash cart bars while browsing)
//   header   one shared when and where for everyone (Uber Eats group order, Wolt "Where? When?")
//   people   one row each with their role and day rate (Uber Eats, Shopee and Grab group baskets)
//   missing  "Need a make-up artist?" rows that open the board on that role and date
//            (Navan "Add to trip" with Book, Trainline "Add a place to stay")
//   money    one combined breakdown before sending (Airbnb "Request to book" price details)
//   send     "Send 3 offers": each creative still gets their own offer through create_offer,
//            accepts or declines, and is paid through their own booking. Nothing about payments changes.
//
// A roster is a draft kept on this device until it is sent (localStorage, per brand account).
// Brand-only: talent never see it, and the database refuses offers from anyone but a brand.
import { S, A, C, F, go } from '../state.js';
import { rpc, photoUrl, uploadImage } from '../api.js';
import { $, esc, gbp, pounds, pct, dMed, dRange, andList, today, addDays, opts, USAGE, TERMS, toast, openLayer, closeLayer, refreshTop, topLayer, first, plural, rolesOf, emptyState, cancelWindow } from '../ui.js';
import { usagePicker, readUsage, usageOk, skillPicker, readSkills } from './contract.js';
import { ICON, RICON } from '../icons.js';
import { pkgOf, pkgNote, hoursTxt } from './rates.js';
import { tip, infoBtn } from '../tips.js';

// ---------------------------------------------------------------- storage (a draft on this device)
const key = () => `embr.roster.${S.me?.id || 'anon'}`;
export function load() {
  try { const r = JSON.parse(localStorage.getItem(key()) || '{}'); return Array.isArray(r.shoots) ? r : { shoots: [] }; } catch { return { shoots: [] }; }
}
function save(r) { try { localStorage.setItem(key(), JSON.stringify(r)); } catch { /* private mode: the roster lasts for this visit only */ } mem = r; }
let mem = null;
const roster = () => (mem && mem.uid === S.me?.id ? mem : (mem = { ...load(), uid: S.me?.id }));
const shootOf = (id) => roster().shoots.find((s) => s.id === id);
const newId = () => Math.random().toString(36).slice(2, 10);

// ---------------------------------------------------------------- missing roles
// On-camera talent need someone to shoot them and usually hair, make-up and styling.
// A roster with only crew needs someone in front of the camera. Shown as prompts, never added for the brand.
const ON_CAMERA = ['Model', 'Actor', 'UGC creator', 'Content creator'];
const CAMERA = ['Photographer', 'Videographer'];
export function missingRoles(crew) {
  const have = new Set(crew.flatMap((c) => skillsOf(c)));
  const out = [];
  const onCam = ON_CAMERA.some((r) => have.has(r));
  if (!onCam && crew.length) out.push('Model');
  if (onCam && !CAMERA.some((r) => have.has(r)) && !have.has('UGC creator')) out.push('Photographer');
  if (onCam) ['Make-up artist', 'Hair stylist', 'Stylist'].forEach((r) => { if (!have.has(r)) out.push(r); });
  return out.slice(0, 3);
}
const people = (n) => (n === 1 ? '1 person' : `${n} people`);
const aRole = (r) => 'a ' + r.toLowerCase();

// ---------------------------------------------------------------- adding people
// A package picked on the creative's profile (Full day or Half day) sets their rate in the roster, and a
// half day books one day whatever the shoot's length. It only fills the offer's day rate and days.
const crewPkg = (t, key) => { const p = key ? pkgOf(t, key) : null; return p ? { key: p.key, label: p.label, hours: p.hours, includes: p.includes, days: p.days, price: p.price } : null; };
// Which of the shoot's days each person is booked for (Luke's snag list, 2026-11-26): a two-day shoot can have
// one model on day 1, another on day 2, and a third on both. Days are indexes from 0 (the shoot's first day),
// next to each other so each person still gets one offer and one booking. A half-day package is one day.
// Pattern: Klook's row of date chips inside the booking sheet; IHG and Trip.com show the stay as a range.
export const skillsOf = (c) => (c.picked?.length ? c.picked : [c.role].filter(Boolean));
export function daysOf(c, s) {
  const n = Math.max(1, +s.days || 1);
  let d = (Array.isArray(c.dayset) ? c.dayset : []).filter((i) => i >= 0 && i < n);
  if (c.pkg?.days) d = d.slice(0, 1);
  if (!d.length) d = c.pkg?.days ? [0] : [...Array(n).keys()];
  return [...new Set(d)].sort((a, b) => a - b);
}
export const crewDays = (c, s) => daysOf(c, s).length;
export const crewStart = (c, s) => daysOf(c, s)[0];
const dayGap = (c, s) => { const d = daysOf(c, s); return d.at(-1) - d[0] + 1 !== d.length; };
const crewDate = (c, s) => (s.date ? addDays(crewStart(c, s), s.date) : '');
function addTo(shoot, t, briefRole, pkgKey) {
  const pkg = crewPkg(t, pkgKey);
  const had = shoot.crew.find((c) => c.id === t.id);
  if (had) {
    if (!pkg || had.pkg?.key === pkg.key) return false;
    Object.assign(had, { pkg, day_rate: pkg.price }); // picked another package: switch, don't add twice
    shoot.updated = Date.now();
    return 'switched';
  }
  const rs = rolesOf(t);
  const role = rs.includes(briefRole) ? briefRole : rs[0] || '';
  shoot.crew.push({ id: t.id, name: t.name, photo: t.photo || null, roles: rs, role, picked: [role].filter(Boolean), day_rate: pkg?.price || t.day_rate || 200,
    usage_fee: shoot.role_fees && role in shoot.role_fees ? +shoot.role_fees[role] || 0 : ON_CAMERA.includes(role) ? +shoot.usage_fee || 0 : 0, dayset: null, pkg, city: t.city, verified: !!t.verified });
  shoot.updated = Date.now();
  return true;
}

// "Add to shoot" on the CreativeCard: a short sheet (DESIGN_RULES 3.1) listing the brand's shoot rosters,
// then open briefs to start one from, then a new shoot. Picking adds the creative and keeps the brand browsing.
A['add-shoot'] = async (el) => {
  const { id, name, pkg = '' } = el.dataset;
  const r = roster();
  const briefs = (await rpc('my_briefs')).filter((b) => b.status === 'open' && b.shoot_date >= today() && !r.shoots.some((s) => s.brief_id === b.id));
  const row = (attrs, ttl, sub) => `<button type="button" class="shoot-row" data-a="shoot-pick" data-id="${id}" data-pkg="${esc(pkg)}" ${attrs}><span class="grow"><span class="ttl">${ttl}</span><span class="s g">${sub}</span></span><span aria-hidden="true">›</span></button>`;
  const rosters = r.shoots.map((s) => row(`data-shoot="${s.id}"`, esc(s.title || 'Untitled group booking'), `${s.date ? dRange(s.date, s.days) : 'No date yet'}${s.location ? ' · ' + esc(s.location) : ''} · ${people(s.crew.length)}${s.crew.some((c) => c.id === id) ? ' · already in' : ''}`)).join('');
  openLayer({
    kind: 'dialog',
    cls: 'fsheet shootsheet',
    head: `<h2 class="t-24">Add ${esc(first(name))} to a group booking</h2>`,
    body: `${rosters ? `<h3 class="s g mb8">Your group bookings</h3>${rosters}` : ''}
      ${briefs.length ? `<h3 class="s g mb8${rosters ? ' mt24' : ''}">Start from a brief</h3>${briefs.map((b) => row(`data-brief="${b.id}"`, esc(b.title), `${dMed(b.shoot_date)} · ${esc((b.roles?.length ? b.roles.map((r) => r.category) : [b.category]).join(', '))}`)).join('')}` : ''}
      ${row('', 'A new group booking', 'Set the date and place next')}
      ${tip('brand-group-booking', 'Group bookings', 'Book everyone for one shoot and send their offers together. You pay the deposits in one go; each person is signed off and paid on their own.')}`,
  });
};
A['shoot-pick'] = async (el) => {
  const { id, shoot: sid, brief: bid, pkg } = el.dataset;
  const r = roster();
  const t = await rpc('talent_detail', { p_id: id });
  let s = sid && shootOf(sid);
  let briefRole = null;
  if (!s && bid) {
    const b = await rpc('brief_detail', { p_id: bid });
    s = fromBrief(b);
    r.shoots.unshift(s);
  }
  if (s?.brief_id && s.role_cats?.length) briefRole = s.role_cats.find((c) => rolesOf(t).includes(c)) || null;
  if (!s) { s = { id: newId(), brief_id: null, title: '', date: addDays(14), days: 1, location: '', call_time: '', usage_where: USAGE[0], usage_term: '12 months', content_agreed: '', notes: '', crew: [] }; r.shoots.unshift(s); }
  const added = addTo(s, t, briefRole, pkg);
  r.current = s.id;
  save(r);
  closeLayer();
  renderRosterBar();
  const p = s.crew.find((c) => c.id === t.id)?.pkg;
  toast(added === 'switched' ? `${first(t.name)} is now booked for a ${p.label.toLowerCase()} in ${s.title || 'this shoot'}`
    : added ? `${first(t.name)} added to ${s.title || 'your new shoot'}${p ? ` for a ${p.label.toLowerCase()}` : ''}` : `${first(t.name)} is already in this shoot`);
  if (!s.title) openRoster(s.id);
};

// a roster started from a brief: its date, days, usage and brief, and each role's usage fee
function fromBrief(b) {
  const roles = b.roles?.length ? b.roles : [{ category: b.category, usage_fee: b.usage_fee || 0 }];
  return { id: newId(), brief_id: b.id, title: b.title, date: b.shoot_date, days: b.days || 1, location: '', call_time: '', usage_terms: b.usage_terms?.where ? b.usage_terms : null,
    usage_where: b.usage || USAGE[0], usage_fee: roles[0].usage_fee || 0, role_fees: Object.fromEntries(roles.map((x) => [x.category, x.usage_fee || 0])),
    role_cats: roles.map((x) => x.category), content_agreed: '', notes: b.description || '', crew: [] };
}
// Rosters section (snag list 2): every roster draft, so several shoots can run at once
export const rosterList = () => roster().shoots;
export function newRoster() {
  const r = roster();
  const s = { id: newId(), brief_id: null, title: '', date: addDays(14), days: 1, location: '', call_time: '', usage_where: USAGE[0], usage_term: '12 months', content_agreed: '', notes: '', crew: [] };
  r.shoots.unshift(s); r.current = s.id; save(r);
  openRoster(s.id);
}
// "Shoot roster" on a job: open that brief's roster, or start one from it
export function rosterForBrief(b) {
  const r = roster();
  let s = r.shoots.find((x) => x.brief_id === b.id);
  if (!s) { s = fromBrief(b); r.shoots.unshift(s); }
  r.current = s.id; save(r);
  openRoster(s.id);
}

// ---------------------------------------------------------------- the bar on the board
export function renderRosterBar() {
  let bar = document.getElementById('rosterbar');
  const show = S.me?.role === 'brand' && S.tab === 'board' && roster().shoots.some((s) => s.crew.length);
  document.body.classList.toggle('has-rbar', !!show);
  if (!show) { bar?.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'rosterbar'; document.body.appendChild(bar); }
  const r = roster();
  const s = shootOf(r.current) || r.shoots.find((x) => x.crew.length);
  const rates = s.crew.reduce((n, c) => n + (+c.day_rate || 0), 0);
  const more = r.shoots.filter((x) => x !== s && x.crew.length).length;
  bar.innerHTML = `<button type="button" class="rbar" data-a="roster" data-shoot="${s.id}" aria-label="Group booking: ${esc(s.title || 'new shoot')}, ${people(s.crew.length)}, ${pounds(rates)} in day rates">
    <span class="rb-faces" aria-hidden="true">${s.crew.slice(0, 3).map((c) => `<i style="${c.photo ? `background-image:url('${esc(photoUrl(c.photo))}')` : ''}">${c.photo ? '' : esc(c.name[0] || '')}</i>`).join('')}</span>
    <span class="grow rb-txt"><b>${esc(s.title || 'New shoot')}</b><span>${s.date ? dRange(s.date, s.days) + ' · ' : ''}${people(s.crew.length)}${more ? ` · ${plural(more, 'other group booking')}` : ''}</span></span>
    <span class="rb-sum"><b>${pounds(rates)}</b><span>day rates</span></span></button>`;
}

// ---------------------------------------------------------------- the roster screen
// A pushed full screen with a sticky footer, because it ends in offers that commit money (DESIGN_RULES 3.3).
A.roster = (el) => openRoster(el.dataset.shoot);
export function openRoster(sid) {
  const r = roster();
  const s = shootOf(sid) || r.shoots[0];
  if (!s) return toast('Add someone to a group booking from the board first');
  r.current = s.id; save(r);
  const layer = rosterLayer(s);
  if (topLayer()?.roster) refreshTop(layer); else openLayer(layer);
}

// an empty roster: the shoot's details are kept, and the next step is the board on the shoot date
// (HBX and Nike empty bag: icon, one line, one black button; Warby Parker adds quick routes by type)
function emptyCrew(s) {
  const quick = ['Model', 'Photographer', 'Make-up artist'];
  return emptyState({ cls: 'left', icon: RICON.people, title: 'No one on this shoot yet',
    body: `Tap “Add to group” on anyone on the board. Each creative gets their own offer with ${s.date ? dMed(s.date) : 'this date'}${s.location ? ', ' + esc(s.location) : ''} and the brief below.`,
    actions: [{ label: s.date ? `See who's free ${dMed(s.date)}` : 'Browse the board', a: 'roster-find', data: { role: '', shoot: s.id }, primary: true },
      ...quick.map((r) => ({ label: r, a: 'roster-find', data: { role: r, shoot: s.id } }))] });
}
function rosterLayer(s) {
  const r = roster();
  const others = r.shoots.filter((x) => x.id !== s.id);
  const miss = missingRoles(s.crew);
  const unsent = s.crew.filter((c) => !c.sent);
  const nDays = Math.max(1, +s.days || 1);
  const person = (c) => {
    const ph = photoUrl(c.photo);
    const on = daysOf(c, s);
    const dayChips = nDays > 1 && !c.sent ? `<fieldset class="fsec rr-days"><legend class="xs g">Booked for</legend><div class="chips mt4">${[...Array(nDays).keys()].map((i) => `<button type="button" class="chip" data-a="roster-day" data-crew="${c.id}" data-i="${i}" aria-pressed="${on.includes(i)}">${s.date ? dMed(addDays(i, s.date)) : 'Day ' + (i + 1)}</button>`).join('')}</div>
      ${dayGap(c, s) ? `<p class="xs rr-err" role="alert">Pick days next to each other. For days apart, add them to a second group booking.</p>` : c.pkg?.days ? '<p class="xs g mt4">Half-day package: one day.</p>' : ''}</fieldset>` : '';
    return `<div class="rperson" data-crew="${c.id}"><div class="rrow"><div class="thumb" style="${ph ? `background-image:url('${esc(ph)}')` : ''}">${ph ? '' : esc(c.name[0] || '')}</div>
      <div class="grow rr-main"><div class="rr-nm">${esc(c.name)}${c.verified ? ICON.tick : ''}</div>
        <div class="s g">${esc(andList(skillsOf(c)))}, ${esc(c.city)}${s.date ? ' · ' + esc(dRange(crewDate(c, s), crewDays(c, s))) : ''}</div>
        ${c.pkg ? `<div class="xs rr-pkg">${esc(c.pkg.label)} · ${esc(hoursTxt(c.pkg.hours).toLowerCase())}${c.pkg.days ? ' · one day' : ''}</div>` : ''}
        ${c.err ? `<p class="xs rr-err" role="alert">${esc(c.err)}</p>` : ''}</div>
      ${c.sent ? `<button type="button" class="link s" data-a="booking" data-id="${c.sent}">Offer sent</button>`
        : `<button type="button" class="rr-x" data-a="roster-remove" data-crew="${c.id}" aria-label="Remove ${esc(c.name)}">${ICON.x}</button>`}</div>
      ${c.sent ? '' : `<div class="rr-more">
        ${c.roles.length > 1 ? skillPicker(c.roles, skillsOf(c), { label: `Booking ${first(c.name)} as`, crew: c.id }) : ''}
        ${dayChips}
        <div class="rr-money">
          <label class="field">Day rate, £ <span class="hint">Their time</span><input class="in" type="number" inputmode="numeric" min="5" step="5" value="${esc(c.day_rate)}" data-input="roster-edit" data-crew="${c.id}" data-k="day_rate"></label>
          <label class="field">Usage fee, £ <span class="hint">Using the photos</span><input class="in" type="number" inputmode="numeric" min="0" step="5" value="${esc(c.usage_fee || 0)}" data-input="roster-edit" data-crew="${c.id}" data-k="usage_fee"></label>
        </div></div>`}</div>`;
  };
  return {
    kind: 'sheet', roster: s.id, label: 'Group booking',
    head: `<div class="grow st-hd"><b class="st-ttl">Group booking</b>${others.length ? `<span class="xs g">${plural(r.shoots.length, 'group booking')} in progress</span>` : ''}</div>`,
    body: `${others.length ? `<nav class="chips rshoots mb16" aria-label="Your group bookings">${r.shoots.map((x) => `<button type="button" class="chip" data-a="roster" data-shoot="${x.id}" aria-pressed="${x.id === s.id}">${esc(x.title || 'New shoot')}</button>`).join('')}</nav>` : ''}
    <form id="f-roster" data-shoot="${s.id}" class="rform">
      <label class="field"><span class="sr">Shoot name</span><input class="in rtitle display" name="title" required value="${esc(s.title)}" placeholder="Name this shoot" data-input="roster-field" autocomplete="off"></label>
      <section class="rwhen" aria-label="When and where">
        <label class="field">Shoot date<input class="in" type="date" name="date" required min="${today()}" value="${esc(s.date)}" data-change="roster-field"></label>
        <label class="field">Days<input class="in" type="number" name="days" min="1" max="14" value="${esc(s.days)}" data-input="roster-field" data-change="roster-redraw"></label>
        <p class="span s rrange" id="rrange">${s.date ? esc(dRange(s.date, s.days)) : ''}${nDays > 1 && s.crew.length ? '. Pick who works which day under each person.' : ''}</p>
        <label class="field span">Location<input class="in" name="location" value="${esc(s.location)}" placeholder="Studio or address" data-input="roster-field"></label>
        <label class="field span">Call time<input class="in" name="call_time" value="${esc(s.call_time)}" placeholder="9am" data-input="roster-field"></label>
      </section>

      <h3 class="rsec">Who's booked <span class="g">${s.crew.length}</span></h3>
      <div class="rcrew">${s.crew.map(person).join('') || emptyCrew(s)}</div>
      ${miss.length && s.crew.length ? `<div class="rmiss" aria-label="Roles not in this shoot yet">${miss.map((m) => `<button type="button" class="rneed" data-a="roster-find" data-role="${esc(m)}" data-shoot="${s.id}">${RICON[m] || ICON.plus}<span class="grow"><b>Need ${aRole(m)}?</b><span class="s g">See who's free ${s.date ? 'on ' + dMed(s.date) : ''}</span></span><span aria-hidden="true">›</span></button>`).join('')}</div>` : ''}
      ${s.crew.length ? `<button type="button" class="btn sm mt12" data-a="roster-find" data-role="" data-shoot="${s.id}">${ICON.plus}Add someone else</button>` : ''}

      <h3 class="rsec">Where you'll use the photos ${infoBtn('usage')}</h3>
      <p class="s g mb8">The same for everyone. Usage fees are set under each name.</p>
      ${usagePicker(s.usage_terms || s.usage_where, { who: 'brand', hours: s.day_hours || '' })}
      <label class="field mt16">What you'll ask them to do <span class="hint">Nothing outside this can be asked on the day.</span><textarea class="in" name="content_agreed" rows="2" data-input="roster-field">${esc(s.content_agreed)}</textarea></label>
      <h3 class="rsec">Shoot brief</h3>
      ${moodEditor(s.mood || [], 'roster-mood', s.id)}
      <label class="field mt16">Moodboard link <span class="hint">Pinterest, Drive or similar, optional</span><input class="in" name="board_link" type="url" placeholder="https://" value="${esc(s.board_link || '')}" data-input="roster-field"></label>
      <label class="field mt16">Notes for everyone <span class="hint">The look, what to bring</span><textarea class="in" name="notes" rows="2" data-input="roster-field">${esc(s.notes)}</textarea></label>

      <h3 class="rsec">Combined cost</h3>
      <div class="panel tint" id="rquote">${unsent.length ? '<div class="empty">Working it out…</div>' : '<p class="s g">Every offer in this shoot has been sent.</p>'}</div>
      ${unsent.length ? `<label class="check mt24"><input type="checkbox" name="agree" required> <span>I accept the <button class="link" type="button" data-a="agreement-preview">Embr booking agreement</button> for each offer, including a 50% deposit for each person once they accept (paid together in one payment) and free cancellation until ${cancelWindow(S.me.settings)}.</span></label>` : ''}
      <button type="button" class="link s mt24 rdel" data-a="roster-delete" data-shoot="${s.id}">Delete this group booking</button>
    </form>`,
    // Fresha keeps the running total and count pinned while you build a group: "£x · N people · deposits £y when they accept"
    foot: unsent.length ? `<div class="grow rfoot" aria-live="polite"><span class="rf-top"><b class="money" id="rtotal">–</b><span class="rf-n" id="rcount">· ${people(unsent.length)}</span></span><span class="xs g" id="rdep">Deposits when they accept. Nothing to pay until then.</span></div><button class="btn primary" type="submit" form="f-roster">Send ${unsent.length === 1 ? 'offer' : plural(unsent.length, 'offer')}</button>` : '',
    after: () => quoteAll(s.id),
  };
}

// one quote per person, added up; each quote is the same server quote the single offer form uses
let qSeq = 0;
async function quoteAll(sid) {
  const s = shootOf(sid);
  const box = $('#rquote');
  if (!s || !box) return;
  const crew = s.crew.filter((c) => !c.sent);
  if (!crew.length) return;
  const seq = ++qSeq;
  const qs = await Promise.all(crew.map((c) => rpc('quote', { p_talent: c.id, p_day_rate: +c.day_rate || 0, p_days: crewDays(c, s), p_usage_fee: +c.usage_fee || 0 }).catch(() => null)));
  if (seq !== qSeq || !document.contains(box) || qs.some((q) => !q)) return;
  // a founding brand's fee-free first booking covers one person; everyone after them is at the usual rate
  const st = S.me.settings;
  qs.forEach((q, i) => {
    if (i === 0 || q.fee_rate !== 0) return;
    const ef = Math.round(q.talent_fee_p * st.fee_first), tot = q.talent_fee_p + ef, dep = Math.round(tot * st.deposit_rate);
    qs[i] = { ...q, fee_rate: st.fee_first, embr_fee_p: ef, total_p: tot, deposit_p: dep, balance_p: tot - dep };
  });
  const sum = (k) => qs.reduce((n, q) => n + q[k], 0);
  box.innerHTML = `<div class="ledger">
    ${crew.map((c, i) => `<div class="r"><span>${esc(c.name)}<span class="when">${esc(andList(skillsOf(c)))} · ${s.date ? esc(dRange(crewDate(c, s), crewDays(c, s))) + ', ' : ''}${c.pkg?.days ? esc(c.pkg.label.toLowerCase()) : `${crewDays(c, s)} day${crewDays(c, s) > 1 ? 's' : ''}`} at ${pounds(c.day_rate)}${+c.usage_fee ? ` + ${pounds(c.usage_fee)} usage` : ''}</span></span><span>${gbp(qs[i].talent_fee_p)}</span></div>`).join('')}
    <div class="r"><span>Embr fees<span class="when">${qs[0].fee_rate === 0 ? `None for ${esc(first(crew[0].name))}, your first booking. ${pct(S.me.settings.fee_first)} for everyone else` : 'Set per person, the same as booking each one on their own'}</span></span><span>${gbp(sum('embr_fee_p'))}</span></div>
    <div class="r t"><span>Total for ${people(crew.length)}</span><span>${gbp(sum('total_p'))}</span></div>
    <div class="r sub"><span>Deposits, paid as each person accepts</span><span>${gbp(sum('deposit_p'))}</span></div>
    <div class="r sub"><span>Balances at sign-off</span><span>${gbp(sum('balance_p'))}</span></div></div>
    <p class="xs g mt8">Each person gets their fee in full. Embr takes no commission from talent.</p>`;
  const tot = $('#rtotal');
  if (tot) tot.textContent = gbp(sum('total_p'));
  const cnt = $('#rcount');
  if (cnt) cnt.textContent = '· ' + people(crew.length);
  const dep = $('#rdep');
  if (dep) dep.textContent = `Deposits ${gbp(sum('deposit_p'))} when they accept`;
}

// ---------------------------------------------------------------- editing
let qT;
const requote = (sid) => { clearTimeout(qT); qT = setTimeout(() => quoteAll(sid), 250); };
// the usage chips and hours are saved with the draft, like every other roster field
document.addEventListener('usagechange', (e) => {
  const form = e.target.closest('#f-roster');
  const s = form && shootOf(form.dataset.shoot);
  if (!s) return;
  s.usage_terms = readUsage(form);
  s.day_hours = form.day_hours?.value || '';
  s.updated = Date.now();
  save(roster());
});
C['roster-field'] = (el) => {
  const s = shootOf(el.form.dataset.shoot);
  if (!s) return;
  s[el.name] = el.name === 'days' ? Math.max(1, Math.min(14, +el.value || 1)) : el.value;
  s.updated = Date.now();
  save(roster());
  renderRosterBar();
  if (el.name === 'days') { requote(s.id); const rr = $('#rrange'); if (rr && s.date) rr.textContent = dRange(s.date, s[el.name]); }
  if (el.name === 'date') openRoster(s.id);
};
C['roster-edit'] = (el) => {
  const s = shootOf(el.closest('form').dataset.shoot);
  const c = s?.crew.find((x) => x.id === el.dataset.crew);
  if (!c) return;
  c[el.dataset.k] = ['day_rate', 'usage_fee'].includes(el.dataset.k) ? Math.max(0, +el.value || 0) : el.value;
  save(roster());
  renderRosterBar();
  requote(s.id);
};
C['roster-redraw'] = (el) => { const s = shootOf(el.form.dataset.shoot); if (s) openRoster(s.id); };
// a day chip: several days for a full-day booking, one for a half-day package; at least one stays picked
A['roster-day'] = (el) => {
  const s = shootOf(el.closest('form').dataset.shoot);
  const c = s?.crew.find((x) => x.id === el.dataset.crew);
  if (!c) return;
  const i = +el.dataset.i;
  let d = daysOf(c, s);
  if (c.pkg?.days) d = [i];
  else if (d.includes(i)) { if (d.length === 1) return toast('Keep at least one day picked'); d = d.filter((x) => x !== i); }
  else d = [...d, i];
  c.dayset = d;
  save(roster());
  openRoster(s.id);
};
// skills picked under a person: one offer covers all of them, and the missing-role prompts update
document.addEventListener('skillchange', (e) => {
  const form = e.target.closest('#f-roster');
  const box = e.target.closest('.skillpick');
  const s = form && shootOf(form.dataset.shoot);
  const c = s?.crew.find((x) => x.id === box?.dataset.crew);
  if (!c) return;
  c.picked = readSkills(box);
  c.role = c.picked[0];
  save(roster());
  openRoster(s.id);
});
A['roster-remove'] = (el) => {
  const s = shootOf(el.closest('form').dataset.shoot);
  s.crew = s.crew.filter((c) => c.id !== el.dataset.crew);
  save(roster());
  renderRosterBar();
  openRoster(s.id);
};
A['roster-delete'] = (el) => {
  const r = roster();
  r.shoots = r.shoots.filter((s) => s.id !== el.dataset.shoot);
  save(r);
  closeLayer();
  renderRosterBar();
  toast('Group booking deleted');
};
// "Need a make-up artist?": back to the board on that role, free on the shoot date (handled by the board)
A['roster-find'] = (el) => {
  const s = shootOf(el.dataset.shoot);
  closeLayer();
  A['board-find']?.({ role: el.dataset.role, date: s?.date || '' });
};

// ---------------------------------------------------------------- moodboard (roster and shoot thread)
// Up to 12 images, uploaded to the brand's own folder in the photos bucket. The database only accepts
// paths inside that folder. A grid of tiles with a remove button each (shown in the shoot thread brief).
export function moodEditor(paths, kind, sid = '') {
  return `<div class="moodedit" data-kind="${kind}" data-shoot="${esc(sid)}"><div class="me-grid">${paths.map((m) => `<div class="me-i" data-mood="${esc(m)}"><img src="${esc(photoUrl(m))}" alt=""><button type="button" class="me-x" data-a="mood-remove" aria-label="Remove image">${ICON.x}</button></div>`).join('')}
    ${paths.length < 12 ? `<label class="me-add">${ICON.plus}<span class="xs">Add images</span><input type="file" accept="image/*" multiple class="sr" data-change="mood-add"></label>` : ''}</div></div>`;
}
function moodPaths(box) { return [...box.querySelectorAll('[data-mood]')].map((x) => x.dataset.mood); }
function moodSave(box) {
  if (box.dataset.kind !== 'roster-mood') return;
  const sh = shootOf(box.dataset.shoot);
  if (sh) { sh.mood = moodPaths(box); save(roster()); }
}
C['mood-add'] = async (el) => {
  const box = el.closest('.moodedit');
  const files = [...el.files].slice(0, 12 - moodPaths(box).length);
  el.closest('.me-add').classList.add('busy');
  try {
    for (const f of files) {
      const path = await uploadImage(S.me.id, f);
      el.closest('.me-add').insertAdjacentHTML('beforebegin', `<div class="me-i" data-mood="${esc(path)}"><img src="${esc(photoUrl(path))}" alt=""><button type="button" class="me-x" data-a="mood-remove" aria-label="Remove image">${ICON.x}</button></div>`);
    }
  } finally { el.closest('.me-add')?.classList.remove('busy'); el.value = ''; }
  moodSave(box);
};
A['mood-remove'] = (el) => { const box = el.closest('.moodedit'); el.closest('.me-i').remove(); moodSave(box); };

// ---------------------------------------------------------------- sending
// One offer per person through the same create_offer the single offer form uses, so the database checks
// (brand only, profile published, date free, agreement ticked) and the payment flow are unchanged.
// If one fails, the others still go and the failure stays in the roster with its reason.
export async function sendRoster(form) {
  const s = shootOf(form.dataset.shoot);
  if (!s) return;
  const d = Object.fromEntries(new FormData(form).entries());
  const crew = s.crew.filter((c) => !c.sent);
  if (!crew.length) return;
  const usage_terms = readUsage(form);
  if (!usage_terms.where.length) throw new Error('Pick where you\'ll use the photos');
  if (!usageOk(usage_terms)) throw new Error('Type how many months the photos can be used for, from 1 to 120');
  if (!d.agree) throw new Error('Tick the box to accept the booking agreement');
  // the shared brief becomes a shoot (kept on the draft, so a resend after a failure reuses it),
  // then one offer per person through shoot_offer, which takes the shared details from the shoot
  if (!s.shoot_id) {
    s.shoot_id = await rpc('create_shoot', { p: { title: s.title, shoot_date: s.date, days: s.days, location: s.location, call_time: s.call_time,
      usage_terms, day_hours: d.day_hours ? +d.day_hours : null, content_agreed: s.content_agreed, brief: s.notes, moodboard: s.mood || [], board_link: s.board_link || '', brief_id: s.brief_id || null } });
    save(roster());
  }
  const gap = crew.find((c) => dayGap(c, s));
  if (gap) throw new Error(`Pick days next to each other for ${first(gap.name)}`);
  for (const c of crew) {
    try {
      c.sent = await rpc('shoot_offer', { p_shoot: s.shoot_id, p: {
        talent_id: c.id, start_day: crewStart(c, s), days: crewDays(c, s), day_rate: +c.day_rate, usage_fee: +c.usage_fee || 0, roles: skillsOf(c),
        // the package goes in their offer's notes, as long as the brand hasn't changed the rate from it
        // (the shared notes travel as the shoot brief, so they aren't repeated here)
        notes: c.pkg && +c.day_rate === c.pkg.price ? pkgNote(c.pkg) : '', agree: !!d.agree, role: skillsOf(c)[0] || null,
      } });
      c.err = null;
    } catch (e) { c.err = e.message; }
  }
  const sent = crew.filter((c) => c.sent), failed = crew.filter((c) => !c.sent);
  const r = roster();
  if (!failed.length) r.shoots = r.shoots.filter((x) => x.id !== s.id); else s.crew = s.crew.filter((c) => !c.sent);
  save(r);
  renderRosterBar();
  if (!failed.length) {
    closeLayer();
    go('/bookings');
    const { openShoot } = await import('./shoot.js');
    await openShoot(s.shoot_id);
    // "Offer sent" sheet over the group booking (R11 item 2)
    const { offerSent, layerReady } = await import('./sent.js');
    await layerReady((l) => l?.shoot === s.shoot_id);
    const hrs = S.me.settings?.offer_reply_hours;
    return offerSent({ names: sent.map((c) => c.name), group: true, shoot: s.shoot_id,
      reply: hrs ? `Each person has ${hrs} hours to reply. Any offer not accepted in that time lapses, and nothing is charged for it.` : '' });
  }
  openRoster(s.id);
  toast(`${plural(sent.length, 'offer')} sent. ${plural(failed.length, 'offer')} couldn't be sent: see the reason under each name.`, 6000);
}
F['f-roster'] = sendRoster;
