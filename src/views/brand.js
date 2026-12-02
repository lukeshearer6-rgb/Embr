// Brand screens: board (to-dos and talent search), jobs/briefs with Embr's
// best-fit ranking, the offer form, shortlist and account.
import { VIEWS, A, F, C, S, go, refreshMe, rerender } from '../state.js';
import { rpc, photoUrl, roleRules, modelOptions, uploadImage } from '../api.js';
import { specsFields, readSpecs, specsTxt, DRESS, SUITS } from './model.js';
import { confirmDialog, $, esc, gbp, pounds, pct, dMed, dLong, today, addDays, opts, CATS, CITIES, USAGE, TERMS, toast, openLayer, closeLayer, replaceLayer, topLayer, layerCount, refreshTop, formData, loading, skelCards, emptyState, plural, first, untilTxt, rolesOf, rolesTxt, rolePlural, travelTxt, dRange, dRangeLong, andList, cancelWindow, genderTxt } from '../ui.js';
import { usagePicker, readUsage, usageOk, skillPicker, readSkills } from './contract.js';
import { ICON, RICON } from '../icons.js';
import { creativeCard, videoHost } from './card.js';
import { packagesOf, pkgOf, hoursTxt, pkgNote } from './rates.js';
import { renderRosterBar, rosterList, newRoster } from './roster.js';
import './jobs.js';
import { groupRow, isSolo, groupIsPast, groupNeedsYou, afterGroupPay } from './shoot.js';
import { briefsList } from './jobs.js';
import { comp, thumb, bookingItem, groupBookings, calendar, gallery, stHTML, workByRole } from './common.js';
import { tip, infoBtn, tipsRow } from '../tips.js';
import './checks.js';
import { offerSent, layerReady } from './sent.js';

const V = VIEWS.brand;
// city starts as null so the brand's own city is only filled in once; '' means anywhere
const f = { category: '', city: null, date: '', max_rate: '', q: '', specs: {} };
const people = (n) => (n === 1 ? '1 person' : `${n} people`);
const query = (x) => ({ ...x, city: x.city || '' });

// ---------------------------------------------------------------- board
// Phone-first discovery: role pills switch the top-level category (Airbnb, Thumbtack),
// a row of filter pills shows what is applied (Peerspace) and opens one filter sheet
// with a live count on its button (Airbnb, Fiverr, Klook). Brand-only: talent never see it.
V.board = async () => {
  if (f.city === null) f.city = S.me.brand?.city || 'Manchester';
  const [bookings, talent, briefs] = await Promise.all([rpc('my_bookings'), rpc('search_talent', { f: query(f) }), rpc('my_briefs').catch(() => [])]);
  const todo = [];
  bookings.filter((b) => b.status === 'accepted' && !b.shoot_id).forEach((b) => todo.push([b, `${first(b.talent.name)} accepted. Pay the ${gbp(b.deposit_p)} deposit to confirm`, 'Pay deposit', 'pay', true]));
  // a group booking's deposits are one payment, so one row per group (snag list 3)
  const groups = {};
  bookings.filter((b) => b.status === 'accepted' && b.shoot_id).forEach((b) => (groups[b.shoot_id] = groups[b.shoot_id] || []).push(b));
  Object.entries(groups).forEach(([sid, l]) => todo.push([{ ...l[0], id: sid }, `${andList(l.map((b) => first(b.talent.name)))} accepted. Pay ${l.length === 1 ? 'the deposit' : 'their deposits in one payment'}: ${gbp(l.reduce((n, b) => n + b.deposit_p, 0))}`, 'Pay', 'shoot-pay', true]));
  bookings.filter((b) => b.status === 'wrapped' && b.balance_checkout_url).forEach((b) => todo.push([b, `Your bank needs you to confirm the ${gbp(b.balance_p)} balance`, 'Confirm payment', 'booking', true]));
  bookings.filter((b) => b.status === 'wrapped' && !b.balance_checkout_url).forEach((b) => todo.push([b, `${first(b.talent.name)} has wrapped. Sign off to pay the balance, or it signs off automatically at ${untilTxt(b.auto_signoff_at)}`, 'Sign off', 'booking']));
  return `${setupPanel(S.me.brand, bookings, briefs)}
  ${todo.length ? `<section class="todo" aria-label="Needs you">${todo.slice(0, 6).map(([b, txt, btn, a, primary]) => `<div class="item">${thumb(b.talent)}<div class="grow"><div class="ttl">${esc(b.title)}</div><div class="meta"><span>${esc(txt)}</span></div></div><button class="btn ${primary ? 'primary' : ''} sm" data-a="${a}" data-id="${b.id}">${btn}</button></div>`).join('')}</section>` : ''}
  <section class="band"><h1 class="display t-72">Find talent</h1>
    <label class="bsearch mt24">${ICON.search}<input type="search" name="q" value="${esc(f.q)}" placeholder="Search names, looks, skills" data-input="searchq" aria-label="Search talent" enterkeyhint="search"></label></section>
  <nav class="cats" aria-label="Talent roles">${['', ...CATS].map((c) => `<button type="button" class="cat" data-a="board-cat" data-cat="${esc(c)}" aria-pressed="${f.category === c}">${RICON[c] || ''}<span>${c ? esc(c) : 'All'}</span></button>`).join('')}</nav>
  <div class="frow" id="frow">${filterRow()}</div>
  <p class="s g fcount" id="count" aria-live="polite">${people(talent.length)}</p>
  <div id="results">${results(talent)}</div>`;
};

// "Get set up" on the brand's first visits (Nextdoor business page, monday.com): a segmented bar and ticks, the
// brand twin of the talent "Get ready to be booked" panel. Only the brand name is needed before booking (the
// database refuses an offer without it); the card is added at the first deposit, so it isn't a step here.
function setupSteps(b, bookings, briefs) {
  return [
    ['Add your company details', 'Your brand name is needed before you book. Talent see it on offers.', !!(b?.name && b?.contact_name), 'account', 'Add details'],
    ['Add your logo', 'Talent see it on offers and bookings.', !!b?.logo, 'account', 'Add logo'],
    ['Post a brief or send your first offer', 'A brief gets you a ranked list for each role.', bookings.length > 0 || (briefs || []).length > 0, 'brief', 'Post a brief'],
  ];
}
function setupPanel(b, bookings, briefs) {
  const s = setupSteps(b, bookings, briefs);
  const done = s.filter((x) => x[2]).length;
  if (done === s.length) return '';
  return `<section class="setup mb24" aria-label="Get set up"><div class="row between"><h3>Get set up</h3><span class="s g">${done} of ${s.length}</span></div>
    <div class="segbar mt12" role="progressbar" aria-valuemin="0" aria-valuemax="${s.length}" aria-valuenow="${done}" aria-label="${done} of ${s.length} done">${s.map((x) => `<i class="${x[2] ? 'on' : ''}"></i>`).join('')}</div>
    <ul class="setup-l mt8">${s.map(([l, sub, ok, go, btn]) => `<li class="${ok ? 'ok' : ''}"><span class="su-tick" aria-hidden="true">${ok ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>' : ''}</span><span class="grow"><b>${l}</b>${ok ? '<span class="xs g">Done</span>' : `<span class="xs g">${sub}</span>`}</span>${ok ? '' : go === 'brief' ? `<button class="btn sm" data-a="postjob">${btn}</button>` : `<button class="btn sm" data-tab="${go}">${btn}</button>`}</li>`).join('')}</ul>
    <p class="xs g mt8">No card is needed until someone accepts your offer: you pay the 50% deposit then, by card through Stripe.</p></section>`;
}

V.board.skeleton = () => `<section class="band"><h1 class="display t-72">Find talent</h1><div class="bsearch mt24" aria-hidden="true">${ICON.search}<i class="sk-l w50" style="margin:0;background-color:var(--backdrop)"></i></div></section>
  <div class="cats" aria-hidden="true">${['', ...CATS].slice(0, 5).map((c) => `<span class="cat">${RICON[c] || ''}<span>${c || 'All'}</span></span>`).join('')}</div>
  <p class="s g fcount"><i class="sk-l w30" style="margin:0"></i></p>${skelCards(4)}`;

// what's applied, as pills; each opens the filter sheet at its own section
const isToday = (d) => d === today();
const isTomorrow = (d) => d === addDays(1);
const dateTxt = (d) => (!d ? 'Any date' : isToday(d) ? 'Today' : isTomorrow(d) ? 'Tomorrow' : dMed(d));
const rateTxt = (r) => (r ? `Up to ${pounds(+r)}` : 'Any day rate');
function activeCount(x) {
  const sp = x.category === 'Model' ? x.specs || {} : {};
  return [x.date, x.city, x.max_rate, sp.sizing, sp.height_min, sp.height_max, sp.dress?.length, sp.suit?.length].filter(Boolean).length;
}
function filterRow() {
  const n = activeCount(f);
  const pill = (sec, label, on) => `<button type="button" class="fpill" data-a="board-filters" data-sec="${sec}" aria-pressed="${!!on}">${esc(label)}${RICON.down}</button>`;
  return `<button type="button" class="fpill fbtn" data-a="board-filters" aria-label="Filters${n ? `, ${n} on` : ''}">${RICON.filter}<span>Filters</span>${n ? `<b class="fbadge">${n}</b>` : ''}</button>
    ${pill('when', dateTxt(f.date), f.date)}${pill('where', f.city || 'Anywhere', f.city)}${pill('rate', rateTxt(f.max_rate), f.max_rate)}`;
}

// the filter sheet: changes stay in a draft, the button shows how many people match, Show applies
let draft = null, cT = 0;
function sheetBody(d) {
  const chip = (field, v, label) => `<button type="button" class="chip" data-a="fset" data-k="${field}" data-v="${esc(v)}" aria-pressed="${(d[field] || '') === v}">${esc(label)}</button>`;
  const picked = d.date && !isToday(d.date) && !isTomorrow(d.date);
  const sp = d.specs || {};
  const model = d.category !== 'Model' ? '' : `<section class="fsec" data-sec="model"><h3>Model details</h3>
    <div class="fgrid2"><label class="field">Sizes<select class="in" name="m_sizing" data-change="fdraft"><option value="">Any sizes</option><option value="womenswear" ${sp.sizing === 'womenswear' ? 'selected' : ''}>Womenswear</option><option value="menswear" ${sp.sizing === 'menswear' ? 'selected' : ''}>Menswear</option></select></label>
    ${sp.sizing === 'womenswear' ? `<label class="field">Dress size<select class="in" name="m_size" data-change="fdraft"><option value="">Any</option>${DRESS.map((x) => `<option ${String(sp.dress?.[0]) === String(x) ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`
      : sp.sizing === 'menswear' ? `<label class="field">Suit size<select class="in" name="m_size" data-change="fdraft"><option value="">Any</option>${SUITS.map((x) => `<option ${sp.suit?.[0] === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>` : '<span></span>'}
    <label class="field">Height from (cm)<input class="in" type="number" inputmode="numeric" name="m_hmin" value="${sp.height_min ?? ''}" placeholder="Any" min="120" max="220" data-change="fdraft"></label>
    <label class="field">Height to (cm)<input class="in" type="number" inputmode="numeric" name="m_hmax" value="${sp.height_max ?? ''}" placeholder="Any" min="120" max="220" data-change="fdraft"></label></div></section>`;
  return `<form id="f-filters">
    <section class="fsec" data-sec="when"><h3>Availability</h3>
      <div class="chips mt12">${chip('date', '', 'Any date')}${chip('date', today(), 'Today')}${chip('date', addDays(1), 'Tomorrow')}<button type="button" class="chip" data-a="fpick" aria-pressed="${!!picked}">${picked ? esc(dMed(d.date)) : 'Pick a date'}</button></div>
      <input class="in mt12" type="date" name="date" value="${picked ? d.date : ''}" min="${today()}" data-change="fdraft" aria-label="Shoot date" ${picked ? '' : 'hidden'}></section>
    <section class="fsec" data-sec="where"><h3>Location</h3>
      <div class="chips mt12">${chip('city', '', 'Anywhere')}${CITIES.map((c) => chip('city', c, c)).join('')}</div></section>
    <section class="fsec" data-sec="rate"><h3>Most you'll pay a day</h3>
      <label class="money-in mt12"><span>£</span><input class="in" type="number" inputmode="numeric" name="max_rate" value="${esc(d.max_rate)}" placeholder="Any" min="0" step="10" data-input="fdraft" aria-label="Maximum day rate in pounds"></label></section>
    ${model}</form>`;
}
async function recount() {
  const btn = $('[data-a=fapply]');
  if (!btn) return;
  const n = (await rpc('search_talent', { f: query(draft) })).length;
  if (document.contains(btn)) btn.textContent = n ? `Show ${people(n)}` : 'No one matches';
}
const recountSoon = () => { clearTimeout(cT); cT = setTimeout(recount, 200); };
function redrawSheet() {
  const bd = $('#f-filters');
  if (!bd) return;
  const y = bd.closest('.dialog')?.scrollTop;
  bd.outerHTML = sheetBody(draft);
  const dlg = $('.dialog.fsheet');
  if (dlg && y != null) dlg.scrollTop = y;
  recountSoon();
}
A['board-filters'] = (el) => {
  draft = structuredClone(f);
  openLayer({
    kind: 'dialog',
    cls: 'fsheet',
    head: '<h2 class="t-24">Filters</h2>',
    body: sheetBody(draft),
    foot: '<button type="button" class="btn quiet" data-a="fclear">Clear all</button><span class="grow"></span><button type="button" class="btn ink" data-a="fapply">Show results</button>',
    after: (root) => {
      const sec = el.dataset.sec && root.querySelector(`.fsec[data-sec="${el.dataset.sec}"]`);
      if (sec) sec.scrollIntoView({ block: 'start' });
      recount();
    },
  });
};
A.fset = (el) => { draft[el.dataset.k] = el.dataset.v; redrawSheet(); };
A.fpick = () => { const i = $('#f-filters [name=date]'); i.hidden = false; i.focus(); try { i.showPicker?.(); } catch { /* not supported */ } };
C.fdraft = (el) => {
  const d = formData($('#f-filters'));
  if (el.name === 'date' && d.date) draft.date = d.date;
  draft.max_rate = d.max_rate || '';
  if (draft.category === 'Model') {
    const sizing = d.m_sizing || '';
    const sizeV = sizing === (draft.specs?.sizing || '') ? d.m_size || '' : '';
    draft.specs = { sizing, height_min: d.m_hmin ? +d.m_hmin : '', height_max: d.m_hmax ? +d.m_hmax : '',
      dress: sizing === 'womenswear' && sizeV ? [+sizeV] : [], suit: sizing === 'menswear' && sizeV ? [sizeV] : [] };
  }
  // a new date or size type changes the chips and fields, so draw the sheet again
  if (el.name === 'date' || el.name === 'm_sizing') return redrawSheet();
  recountSoon();
};
A.fclear = () => { draft = { ...draft, date: '', city: '', max_rate: '', specs: {} }; redrawSheet(); };
A.fapply = async () => { Object.assign(f, draft, { q: f.q }); closeLayer(); await runSearch(); };

A['board-cat'] = async (el) => {
  if (f.category === el.dataset.cat) return;
  f.category = el.dataset.cat;
  f.specs = {};
  document.querySelectorAll('[data-a=board-cat]').forEach((b) => b.setAttribute('aria-pressed', b === el));
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  await runSearch();
};

// talent cards for the board: the shared CreativeCard (src/views/card.js)
const feedCard = (t) => creativeCard(t);
// zero results: say why, then the one change most likely to bring people back (Tabby, alias, Artsy:
// "No results" + Clear all; Thrive Market and Instacart repeat the search words)
const PILOT = 'Embr is invite-only during the pilot, so the board is still filling up.';
function noResults() {
  const n = activeCount(f);
  const q = (f.q || '').trim();
  const clearF = { label: 'Clear filters', a: 'board-reset', primary: !q };
  const allRoles = { label: 'Show every role', a: 'board-allroles', link: true };
  if (q) return emptyState({ icon: RICON.nosearch, title: `No one matches “${q}”`, body: 'Check the spelling, or search a look or skill (for example “streetwear”) instead of a name.',
    actions: [{ label: 'Clear search', a: 'board-clearq', primary: true }, ...(n ? [{ ...clearF, primary: false }] : []), ...(f.category ? [allRoles] : [])] });
  if (n) return emptyState({ icon: RICON.filter, title: `No ${f.category ? rolePlural(f.category) : 'one'} ${f.category ? 'match' : 'matches'} these filters`,
    body: `Try another date, a higher day rate or Anywhere. ${PILOT}`, actions: [clearF, ...(f.category ? [allRoles] : [])] });
  if (f.category) return emptyState({ icon: RICON[f.category] || RICON.people, title: `No ${rolePlural(f.category)} on the board yet`, body: PILOT, actions: [{ ...allRoles, link: false, primary: true }] });
  return emptyState({ icon: RICON.people, title: 'The board is still filling up', body: `${PILOT} Post a brief and Embr ranks everyone who fits it as they join.`, actions: [{ label: 'Post a brief', a: 'postjob', primary: true }] });
}
function results(list) {
  if (!list.length) return noResults();
  const here = list.filter((t) => !t.away), away = list.filter((t) => t.away);
  return (here.length ? `<div class="feed">${here.map(feedCard).join('')}</div>` : '') +
    (away.length ? `<h2 class="sec mt48">Will travel to ${esc(f.city)}</h2><p class="s g mb24">Based elsewhere. Travel costs are on each profile.</p><div class="feed">${away.map(feedCard).join('')}</div>` : '');
}
// from the Shoot Roster's "Need a make-up artist?": the board on that role, free on the shoot date
A['board-find'] = async ({ role = '', date = '' }) => {
  Object.assign(f, { category: role, date: date && date >= today() ? date : '', specs: {} });
  if (S.tab !== 'board' || !$('#results')) return go('/board');
  document.querySelectorAll('[data-a=board-cat]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === role));
  document.querySelector(`[data-a=board-cat][data-cat="${role}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  window.scrollTo({ top: 0 });
  await runSearch();
  renderRosterBar();
};
A['board-reset'] = async () => { Object.assign(f, { date: '', city: '', max_rate: '', specs: {} }); await runSearch(); };
A['board-clearq'] = async () => { const i = $('.band [name=q]'); if (i) i.value = ''; f.q = ''; await runSearch(); };
A['board-allroles'] = async () => {
  f.category = ''; f.specs = {};
  document.querySelectorAll('[data-a=board-cat]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === ''));
  await runSearch();
};
// while a search runs, the grid shows card-shaped skeletons; the search box and pills stay live (Faire, TikTok Shop).
// Only after 150ms, so a quick answer never flashes grey.
let sSeq = 0;
async function runSearch() {
  if (!$('#results')) return;
  f.q = $('.band [name=q]')?.value || '';
  const seq = ++sSeq;
  const t = setTimeout(() => { if (seq === sSeq && $('#results')) { $('#results').innerHTML = skelCards(4); $('#results').setAttribute('aria-busy', 'true'); } }, 150);
  const list = await rpc('search_talent', { f: query(f) }).finally(() => clearTimeout(t));
  if (seq !== sSeq || !$('#results')) return;
  $('#results').removeAttribute('aria-busy');
  $('#results').innerHTML = results(list);
  $('#count').textContent = people(list.length);
  $('#frow').innerHTML = filterRow();
}
C.search = runSearch;
let qT;
C.searchq = () => { clearTimeout(qT); qT = setTimeout(runSearch, 250); };

A.save = async (el) => {
  const on = await rpc('toggle_shortlist', { p_talent: el.dataset.id });
  document.querySelectorAll(`[data-a=save][data-id="${el.dataset.id}"]`).forEach((b) => { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Remove from shortlist' : 'Save to shortlist'); });
  toast(on ? 'Saved to your shortlist' : 'Removed from your shortlist');
};

// ---------------------------------------------------------------- creative detail (brand-facing)
// A pushed full screen with the tab bar hidden and one sticky bar, because it leads to a booking
// (DESIGN_RULES 1.6, 3.3). Evidence for each part is in docs/dev/rates-and-detail.md.
//   hero      swipeable photos edge to edge, then the showreel tile, with a "1 / 6" counter and a
//             round heart (Booksy and Fiverr profile headers, DESIGN_RULES 2.4)
//   packages  Full day and Half day as tappable rows with price and hours (Booksy service options,
//             Fiverr package tabs); the picked one sets the price in the bar
//   dates     the next six weeks, unavailable days struck through (Airbnb "When?")
//   bar       price of the picked package beside "Add to group" (Peerspace and Airbnb listing bars)
// Brand-only actions: talent never see this screen's bar, and nothing here lets talent apply.
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
function detailHero(t) {
  const ph = (t.photos || []).map((p) => photoUrl(p.path));
  const slides = ph.map((u, i) => `<div class="cd-slide"><img src="${esc(u)}" alt="${esc(t.name)}, photo ${i + 1}" loading="${i ? 'lazy' : 'eager'}" decoding="async" draggable="false"></div>`);
  if (t.reel?.url) slides.push(`<a class="cd-slide cd-video" href="${esc(t.reel.url)}" target="_blank" rel="noopener"><span class="cc-play">${PLAY}</span><span class="cc-vt">${esc(t.reel.title || 'Video')}</span><span class="cc-vh">${esc(videoHost(t.reel.url))}</span></a>`);
  if (!slides.length) slides.push(`<div class="cd-slide cd-empty"><span class="pname">${esc(t.name).replace(' ', '<br>')}</span></div>`);
  const isB = S.me?.role === 'brand';
  return `<div class="cd-hero"><div class="cd-media" tabindex="0" aria-label="Photos of ${esc(t.name)}">${slides.join('')}</div>
    ${slides.length > 1 ? `<span class="cd-count" aria-hidden="true"><span class="cd-i">1</span> / ${slides.length}</span>` : ''}
    ${isB ? `<button class="save cd-save" data-a="save" data-id="${t.id}" aria-pressed="${!!t.saved}" aria-label="${t.saved ? 'Remove from shortlist' : 'Save to shortlist'}">${ICON.heart}</button>` : ''}</div>`;
}
function pkgRows(t, picked) {
  const pk = packagesOf(t);
  if (!pk.length) return '';
  return `<section class="cd-sec" aria-labelledby="cd-pk"><h3 id="cd-pk">Packages</h3>
    <div class="pkgs mt12" role="radiogroup" aria-label="Packages">${pk.map((p) => `<button type="button" class="pkg" role="radio" aria-checked="${p.key === picked}" data-a="pick-pkg" data-k="${p.key}" data-price="${p.price}" data-label="${p.label}">
      <span class="pk-dot" aria-hidden="true"></span><span class="grow"><b>${p.label}</b><span class="s g">${hoursTxt(p.hours)}</span>${p.includes ? `<span class="xs pk-inc">${esc(p.includes)}</span>` : ''}</span><b class="money">${pounds(p.price)}</b></button>`).join('')}</div></section>`;
}
export async function talentSheet(id, extra = {}) {
  const [t, rules, checks] = await Promise.all([rpc('talent_detail', { p_id: id }), roleRules().catch(() => ({})),
    extra.brief && S.me?.role === 'brand' ? rpc('brief_checks', { p_brief: extra.brief }).catch(() => []) : null]);
  if (checks) extra = { ...extra, check: (checks.filter((c) => c.talent_id === id).find((c) => !extra.role || c.role_id === extra.role) || {}).status || null };
  return detailLayer(t, rules, extra);
}
// opened from a brief: the sticky bar asks whether they're free first (D19), then offers once they've answered
function briefBar(t, extra) {
  const st = extra.check;
  const say = st === 'free' ? `<span class="st ok xs">Free on your date</span>` : st === 'not_free' ? '<span class="st off xs">Not free on your date</span>'
    : st === 'asked' ? '<span class="st wait xs">Asked · waiting for an answer</span>' : '<span class="xs g">Ask if they\'re free on your brief\'s date</span>';
  const act = st ? `<button class="btn primary cd-add" data-a="offer" data-id="${t.id}" data-brief="${extra.brief}" ${extra.role ? `data-role="${extra.role}"` : ''}>Send offer</button>`
    : `<button class="btn primary cd-add cd-check" data-a="check-avail" data-brief="${extra.brief}" data-role="${extra.role || ''}" data-id="${t.id}" data-name="${esc(t.name)}" data-gender="${esc(t.gender || '')}">Check availability</button>`;
  return `<div class="grow pbar cd-bar"><div>${t.day_rate ? `<span class="s">From</span> <b class="money">${pounds(t.day_rate)}</b> <span class="s">a day</span>` : '<span class="s">No day rate yet</span>'}</div><div>${say}</div></div>${act}`;
}
document.addEventListener('embr:checked', (e) => {
  const d = topLayer()?.detail;
  if (d?.extra?.brief !== e.detail.brief) return;
  e.detail.wait.push(talentSheet(d.t.id, d.extra).then((l) => { if (topLayer()?.detail?.t?.id === d.t.id) refreshTop(l); }).catch(() => {}));
});
function detailLayer(t, rules, extra) {
  const isB = S.me?.role === 'brand';
  const st = S.me.settings;
  const rate = S.me.brand?.first_booking_free ? 0 : st.fee_first;
  const pk = pkgOf(t, extra.pkg || 'full');
  const trust = [t.verified ? 'ID checked, 18+' : 'ID check not done yet', t.rebooked_by ? `Rebooked by ${plural(t.rebooked_by, 'brand')}` : '', t.completed ? `${plural(t.completed, 'job')} on Embr` : ''].filter(Boolean);
  return {
    kind: 'sheet', label: t.name, detail: { t, rules, extra },
    head: `<div class="grow s g">${esc(rolesTxt(t))}, ${esc(t.city)}</div>`,
    body: `${detailHero(t)}
      <div class="cd-id"><h2 class="cd-name">${esc(t.name)}${t.verified ? ICON.tick : ''}</h2>
        <div class="rolebadges mt12" aria-label="What they do">${rolesOf(t).map((r) => `<span>${esc(r)}</span>`).join('')}</div>
        <p class="s g mt12">${trust.map(esc).join(' · ')}</p>
        ${t.verified ? '' : '<p class="xs g mt4">They\'ll need to pass it before they can accept.</p>'}</div>
      ${pkgRows(t, pk?.key)}
      <section class="cd-sec"><h3>Details</h3><dl class="statline">${t.height ? `<div><dt>Height</dt><dd>${esc(t.height)}</dd></div>` : ''}${t.gender ? `<div><dt>Gender</dt><dd>${esc(genderTxt(t.gender))}</dd></div>` : ''}<div><dt>Based in</dt><dd>${esc(t.city)}</dd></div><div><dt>Travel</dt><dd>${esc(travelTxt(t))}</dd></div></dl></section>
      <section class="cd-sec"><h3 class="mb12">Next six weeks</h3>${calendar(t)}</section>
      <section class="cd-sec"><h3>About</h3><p class="measure mt8">${esc(t.bio) || '<span class="g">No bio yet.</span>'}</p>
        ${t.tags?.length ? `<div class="chips mt16">${t.tags.map((x) => `<span class="chip" style="cursor:default">${esc(x)}</span>`).join('')}</div>` : ''}
        ${t.comfort ? `<h4 class="s mt24 mb8">Comfortable with</h4><p class="s">${esc(t.comfort)}</p>` : ''}
        ${t.instagram ? `<p class="s g mt16">Instagram / TikTok: ${esc(t.instagram)}</p>` : ''}</section>
      <section class="cd-sec cd-work">${workByRole(t, rules)}</section>
      ${isB ? `<p class="cd-single"><button type="button" class="link s" data-a="offer" data-id="${t.id}" ${extra.brief ? `data-brief="${extra.brief}"` : ''} data-pkg="${pk?.key || ''}">Send ${esc(first(t.name))} an offer on their own</button></p>` : ''}`,
    foot: isB && extra.brief ? briefBar(t, extra) : isB ? `<div class="grow pbar cd-bar"><div><b class="money" id="cd-price">${pk ? pounds(pk.price) : '–'}</b> <span class="s" id="cd-pkg">${pk ? pk.label.toLowerCase() : ''}</span></div><div class="xs g">${rate ? `+ ${pct(rate)} Embr fee` : 'No Embr fee on your first booking'} · nothing to pay until they accept</div></div>
      <button class="btn primary cd-add" data-a="add-shoot" data-id="${t.id}" data-name="${esc(t.name)}" data-pkg="${pk?.key || ''}">${ICON.plus}Add to group</button>` : '',
    after: (root) => {
      const m = root.querySelector('.sheet:last-of-type .cd-media');
      if (m) m.addEventListener('scroll', () => { const i = root.querySelector('.sheet:last-of-type .cd-i'); if (i) i.textContent = Math.round(m.scrollLeft / m.clientWidth) + 1; }, { passive: true });
    },
  };
}
// picking a package moves the price in the sticky bar and what "Add to group" and the single offer carry
A['pick-pkg'] = (el) => {
  const top = topLayer();
  if (top?.detail) { const d = top.detail; const nl = detailLayer(d.t, d.rules, { ...d.extra, pkg: el.dataset.k }); top.body = nl.body; top.foot = nl.foot; top.detail = nl.detail; }
  const sheet = el.closest('.sheet');
  sheet.querySelectorAll('[data-a=pick-pkg]').forEach((b) => b.setAttribute('aria-checked', b === el));
  sheet.querySelector('#cd-price').textContent = pounds(+el.dataset.price);
  sheet.querySelector('#cd-pkg').textContent = el.dataset.label.toLowerCase();
  sheet.querySelectorAll('[data-pkg]').forEach((b) => { b.dataset.pkg = el.dataset.k; });
};
const detailSkeleton = () => ({ kind: 'sheet', label: 'Loading profile', skel: true, head: '<div class="grow"><i class="sk-l w50" style="margin:0"></i></div>',
  body: `<div class="cd-hero skel sk-b" aria-hidden="true"></div><div class="skel-id" aria-busy="true" aria-label="Loading profile"><i class="sk-l big"></i><i class="sk-l w50"></i><i class="sk-l w70"></i>
    <i class="sk-l t w30" style="margin-top:32px"></i><div class="sk-b" style="height:64px;margin-top:12px;border-radius:var(--r)"></div><div class="sk-b" style="height:64px;margin-top:8px;border-radius:var(--r)"></div></div>` });
export async function openTalent(id, extra = {}) {
  const t = setTimeout(() => openLayer(detailSkeleton()), 120);
  let layer;
  try { layer = await talentSheet(id, extra); } catch (e) { if (topLayer()?.skel) closeLayer(); throw e; } finally { clearTimeout(t); }
  if (topLayer()?.skel) replaceLayer(layer); else openLayer(layer);
}
A.talent = (el) => openTalent(el.dataset.id, { brief: el.dataset.brief, role: el.dataset.role });

// ---------------------------------------------------------------- offer form
A.offer = async (el) => {
  if (!S.me.brand?.name) { closeLayer(); toast('Add your brand name in Account first'); return go('/account'); }
  const t = await rpc('talent_detail', { p_id: el.dataset.id });
  let brief = null;
  if (el.dataset.brief) brief = (await rpc('brief_detail', { p_id: el.dataset.brief }));
  // from a brief role: its days, its usage fee, and the talent's own rate kept inside the role's range
  const br = brief && ((brief.roles || []).find((r) => r.id === el.dataset.role) || (brief.roles || []).find((r) => rolesOf(t).includes(r.category)));
  const inRange = (x) => (br ? Math.min(br.rate_max, Math.max(br.rate_min, x || br.rate_max)) : x);
  const d = brief ? { title: brief.title, date: brief.shoot_date, days: br?.days || brief.days, rate: br ? inRange(t.day_rate) : brief.day_rate, usage: brief.usage_terms?.where ? brief.usage_terms : brief.usage, usage_fee: br ? br.usage_fee : brief.usage_fee || 0, notes: brief.description }
    : { title: '', date: addDays(14), days: 1, rate: t.day_rate || 200, usage: '', usage_fee: 0 };
  const rs = rolesOf(t);
  const want = br?.category || brief?.category;
  const asRole = rs.includes(want) ? want : rs[0];
  const optionId = el.dataset.option || '';
  const hrs = S.me.settings.option_hours || 24;
  // a package picked on their profile fills the day rate (and one day for a half day); brief rates win when starting from a brief
  const pks = packagesOf(t);
  const pk = !brief && el.dataset.pkg ? pkgOf(t, el.dataset.pkg) : null;
  if (pk) { d.rate = pk.price; if (pk.days) d.days = pk.days; }
  const layer = {
    kind: 'sheet', label: 'Book ' + t.name,
    head: `<div class="grow s g">You set the terms. ${esc(first(t.name))} accepts or declines.</div>`,
    body: `<h2 class="display t-48">Book ${esc(t.name)}</h2>
    <form id="f-offer" data-who="brand" data-t="${t.id}" data-name="${esc(t.name || '')}" data-brief="${brief?.id || ''}" data-option="${esc(optionId)}" data-pks="${esc(JSON.stringify(pks))}" class="mt24" style="max-width:720px">
    ${pks.length > 1 ? `<fieldset class="pkgpick mb24"><legend class="s mb8">Package</legend><div class="chips">${pks.map((p) => `<button type="button" class="chip" data-a="offer-pkg" data-k="${p.key}" data-rate="${p.price}" data-days="${p.days || ''}" aria-pressed="${pk?.key === p.key}">${p.label} · ${pounds(p.price)}</button>`).join('')}</div>
      <input type="hidden" name="pkg" value="${pk?.key || ''}"><p class="xs g mt8" id="pkg-note">${pk ? esc(pkgNote(pk)) + ' This is added to the offer.' : 'Optional. Picking one fills the rate.'}</p></fieldset>` : ''}
    <div class="fgrid">
      <label class="field span">What's the job?<input class="in" name="title" required value="${esc(d.title)}" placeholder="Summer drop lookbook"></label>
      ${rs.length > 1 ? `<div class="span">${skillPicker(rs, [asRole])}</div>` : `<input type="hidden" name="role" value="${esc(asRole || '')}">`}
      <label class="field">Shoot date<input class="in" type="date" name="shoot_date" required min="${today()}" value="${d.date}" data-change="quote"></label>
      <label class="field">Days<input class="in" type="number" name="days" min="1" max="14" value="${d.days}" data-input="quote"><span class="hint" id="offer-dates">${dRange(d.date, d.days)}</span></label>
      <label class="field">Day rate, £<input class="in" type="number" name="day_rate" min="5" step="5" required value="${d.rate}" data-input="quote"><span class="hint">For their time (the basic studio fee).${t.day_rate ? ` ${esc(first(t.name))}'s usual rate is ${pounds(t.day_rate)}.` : ''}${br ? ` Your range for this role: ${pounds(br.rate_min)}–${pounds(br.rate_max)}.` : ''}</span></label>
      <label class="field">Where<input class="in" name="location" placeholder="Studio or address"></label>
      <label class="field">Call time<input class="in" name="call_time" placeholder="9am"></label>
    </div>
    <h3 class="mt32">Where you'll use the photos ${infoBtn('usage')}</h3>
    <div class="mt12">${usagePicker(d.usage, { who: 'brand' })}</div>
    <label class="field mt16">Usage fee, £ <span class="hint">On top of the day rate, paid with the booking. £0 if none.</span><input class="in" type="number" name="usage_fee" min="0" step="5" value="${esc(d.usage_fee)}" data-input="quote"></label>
    <label class="field mt16">What you'll ask them to do <span class="hint">Nothing outside this can be asked on the day</span><textarea class="in" name="content_agreed" rows="2"></textarea></label>
    <label class="field mt16">Anything else <span class="hint">Brief, what to bring, hair and make-up</span><textarea class="in" name="notes" rows="3">${esc(d.notes || '')}</textarea></label>
    ${optionId ? `<fieldset class="mt24"><legend class="s">Time to answer</legend><div class="chips mt8">${[12, 24, 48].map((h) => `<label class="chip"><input type="radio" class="sr" name="respond_hours" value="${h}" ${h === hrs ? 'checked' : ''}>${h} hours</label>`).join('')}</div>
      ${tip('brand-options', 'Options are your backups', `If ${esc(first(t.name))} hasn't accepted in time, Embr asks before moving to your next option. They're never told their option number.`)}</fieldset>` : ''}
    <div class="panel tint mt24" id="quote">${loading()}</div>
    <label class="check mt24"><input type="checkbox" name="agree" required> <span>I accept the <button class="link" type="button" data-a="agreement-preview">Embr booking agreement</button>, including the 50% deposit when ${esc(first(t.name))} accepts and cancelling at no cost until ${cancelWindow(S.me.settings)}.</span></label>
    </form>`,
    foot: `<span class="grow s g">${esc(first(t.name))} has to accept before you pay anything.</span><button class="btn primary" type="submit" form="f-offer">Send offer</button>`,
    after: () => quote(),
  };
  if (el.closest('.sheet')) replaceLayer(layer); else openLayer(layer);
};
let qSeq = 0;
async function quote() {
  const form = $('#f-offer');
  if (!form) return;
  const d = formData(form);
  const seq = ++qSeq;
  if ($('#offer-dates') && d.shoot_date) $('#offer-dates').textContent = dRange(d.shoot_date, Math.max(1, +d.days || 1));
  const q = await rpc('quote', { p_talent: form.dataset.t, p_day_rate: +d.day_rate || 0, p_days: +d.days || 1, p_usage_fee: +d.usage_fee || 0 }).catch(() => null);
  if (!q || seq !== qSeq || !$('#quote')) return;
  $('#quote').innerHTML = `<div class="ledger">
    <div class="r"><span>Day rate, ${+d.days || 1} day${(+d.days || 1) > 1 ? 's' : ''}<span class="when">For their time</span></span><span>${gbp(q.session_p)}</span></div>
    ${q.talent_fee_p > q.session_p ? `<div class="r"><span>Usage fee<span class="when">For using the photos</span></span><span>${gbp(q.talent_fee_p - q.session_p)}</span></div>` : ''}
    <div class="r"><span>Embr fee, ${pct(q.fee_rate)} <span class="when">${esc(q.fee_label)}</span></span><span>${gbp(q.embr_fee_p)}</span></div>
    <div class="r t"><span>Total</span><span>${gbp(q.total_p)}</span></div>
    <div class="r sub"><span>Deposit when they accept</span><span>${gbp(q.deposit_p)}</span></div>
    <div class="r sub"><span>Balance at sign-off</span><span>${gbp(q.balance_p)}</span></div></div>
    <p class="xs g mt8">The talent gets ${gbp(q.talent_fee_p)} in full. Embr takes no commission from talent.</p>`;
}
C.quote = () => quote();
A['agreement-preview'] = () => openLayer({ kind: 'dialog', lg: true, head: '<h2 class="t-24">Embr booking agreement</h2>',
  body: `<p class="s g mb16">The full agreement, with your names, dates and amounts filled in, is attached to the offer and shown to both of you. It covers:</p>
  <ul class="s" style="padding-left:18px;line-height:1.9"><li>Embr provides the booking software and takes payment through Stripe. Embr is not an agency.</li><li>The talent is 18+ and ID-checked, and receives the talent fee in full.</li><li>The brand pays the Embr fee, a 50% deposit when the talent accepts, and the balance at sign-off.</li><li>Sign-off happens automatically ${S.me.settings.auto_signoff_hours} hours after the talent marks the job wrapped, unless a problem is reported.</li><li>Cancellation: full refund until ${cancelWindow(S.me.settings)} begins (by 11:59pm UK time). After that, the talent is paid ${pct(S.me.settings.late_cancel_share)} of the session fee.</li><li>Usage is written out in plain English: where, how long from the day it first goes live, and which countries. Anything else needs a new booking.</li><li>Nothing outside the agreed content can be asked on the day.</li><li>The talent signs by typing their name. Either of you can save a copy from the booking.</li><li>For 12 months, the brand books this talent through Embr.</li></ul>
  <p class="xs g mt16">Pilot draft, to be reviewed by a solicitor.</p>` });

A['offer-pkg'] = (el) => {
  const form = el.closest('form');
  const p = JSON.parse(form.dataset.pks).find((x) => x.key === el.dataset.k);
  form.querySelectorAll('[data-a=offer-pkg]').forEach((b) => b.setAttribute('aria-pressed', b === el));
  form.pkg.value = p.key;
  form.day_rate.value = p.price;
  if (p.days) form.days.value = p.days;
  $('#pkg-note').textContent = pkgNote(p) + ' This is added to the offer.';
  quote();
};
F['f-offer'] = async (form) => {
  const d = formData(form);
  if (d.pkg) {
    const p = JSON.parse(form.dataset.pks || '[]').find((x) => x.key === d.pkg);
    // only when the rate still matches the package, so a brand who changed the rate isn't told otherwise
    if (p && +d.day_rate === p.price) d.notes = [pkgNote(p), d.notes].filter(Boolean).join('\n');
  }
  const usage_terms = readUsage(form);
  if (!usage_terms.where.length) throw new Error('Pick where you\'ll use the photos');
  if (!usageOk(usage_terms)) throw new Error('Type how many months the photos can be used for, from 1 to 120');
  const p = {
    talent_id: form.dataset.t, brief_id: form.dataset.brief || null, title: d.title, shoot_date: d.shoot_date, days: +d.days, day_rate: +d.day_rate,
    usage_terms, day_hours: d.day_hours ? +d.day_hours : null, usage_fee: +d.usage_fee || 0, location: d.location, call_time: d.call_time, content_agreed: d.content_agreed, notes: d.notes, agree: !!d.agree,
    role: d.role || null, roles: form.querySelector('.skillpick') ? readSkills(form) : (d.role ? [d.role] : []),
  };
  const id = form.dataset.option ? await rpc('option_offer', { p_option: form.dataset.option, p, p_hours: +d.respond_hours || null }) : await rpc('create_offer', { p });
  closeLayer();
  // the route opens the booking only when nothing else is open (from a brief, the brief stays underneath)
  const under = layerCount();
  go('/booking/' + id);
  if (!under) await layerReady((l) => l?.bookingId === id);
  // "Offer sent" sheet (R11 item 2); "See the booking" opens it if it isn't already underneath
  const hrs = S.me.settings?.offer_reply_hours, who = esc(first(form.dataset.name || 'They'));
  offerSent({ names: [form.dataset.name || 'them'], booking: id,
    reply: hrs && !form.dataset.option ? `${who} has ${hrs} hours to reply. If it isn't accepted in that time, the offer lapses and nothing is charged.` : '' });
};

// ---------------------------------------------------------------- jobs (briefs): see jobs.js
// model details inside a brief role or the board filters: changing the sizing redraws that block only
C['spec-sizing'] = async (sel) => {
  const box = sel.closest('[data-specs]');
  const sp = { ...readSpecs(box.parentElement), sizing: sel.value };
  box.outerHTML = specsFields(await modelOptions(), sp);
};

// ---------------------------------------------------------------- bookings
// Talent: their bookings. Brands: one Bookings tab for everything (snag list 3, Luke 2026-12-01), with
// Upcoming / Briefs / Past at the top (Tock, Peerspace, IHG: a segmented control over one bookings list).
// A group booking is one row with stacked faces and "Group · 3 people" (Booking.com trip cards group the
// bookings inside one trip; Fresha calls it a "group appointment"); a solo booking is one row per person.
export async function bookingsView() {
  if (S.me.role === 'brand') return brandBookings();
  const list = await rpc('my_bookings');
  const g = groupBookings(list);
  const sec = (t, l, empty) => `<h2 class="sec mt32">${t}</h2>${l.length ? `<div class="list">${l.map(bookingItem).join('')}</div>` : `<div class="empty" style="padding:16px 0">${empty}</div>`}`;
  const held = await rpc('my_options').catch(() => []);
  return `<h1 class="display t-48 mb24">Bookings</h1>${optionedSection(held)}${g.needs.length ? sec('Needs you', g.needs, '') : ''}${sec('Coming up', g.upcoming, 'Nothing booked yet. Let work find you: brands book you straight from your profile.')}${g.past.length ? sec('Past', g.past, '') : ''}`;
}
V.bookings = bookingsView;

const SEGS = [['upcoming', 'Upcoming'], ['briefs', 'Briefs'], ['past', 'Past']];
async function brandBookings() {
  const q = S.route?.query;
  const view = SEGS.some(([k]) => k === q?.get('view')) ? q.get('view') : 'upcoming';
  const head = `<div class="row between top-al wrap mb16"><h1 class="display t-48">Bookings</h1><button class="btn primary" data-a="book-new">${ICON.plus}New booking</button></div>
    <div class="seg bkseg mb24" role="group" aria-label="Show">${SEGS.map(([k, l]) => `<button type="button" data-go="/bookings${k === 'upcoming' ? '' : '?view=' + k}" aria-pressed="${k === view}">${l}</button>`).join('')}</div>`;
  if (view === 'briefs') return head + await briefsList();
  const [list, groups] = await Promise.all([rpc('my_bookings'), rpc('my_shoots').catch(() => [])]);
  const solo = groupBookings(list.filter((b) => !b.shoot_id));
  const sec = (t, html) => (html ? `<h2 class="sec mt32">${t}</h2><div class="list">${html}</div>` : '');
  if (view === 'past') {
    const gp = groups.filter(groupIsPast);
    const body = sec('Group bookings', gp.filter((s) => !isSolo(s)).map(groupRow).join(''))
      + sec('Solo bookings', gp.filter(isSolo).map(groupRow).join('') + solo.past.map(bookingItem).join(''));
    return head + (body || '<div class="empty">Finished and cancelled bookings show here.</div>');
  }
  const live = groups.filter((s) => !groupIsPast(s));
  const drafts = rosterList();
  const faces = (s) => `<span class="pc-stack sh-faces" aria-hidden="true">${s.crew.slice(0, 3).map((c) => thumb({ name: c.name, photo: c.photo })).join('')}</span>`;
  const draftRows = drafts.map((s) => `<button class="item" data-a="roster" data-shoot="${s.id}">${s.crew.length ? faces(s) : ''}<div class="grow"><div class="ttl">${esc(s.title || 'Untitled group booking')}</div>
      <div class="meta"><span>Group · ${people(s.crew.length)}</span><span>${s.date ? dRange(s.date, s.days) : 'No date yet'}</span>${s.brief_id ? '<span>From a brief</span>' : ''}</div></div><span class="st off">Not sent yet</span></button>`).join('');
  const needs = live.filter(groupNeedsYou).map(groupRow).join('') + solo.needs.map(bookingItem).join('');
  const body = sec('Needs you', needs)
    + sec('Group bookings', live.filter((s) => !groupNeedsYou(s) && !isSolo(s)).map(groupRow).join('') + draftRows)
    + sec('Solo bookings', live.filter((s) => !groupNeedsYou(s) && isSolo(s)).map(groupRow).join('') + solo.upcoming.map(bookingItem).join(''));
  return head + (body || emptyState({ cls: 'left', icon: RICON.people, title: 'Nothing booked yet',
    body: 'Book one person straight from the board, or a group for the same shoot. Or post a brief and Embr ranks who fits.',
    actions: [{ label: 'Find talent', tab: 'board', primary: true }, { label: 'Start a group booking', a: 'roster-new' }, { label: 'Post a brief', a: 'postjob' }] }));
}
V.bookings.after = () => {
  const q = S.route?.query;
  if (S.me.role === 'brand' && q?.get('group') && q.get('paid') === 'deposit') afterGroupPay(q.get('group')).catch((e) => toast(e.message));
};

// "New booking": the three ways to book, named for what the brand gets (Fresha "Book a group appointment")
A['book-new'] = () => openLayer({
  kind: 'dialog', cls: 'fsheet shootsheet', head: '<h2 class="t-24">New booking</h2>',
  body: `<button type="button" class="shoot-row" data-tab="board"><span class="grow"><span class="ttl">Solo booking</span><span class="s g">Book one person. Find them on the board and send an offer.</span></span><span aria-hidden="true">›</span></button>
    <button type="button" class="shoot-row" data-a="book-group"><span class="grow"><span class="ttl">Group booking</span><span class="s g">Book several people for the same shoot. One deposit payment, and each person is signed off and paid on their own.</span></span><span aria-hidden="true">›</span></button>
    <button type="button" class="shoot-row" data-a="book-brief"><span class="grow"><span class="ttl">Post a brief</span><span class="s g">Tell Embr who you need. Embr ranks who fits each role and you choose who to book.</span></span><span aria-hidden="true">›</span></button>`,
});
A['book-group'] = () => { closeLayer(); newRoster(); };
A['book-brief'] = () => { closeLayer(); A.postjob(); };
// Talent: holds a brand has put on them (snag list 2). Only "Optioned", the brand, the role and the dates:
// never their option number, other names, the brief or the rate. Nothing to apply for; they can only say
// the dates no longer work.
function optionedSection(list) {
  if (!list.length) return '';
  return `<h2 class="sec mt32">Optioned</h2><p class="s g mb12">A brand is holding you for these dates. They'll send you an offer or release you. Nothing to do yet.</p>
  <div class="list">${list.map((o) => `<div class="item"><div class="grow"><div class="ttl">${esc(o.brand)}</div><div class="meta"><span>${esc(o.role)}</span><span>${dRange(o.shoot_date, o.days)}</span><span>${esc(o.city)}</span></div></div>
    <span class="st off">Optioned</span><button class="btn sm quiet" data-a="option-unavailable" data-id="${o.id}">Can't do it</button></div>`).join('')}</div>`;
}
A['option-unavailable'] = async (el) => {
  const ok = await confirmDialog({ title: 'Can\'t do these dates?', body: 'The brand is told you\'re no longer available and the hold comes off.', yes: 'I can\'t do it' });
  if (!ok) return;
  await rpc('option_unavailable', { p_option: el.dataset.id });
  toast('Done. The brand has been told.');
  rerender();
};
// Talent's Messages tab (brands have none since snag list 3: every chat is on its booking or group booking)
export async function inboxView() {
  const list = (await rpc('my_bookings')).filter((b) => b.last_message_at).sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
  const r = S.me.role;
  return `<h1 class="display t-48 mb24">Messages</h1>${tip('messages', 'Chats live on bookings', 'Each conversation sits on its booking, so the terms and the chat stay together. Brands start one when they send you an offer.')}
  ${list.length ? `<div class="list">${list.map((b) => { const o = r === 'talent' ? b.brand : b.talent; return `<button class="item" data-a="booking" data-id="${b.id}" data-tabto="messages">${thumb(o, r === 'talent')}<div class="grow"><div class="row between"><span class="ttl">${esc(o.name)}</span><span class="xs g">${dMed(b.last_message_at)}</span></div><div class="s ${b.unread ? '' : 'g'}" style="${b.unread ? 'font-weight:600' : ''}">${esc(b.title)}${b.unread ? ' · New message' : ''}</div></div></button>`; }).join('')}</div>` : '<div class="empty">No messages yet.</div>'}`;
}
A['roster-new'] = () => newRoster();

// ---------------------------------------------------------------- shortlist
V.shortlist = async () => {
  const [saved, bookings] = await Promise.all([rpc('my_shortlist'), rpc('my_bookings')]);
  const done = {};
  bookings.filter((b) => b.status === 'completed').forEach((b) => { (done[b.talent.id] = done[b.talent.id] || { t: b.talent, n: 0, last: b }).n++; });
  const roster = Object.values(done).sort((a, b) => b.n - a.n);
  return `<h1 class="display t-48 mb24">Shortlist</h1>
  ${roster.length ? `<h2 class="sec">Booked before</h2><div class="list mb48">${roster.map(({ t, n }) => `<div class="item">${thumb(t)}<div class="grow"><div class="ttl">${esc(t.name)}</div><div class="meta"><span>${plural(n, 'booking')}</span></div></div><button class="btn sm" data-a="offer" data-id="${t.id}">Book again</button></div>`).join('')}</div>` : ''}
  <h2 class="sec">Saved</h2>${saved.length ? `<div class="comps photo">${saved.map((t) => comp(t, { photo: true })).join('')}</div>` : '<div class="empty">Tap the heart on anyone\'s photo to save them here.</div>'}`;
};

// ---------------------------------------------------------------- account
V.account = async () => {
  const b = S.me.brand;
  const st = S.me.settings;
  // logo (snag list 3): a round-cornered square above the details, like the profile photo row on Fresha and
  // Airbnb account screens; talent see it on offers and bookings instead of the brand's initials
  const logo = photoUrl(b.logo);
  return `<h1 class="display t-48 mb24">Account</h1><div class="cols"><form id="f-brand">
    <div class="logo-row mb24"><div class="logo-sq lg" style="${logo ? `background-image:url('${esc(logo)}')` : ''}" aria-hidden="true">${logo ? '' : esc((b.name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase())}</div>
      <div class="grow"><b>Logo</b><p class="s g">We crop it to a square from the middle.</p>
        <div class="row mt8" style="gap:8px"><label class="btn sm" tabindex="0" role="button">${logo ? 'Change logo' : 'Add logo'}<input type="file" accept="image/*" hidden data-change="brand-logo" aria-label="${logo ? 'Change logo' : 'Add logo'}"></label>
        ${logo ? '<button type="button" class="btn sm quiet" data-a="brand-logo-remove">Remove</button>' : ''}</div></div></div>
    <div class="fgrid">
    <label class="field span">Brand or company name<input class="in" name="name" required value="${esc(b.name)}"></label>
    <label class="field">Your name<input class="in" name="contact_name" value="${esc(b.contact_name)}"></label>
    <label class="field">City<select class="in" name="city">${opts(CITIES, b.city)}</select></label>
    <label class="field">Website<input class="in" name="website" value="${esc(b.website)}" placeholder="https://"></label>
    <label class="field">Instagram<input class="in" name="instagram" value="${esc(b.instagram)}" placeholder="@brand"></label></div>
    <button class="btn ink mt24" type="submit">Save</button></form>
    <aside class="stack"><div class="panel"><h3>What you pay</h3><p class="s g mt8">You only pay when you book. Then you pay the talent's fee plus an Embr fee of ${pct(st.fee_first)}, the same on every booking.${S.me.brand?.founding ? ` As a founding brand, there's no Embr fee on your first booking${S.me.brand.first_booking_free ? '' : ', which you\'ve already had'}.` : ''}</p></div>
    <div class="panel"><h3>Payments</h3><p class="s g mt8">You pay a 50% deposit by card when the talent accepts. Stripe saves the card so the balance can be charged at sign-off. ${b.has_card ? 'You have a card saved with Stripe.' : ''}</p></div>
    <div class="panel"><h3>Signed in as</h3><p class="s g mt8">${esc(S.me.email)}</p></div>
    ${tipsRow()}</aside></div>`;
};
F['f-brand'] = async (form) => { S.me = await rpc('save_brand', { p: formData(form) }); toast('Saved'); rerender(); };
C['brand-logo'] = async (input) => {
  const f = input.files?.[0];
  if (!f) return;
  toast('Uploading…');
  const path = await uploadImage(S.me.id, f, 'logo', { square: true });
  S.me = await rpc('save_brand', { p: { logo: path } });
  toast('Logo saved');
  rerender();
};
A['brand-logo-remove'] = async () => { S.me = await rpc('save_brand', { p: { logo: '' } }); toast('Logo removed'); rerender(); };
