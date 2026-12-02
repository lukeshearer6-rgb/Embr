// Pieces used on several screens: talent cards, booking rows, status labels, calendar.
import { S, A } from '../state.js';
import { photoUrl } from '../api.js';
import { toast, esc, gbp, pounds, pct, dMed, dLong, addDays, iso, initials, plural, untilTxt, rolesOf, rolesTxt, dRange } from '../ui.js';
import { ICON } from '../icons.js';
import { statsHTML } from './model.js';

export const role = () => S.me?.role;

export function comp(t, { save = true, photo = false } = {}) {
  const ph = photoUrl(t.photo);
  const rs = rolesOf(t);
  const stat2 = rs.includes('Model') && t.height ? ['Height', t.height] : ['Does', rs.length > 1 ? `${rs[0]} +${rs.length - 1}` : rs[0] || '–'];
  return `<div class="comp-wrap" style="position:relative"><button class="comp" data-a="talent" data-id="${t.id}" aria-label="${esc(t.name)}, ${esc(rolesTxt(t))}, ${esc(t.city)}">
    <div class="shot" style="${ph ? `background-image:url('${ph}')` : ''}">${ph || photo ? '' : `<span class="cat">${esc(rs[0] || '')}</span><span class="tname">${esc(t.name).replace(' ', '<br>')}</span>`}${photo ? `<span class="ov"><span class="ov-nm">${esc(t.name)}${t.verified ? ICON.tick : ''}</span><span class="ov-r">${esc(rolesTxt(t))}</span><span class="ov-m">${[esc(t.city), rs.includes('Model') && t.height ? esc(t.height) : '', t.day_rate ? pounds(t.day_rate) + ' a day' : ''].filter(Boolean).join(' · ')}</span></span>` : ''}</div>
    ${photo ? '' : `<div class="nm">${esc(t.name)}${t.verified ? ICON.tick : ''}</div>`}
    ${photo ? '' : `<div class="xs g" style="margin-top:2px">${esc(rolesTxt(t))}</div>`}
    ${t.rebooked_by ? `<div class="xs" style="font-weight:600;color:var(--ok);margin-top:2px">Rebooked by ${plural(t.rebooked_by, 'brand')}</div>` : ''}
    ${photo ? '' : `<dl class="meas"><div><dt>Based</dt><dd>${esc(t.city)}</dd></div><div><dt>${stat2[0]}</dt><dd>${esc(stat2[1])}</dd></div><div><dt>Day rate</dt><dd>${t.day_rate ? pounds(t.day_rate) : '–'}</dd></div></dl>`}</button>
    ${save && role() === 'brand' ? `<button class="save" data-a="save" data-id="${t.id}" aria-pressed="${!!t.saved}" aria-label="${t.saved ? 'Remove from shortlist' : 'Save to shortlist'}" style="position:absolute;top:10px;right:10px">${ICON.heart}</button>` : ''}</div>`;
}

// video, showreel and channel links; edit=true adds a remove button (talent's own profile)
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
export function linkCards(links, edit = false) {
  return `<div class="links">${links.map((l) => `<div class="row" style="gap:8px"><a class="linkcard grow" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><span class="play" aria-hidden="true">▶</span><span class="grow"><span class="lt" style="display:block">${esc(l.title || host(l.url) || 'Video')}</span><span class="lu" style="display:block">${esc(host(l.url))}</span></span></a>${edit ? `<button type="button" class="btn sm quiet" data-a="rmlink" data-id="${l.id}" aria-label="Remove ${esc(l.title || 'link')}">Remove</button>` : ''}</div>`).join('')}</div>`;
}
// a profile's work grouped by role: photos then links under each role heading
export function workByRole(t, rules = {}) {
  const photos = t.photos || [];
  const links = t.links || [];
  return rolesOf(t).map((r) => {
    const ph = photos.filter((p) => (p.role || rolesOf(t)[0]) === r);
    const ln = links.filter((l) => l.role === r);
    const st = r === 'Model' ? statsHTML(t.stats) : '';
    if (!ph.length && !ln.length && !st) return '';
    return `<section class="role-sec"><h3>${esc(r)}</h3>${st ? `<div class="mt12">${st}</div>` : ''}
      ${ph.length ? `<div class="gal mt12">${ph.map((p) => `<div class="gi" style="background-image:url('${photoUrl(p.path)}')" role="img" aria-label="${esc(t.name)}, ${esc(r)}"></div>`).join('')}</div>` : ''}
      ${ln.length ? `<h4 class="s mt16 mb8">${esc(rules[r]?.link_label || 'Videos')}</h4>${linkCards(ln)}` : ''}</section>`;
  }).join('');
}

export function thumb(p, isBrand) {
  if (isBrand) { const lg = photoUrl(p?.logo); return `<div class="logo-sq" style="${lg ? `background-image:url('${lg}')` : ''}" aria-hidden="true">${lg ? '' : esc(initials(p?.name))}</div>`; }
  const ph = photoUrl(p?.photo);
  return `<div class="thumb" style="${ph ? `background-image:url('${ph}')` : ''}" aria-hidden="true">${ph ? '' : esc(initials(p?.name))}</div>`;
}

// [label, tone] for a booking from the viewer's side
export function status(b, r = role()) {
  switch (b.status) {
    case 'offer': return r === 'talent' ? ['New offer', 'act'] : ['Offer sent', 'wait'];
    case 'accepted': return r === 'talent' ? ['Accepted, awaiting deposit', 'wait'] : ['Accepted, pay deposit', 'act'];
    case 'confirmed': return ['Confirmed', 'ok'];
    case 'wrapped':
      if (b.balance_checkout_url) return r === 'brand' ? ['Confirm balance payment', 'act'] : ['Wrapped, awaiting payment', 'wait'];
      return r === 'brand' ? ['Wrapped, sign off', 'act'] : ['Wrapped, awaiting sign-off', 'wait'];
    case 'completed': return ['Paid', 'off'];
    case 'disputed': return ['Problem reported', 'bad'];
    case 'declined': return ['Declined', 'off'];
    case 'withdrawn': return ['Withdrawn', 'off'];
    case 'cancelled': return ['Cancelled', 'off'];
    default: return [b.status, 'off'];
  }
}
export const stHTML = (b) => { const [l, c] = status(b); return `<span class="st ${c}">${esc(l)}</span>`; };

export function bookingItem(b) {
  const r = role();
  const other = r === 'talent' ? b.brand : b.talent;
  const amt = r === 'talent' ? b.talent_fee_p : b.total_p;
  return `<button class="item" data-a="booking" data-id="${b.id}">${thumb(other, r === 'talent')}
    <div class="grow"><div class="ttl">${esc(b.title)}</div><div class="meta"><span>${esc(r === 'ops' ? b.brand.name + ' → ' + b.talent.name : other.name)}</span><span>${dRange(b.shoot_date, b.days)}</span>${b.unread ? '<span style="color:var(--embr-text);font-weight:600">New message</span>' : ''}${r === 'ops' ? `<span>${esc(b.ref)}</span>` : ''}</div></div>
    <div class="amt"><div class="money">${gbp(amt)}</div><div class="mt4">${stHTML(b)}</div></div></button>`;
}

export function groupBookings(list) {
  const r = role();
  const needs = (b) => (r === 'talent' ? b.status === 'offer' || (b.status === 'confirmed' && b.shoot_date <= iso(new Date()))
    : b.status === 'accepted' || b.status === 'wrapped');
  return {
    needs: list.filter(needs),
    upcoming: list.filter((b) => !needs(b) && ['offer', 'accepted', 'confirmed', 'wrapped', 'disputed'].includes(b.status)).sort((a, c) => a.shoot_date.localeCompare(c.shoot_date)),
    past: list.filter((b) => ['completed', 'declined', 'withdrawn', 'cancelled'].includes(b.status)),
  };
}

export function calendar(t, edit, n = 42) {
  const off = new Set(t.off_days || []);
  const bkd = new Set(t.booked_days || []);
  const dow = (new Date().getDay() + 6) % 7;
  let h = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<div class="d hd">${d}</div>`).join('');
  for (let i = 0; i < dow; i++) h += '<div></div>';
  for (let i = 0; i < n; i++) {
    const d = addDays(i);
    const c = bkd.has(d) ? 'bkd' : off.has(d) ? 'off' : 'free';
    h += `<div class="d ${c}" ${edit && c !== 'bkd' ? `role="button" tabindex="0" data-a="day" data-d="${d}"` : ''} title="${dLong(d)}${c === 'bkd' ? ', booked' : c === 'off' ? ', unavailable' : ', available'}">${Number(d.slice(8))}</div>`;
  }
  return `<div class="cal ${edit ? 'edit' : ''}">${h}</div><div class="legend"><span><i style="background:var(--backdrop2)"></i>Available</span><span><i style="background:var(--ink)"></i>Booked</span><span><i style="box-shadow:inset 0 0 0 1px var(--line2)"></i>Unavailable</span></div>`;
}

export function gallery(t) {
  const ph = (t.photos || []).map((p) => photoUrl(p.path));
  if (!ph.length) return `<div style="background:var(--backdrop);padding:48px 24px 24px"><div class="pname">${esc(t.name).replace(' ', '<br>')}</div><p class="s g mt16">No photos yet.</p></div>`;
  return `<div class="gallery">${ph.slice(0, 6).map((u) => `<div style="background-image:url('${u}')"></div>`).join('')}</div>`;
}

export function feeLine(rate) {
  const st = S.me?.settings;
  return `${pct(rate)} Embr fee`;
}

export function signoffNote(b) {
  return b.auto_signoff_at ? `You have until ${untilTxt(b.auto_signoff_at)} to sign off. After that it signs off automatically.` : '';
}

// copy buttons, used by the app and the admin site
A.copy = async (el) => {
  try { await navigator.clipboard.writeText(el.dataset.text); toast('Copied'); } catch { toast(el.dataset.text, 6000); }
};
