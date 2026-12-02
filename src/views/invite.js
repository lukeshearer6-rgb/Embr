// Brand invite links (Luke, 2026-12-02). Evidence for each choice is in docs/dev/brand-invite-links.md.
//
//   make     from a brief role ("Invite someone by link") or a booking's screen ("Invite someone not on Embr"):
//            the brand sets the offer and ticks the agreement, the same as any offer
//   share    the link in a box with Copy and Share, plus a ready-written message, and when it closes
//            ([untitled] "Invite link" sheet with Copy and Share pills, Linktree link box with Copy,
//             Instacart "Invite friends" Share / Copy link, toast "Link copied")
//   track    each link on the brief role or the booking: waiting to join, joined (with the offer), withdrawn
//   landing  /i/CODE: who invited you and the offer, then what happens next, one black button
//            (Luma "X invited you" with Accept, Instacart "Sam invited you to join", Finch "From" card with the
//             expiry under the buttons, Aave numbered "Share / Sign up / Verify identity" steps)
//
// Rules kept: Embr sends nothing to the person. The brand copies or shares the link itself. A link carries one
// brand's offer to one person; talent can't browse or apply, and the brief text is never shown on the link.
import { S, A, F, C, VIEWS, go, refreshMe } from '../state.js';
import { rpc, photoUrl } from '../api.js';
import { $, esc, gbp, pounds, pct, dMed, dLong, dRange, dRangeLong, addDays, toast, openLayer, replaceLayer, closeLayer, confirmDialog,
  formData, first, plural, CATS, cancelWindow, initials } from '../ui.js';
import { usageLines } from './contract.js';
import { LOGO } from '../icons.js';
import { setVia, via } from './auth.js';

const linkUrl = (code) => `${location.origin}/i/${code}`;
// the brief or booking underneath redraws itself when a link is made (once the share sheet closes) or withdrawn
const changed = () => document.dispatchEvent(new CustomEvent('invites-changed'));

// ---------------------------------------------------------------- brand: the rows under a role or a booking
const STATUS = { open: ['wait', 'Waiting for them to join'], joined: ['ok', 'Joined'], withdrawn: ['off', 'Withdrawn'], closed: ['off', 'Closed'] };
export function inviteRows(list, { title = '', shootDate = '' } = {}) {
  if (!list?.length) return '';
  return `<div class="invlist">${list.map((i) => {
    const [c, l] = STATUS[i.status] || STATUS.closed;
    const who = i.talent?.name || i.label || 'Invite link';
    return `<div class="invrow"><div class="grow"><div class="ttl">${esc(who)}</div>
      <div class="xs g mt4">${esc(i.role || '')} · ${pounds(i.day_rate)} a day · made ${dMed(i.created_at)}</div>
      <div class="mt4"><span class="st ${c}">${l}${i.status === 'joined' && i.label && i.talent ? ' · ' + esc(i.label) : ''}</span></div></div>
      <div class="inv-act">${i.status === 'open' ? `<button type="button" class="btn sm" data-a="invite-share" data-code="${esc(i.code)}" data-title="${esc(title)}" data-date="${esc(i.shoot_date || shootDate)}">Share</button>
        <button type="button" class="btn sm quiet" data-a="invite-withdraw" data-code="${esc(i.code)}">Withdraw</button>`
      : i.status === 'joined' && i.booking_id ? `<button type="button" class="btn sm quiet" data-a="booking" data-id="${esc(i.booking_id)}">See offer</button>` : ''}</div></div>`;
  }).join('')}</div>`;
}

// ---------------------------------------------------------------- brand: make a link
// from a brief role: { brief, role } (role fixed, its days and usage fee); from a booking: { shoot } (the brand picks)
export function openInvite({ brief = null, role = null, shoot = null }) {
  if (!S.me.brand?.name) { toast('Add your brand name in Account first'); return go('/account'); }
  const title = brief?.title || shoot?.title || '';
  const days = shoot ? shoot.days : role?.days || 1;
  const rate = role ? role.rate_max : 200;
  const dayOpts = shoot ? Array.from({ length: shoot.days }, (_, i) => `<option value="${i}">${dMed(addDays(i, shoot.shoot_date))}</option>`).join('') : '';
  const layer = {
    kind: 'sheet', label: 'Invite someone by link', invite: true,
    head: '<div class="grow s g">For someone who isn\'t on Embr yet</div>',
    body: `<h2 class="display t-48">Invite someone</h2>
    <p class="g mt8 measure">Seen someone, on Instagram say, who isn't on Embr? Make a link with your offer and send it to them yourself. They join as a professional and your offer is waiting for them.</p>
    <form id="f-invite" class="mt24" style="max-width:720px" data-brief="${esc(brief?.id || '')}" data-role="${esc(role?.id || '')}" data-shoot="${esc(shoot?.id || '')}" data-title="${esc(title)}">
    <div class="fgrid">
      <label class="field span">Who it's for <span class="hint">Optional. Only you see this, to tell your links apart.</span><input class="in" name="label" maxlength="80" autocomplete="off" placeholder="@name on Instagram"></label>
      ${role ? `<div class="field span"><span>Role</span><p class="s mt4"><b>${esc(role.category)}</b> · ${esc(plural(role.days, 'day'))} from ${dMed(brief.shoot_date)} · ${role.usage_fee ? pounds(role.usage_fee) + ' usage' : 'no usage fee'}</p></div>`
      : `<label class="field span">Role<select class="in" name="role" required><option value="">Pick a role</option>${CATS.map((c) => `<option>${esc(c)}</option>`).join('')}</select></label>
         ${shoot.days > 1 ? `<label class="field">First day<select class="in" name="start_day" data-change="iq">${dayOpts}</select></label>
         <label class="field">Days<input class="in" type="number" inputmode="numeric" name="days" min="1" max="${shoot.days}" value="${shoot.days}" data-input="iq"></label>` : ''}`}
      <label class="field">Day rate, £<input class="in" type="number" inputmode="numeric" name="day_rate" min="5" step="5" required value="${rate}" data-input="iq"><span class="hint">For their time.${role ? ` Your range for this role: ${pounds(role.rate_min)}–${pounds(role.rate_max)}.` : ''}</span></label>
      ${shoot ? `<label class="field">Usage fee, £ <span class="hint">£0 if none</span><input class="in" type="number" inputmode="numeric" name="usage_fee" min="0" step="5" value="0" data-input="iq"></label>` : ''}
    </div>
    <div class="panel tint mt24" id="iq" data-days="${days}" data-usage="${role?.usage_fee || 0}"></div>
    <label class="check mt24"><input type="checkbox" name="agree" required> <span>I accept the <button class="link" type="button" data-a="agreement-preview">Embr booking agreement</button> for this offer, including the 50% deposit when they accept and cancelling at no cost until ${cancelWindow(S.me.settings)}.</span></label>
    </form>`,
    foot: '<span class="grow s g">They accept before you pay anything.</span><button class="btn primary" type="submit" form="f-invite">Make the link</button>',
    after: () => iq(),
  };
  openLayer(layer);
}
let iqSeq = 0;
async function iq() {
  const form = $('#f-invite'), box = $('#iq');
  if (!form || !box) return;
  const d = formData(form);
  const days = form.dataset.shoot ? Math.max(1, +d.days || +box.dataset.days || 1) : +box.dataset.days;
  const usage = form.dataset.shoot ? +d.usage_fee || 0 : +box.dataset.usage;
  const seq = ++iqSeq;
  const q = await rpc('invite_quote', { p_day_rate: +d.day_rate || 0, p_days: days, p_usage_fee: usage }).catch(() => null);
  if (!q || seq !== iqSeq || !$('#iq')) return;
  box.innerHTML = `<div class="ledger">
    <div class="r"><span>Day rate, ${plural(days, 'day')}<span class="when">For their time</span></span><span>${gbp(q.session_p)}</span></div>
    ${q.talent_fee_p > q.session_p ? `<div class="r"><span>Usage fee<span class="when">For using the photos</span></span><span>${gbp(q.talent_fee_p - q.session_p)}</span></div>` : ''}
    <div class="r"><span>Embr fee, ${pct(q.fee_rate)}<span class="when">${esc(q.fee_label)}</span></span><span>${gbp(q.embr_fee_p)}</span></div>
    <div class="r t"><span>Total</span><span>${gbp(q.total_p)}</span></div>
    <div class="r sub"><span>Deposit when they accept</span><span>${gbp(q.deposit_p)}</span></div></div>`;
}
C.iq = () => iq();

F['f-invite'] = async (form) => {
  const d = formData(form);
  const p = { label: d.label, day_rate: +d.day_rate, agree: !!d.agree };
  if (form.dataset.shoot) Object.assign(p, { shoot_id: form.dataset.shoot, role: d.role, start_day: +d.start_day || 0, days: d.days ? +d.days : null, usage_fee: +d.usage_fee || 0 });
  else Object.assign(p, { brief_id: form.dataset.brief, role_id: form.dataset.role });
  const r = await rpc('create_talent_invite', { p });
  replaceLayer({ ...shareLayer(r.code, form.dataset.title, r.closes_on), onClose: changed });
};

// ---------------------------------------------------------------- brand: share it
function shareLayer(code, title, closes) {
  const url = linkUrl(code);
  const brand = S.me.brand?.name || 'We';
  const msg = `Hi! ${brand} would love to book you for “${title}”${closes ? ' on ' + dMed(closes) : ''}. We book through Embr, so the terms are agreed in writing and you're paid through Stripe. Your offer is here: ${url}`;
  return {
    kind: 'sheet', label: 'Your invite link',
    head: '<div class="grow s g">Send it yourself, for example in an Instagram DM</div>',
    body: `<h2 class="display t-48">Your invite link</h2>
    <div class="linkbox mt24"><input class="in" readonly value="${esc(url)}" aria-label="Invite link"><button type="button" class="btn sm" data-a="invite-copy" data-text="${esc(url)}">Copy</button></div>
    <p class="xs g mt8">Works once, for one person. It closes ${closes ? 'after ' + dLong(closes) : 'on the shoot date'}, or when you withdraw it. Embr doesn't contact them: only you send it.</p>
    <label class="field mt24">Ready-written message<textarea class="in" readonly rows="5">${esc(msg)}</textarea></label>`,
    foot: `<button class="btn" data-a="invite-copy" data-text="${esc(msg)}">Copy message</button><span class="grow"></span>${navigator.share ? `<button class="btn primary" data-a="nativeshare" data-text="${esc(msg)}">Share…</button>` : `<button class="btn primary" data-a="invite-copy" data-text="${esc(url)}">Copy link</button>`}`,
  };
}
A['invite-share'] = (el) => openLayer(shareLayer(el.dataset.code, el.dataset.title, el.dataset.date));
A['invite-copy'] = async (el) => {
  try { await navigator.clipboard.writeText(el.dataset.text); toast(el.dataset.text.startsWith('http') ? 'Link copied' : 'Message copied'); } catch { toast(el.dataset.text, 6000); }
};
A.nativeshare = A.nativeshare || (async (el) => { try { await navigator.share({ text: el.dataset.text }); } catch { /* cancelled */ } });
A['invite-withdraw'] = async (el) => {
  const ok = await confirmDialog({ title: 'Withdraw this link?', body: 'Anyone who opens it will see it\'s no longer available. You can make a new one.', yes: 'Withdraw', danger: true });
  if (!ok) return;
  await rpc('withdraw_talent_invite', { p_code: el.dataset.code });
  toast('Link withdrawn');
  changed();
};

// ---------------------------------------------------------------- the person: /i/CODE
const frame = (inner) => `<header class="top"><div class="shell topbar"><a class="brandmark" href="/" data-go="/"><img src="${LOGO}" alt="Embr"></a>
  <div class="who">${S.session ? '<button class="link s" data-go="/">Open Embr</button>' : ''}</div></div></header>
  <main class="shell" id="main"><div class="invpage">${inner}</div></main>`;
const CLOSED = { used: 'This invite has already been used.', withdrawn: 'The brand has withdrawn this invite.', passed: 'The shoot date on this invite has passed.' };

VIEWS.public.invite = async (app, code) => {
  app.dataset.role = '';
  app.innerHTML = frame('<div class="empty">Loading…</div>');
  if (S.session && !S.me) await refreshMe().catch(() => null);
  const i = await rpc('public_invite', { p_code: code }).catch(() => null);
  // signed in but not set up yet: finish the account first (the invite is remembered)
  if (S.session && S.me && !S.me.role && i?.open) { setVia({ ...via(), invite: i.code, as: 'talent', from: i.brand.name, role: i.role }); return go('/', { replace: true }); }
  if (!i) { app.innerHTML = frame('<h1 class="display t-48">Invite not found</h1><p class="g mt16">Check the link, or ask the brand to send it again.</p>'); return; }
  const role = S.me?.role;
  const lines = usageLines(i.usage_terms);
  const lg = photoUrl(i.brand.logo);
  let act;
  if (i.mine && i.booking_id) act = `<button class="btn primary full" data-go="/booking/${esc(i.booking_id)}">Open your offer</button>`;
  else if (!i.open) act = `<div class="callout">${CLOSED[i.status] || 'This invite has closed.'} Ask ${esc(i.brand.name)} for a new link if you'd still like to talk.</div>`;
  else if (role === 'talent') act = `<button class="btn primary full" data-a="inv-claim" data-code="${esc(i.code)}">Add this offer to my account</button><p class="xs g mt8">Signed in as ${esc(S.me.email)}.</p>`;
  else if (role) act = '<p class="s g">This link is for the person the brand invited. Sign in with a professional account to use it.</p>';
  else act = `<button class="btn primary full" data-a="inv-join" data-code="${esc(i.code)}" data-from="${esc(i.brand.name)}" data-role="${esc(i.role || '')}">Join Embr to answer</button>
    <button class="btn quiet full mt8" data-a="inv-join" data-code="${esc(i.code)}" data-from="${esc(i.brand.name)}" data-role="${esc(i.role || '')}">I already have an account</button>`;
  app.innerHTML = frame(`<div class="inv-from"><div class="logo-sq inv-logo" style="${lg ? `background-image:url('${esc(lg)}')` : ''}" aria-hidden="true">${lg ? '' : esc(initials(i.brand.name))}</div>
      <p class="s g">${esc(i.brand.name)} has invited you to a booking on Embr</p></div>
    <h1 class="display t-48 mt16">${esc(i.title)}</h1>
    <dl class="kv mt24">${i.role ? `<dt>Booked as</dt><dd>${esc(i.role)}</dd>` : ''}<dt>When</dt><dd>${dRangeLong(i.shoot_date, i.days)}</dd>${i.city ? `<dt>Where</dt><dd>${esc(i.city)}</dd>` : ''}
      <dt>Day rate</dt><dd>${pounds(i.day_rate)}</dd>${i.day_hours ? `<dt>Hours</dt><dd>Up to ${i.day_hours} a day, including breaks</dd>` : ''}
      ${lines.length ? `<dt>Photo use</dt><dd><ul class="plain-list">${lines.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><span class="s g">Usage fee: ${i.usage_fee ? pounds(i.usage_fee) : 'none'}.</span></dd>` : ''}</dl>
    <div class="ledger mt24"><div class="r t"><span>Paid to you</span><span>${gbp(i.talent_fee_p)}</span></div></div>
    <p class="xs g mt4">In full. Embr takes no commission from professionals.</p>
    <h3 class="mt32 mb8">What happens next</h3>
    <ol class="invsteps"><li><b>Set up your professional account</b><span class="s g">Sign in with your email. No password.</span></li>
      <li><b>Verify your ID</b><span class="s g">Embr is for professionals aged 18 and over. Stripe runs the check.</span></li>
      <li><b>Set up payouts</b><span class="s g">So you're paid through Stripe once the job is signed off.</span></li>
      <li><b>Read the agreement, then accept or decline</b><span class="s g">Nothing is binding until you sign.</span></li></ol>
    <div class="mt32 inv-cta">${act}</div>
    ${i.open ? `<p class="xs g mt16">This invite closes after ${dLong(i.shoot_date)} and works for one person.</p>` : ''}`);
};

A['inv-join'] = (el) => {
  setVia({ invite: el.dataset.code, as: 'talent', from: el.dataset.from, role: el.dataset.role || undefined, back: '/i/' + el.dataset.code });
  go('/signin');
};
A['inv-claim'] = async (el) => {
  const id = await rpc('claim_invite', { p_code: el.dataset.code });
  toast('Your offer is ready to review');
  go('/booking/' + id);
};
void closeLayer; void dRange;
