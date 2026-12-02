// The booking sheet (call sheet, money, actions, messages) shared by brand,
// talent and Embr staff, plus the payment actions.
import { A, F, S, go, rerender, refreshMe } from '../state.js';
import { rpc, action, photoUrl } from '../api.js';
import { $, esc, gbp, pounds, pct, dMed, dLong, dShort, dWeekday, tShort, ago, today, toast, openLayer, closeLayer, refreshTop, topLayer, confirmDialog, formData, first, busy, untilTxt, leftTxt, dRange, addDays, andList, cancelWindow } from '../ui.js';
import { ICON, RICON } from '../icons.js';
import { thumb, status, stHTML } from './common.js';
import { talentShootSec, talentChangeSec } from './shoot.js';
import { dirBtn } from './shootday.js';
import { reviewSheet, agreementDialog, signedRecord, usageLines, usageCards } from './contract.js';
import { infoBtn } from '../tips.js';
import { rateSheet, rateRow } from './rate.js';

const LOCK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

function money(b, r) {
  const rows = [
    ['Day rate', `${b.days} day${b.days > 1 ? 's' : ''} at ${pounds(b.day_rate)}, for ${r === 'talent' ? 'your' : 'their'} time`, b.session_p],
    ...(b.talent_fee_p > b.session_p ? [['Usage fee', 'For using the photos and video', b.talent_fee_p - b.session_p]] : []),
  ];
  if (r === 'talent') {
    return `<div class="ledger">${rows.map(([l, w, v]) => `<div class="r"><span>${l}<span class="when">${w}</span></span><span>${gbp(v)}</span></div>`).join('')}
      <div class="r t"><span>You get</span><span>${gbp(b.talent_fee_p)}</span></div>
      <div class="r sub"><span>Embr commission</span><span>£0</span></div>
      ${b.paid_to_talent_p ? `<div class="r sub"><span>Paid to you</span><span style="color:var(--ok)">${gbp(b.paid_to_talent_p)}</span></div>` : ''}</div>
      <p class="xs g mt8">${b.status === 'completed' ? 'Paid to your bank through Stripe. Stripe pays out to your account on its usual schedule.' : 'The brand pays a 50% deposit when you accept. You\'re paid in full at sign-off.'}</p>`;
  }
  return `<div class="ledger">${rows.map(([l, w, v]) => `<div class="r"><span>${l}<span class="when">${w}</span></span><span>${gbp(v)}</span></div>`).join('')}
    <div class="r"><span>Embr fee, ${pct(b.fee_rate)}<span class="when">${esc(b.fee_label)}</span></span><span>${gbp(b.embr_fee_p)}</span></div>
    <div class="r t"><span>Total</span><span>${gbp(b.total_p)}</span></div>
    <div class="r sub"><span>Deposit, 50%${b.deposit_paid_at ? ' <span style="color:var(--ok)">paid</span>' : ''}</span><span>${gbp(b.deposit_p)}</span></div>
    <div class="r sub"><span>Balance at sign-off${b.balance_paid_at ? ' <span style="color:var(--ok)">paid</span>' : ''}</span><span>${gbp(b.balance_p)}</span></div>
    ${b.refunded_p ? `<div class="r sub"><span>Refunded</span><span>${gbp(b.refunded_p)}</span></div>` : ''}
    ${r === 'ops' && b.paid_to_talent_p ? `<div class="r sub"><span>Paid to talent</span><span>${gbp(b.paid_to_talent_p)}</span></div>` : ''}</div>`;
}

function steps(b) {
  const live = !['declined', 'withdrawn', 'cancelled'].includes(b.status);
  const s = [
    ['Offer sent', true, b.created_at],
    ['Accepted', !!b.talent_agreed_at, b.talent_agreed_at],
    ['Deposit paid', !!b.deposit_paid_at, b.deposit_paid_at],
    [b.days > 1 ? 'Shoot days' : 'Shoot day', b.status === 'wrapped' || b.status === 'completed', null, dRange(b.shoot_date, b.days)],
    ['Signed off and paid', b.status === 'completed', b.completed_at],
  ];
  const now = s.findIndex((x) => !x[1]);
  return `<div class="sched">${s.map(([l, done, at, sub], i) => `<span class="dot ${done ? 'done' : i === now && live ? 'now' : ''}"></span><span class="lbl">${l}</span><span class="xs g">${at ? dMed(at) : sub || ''}</span><span class="sub">${i === 4 && b.status === 'wrapped' && b.auto_signoff_at ? 'Signs off automatically at ' + untilTxt(b.auto_signoff_at) : ''}</span>`).join('')}</div>`;
}

function footFor(b, r, me) {
  const t = b.talent, br = b.brand;
  if (b.busy) return '<span class="s g">A payment step is running. Refresh in a moment.</span>';
  if (r === 'brand') {
    if (b.status === 'offer') return `<button class="btn danger" data-a="withdraw" data-id="${b.id}">Withdraw offer</button><span class="grow"></span><span class="s g reply-left">${leftTxt(b.reply_by) ? `${esc(first(t.name))} has ${leftTxt(b.reply_by)} to reply` : `Waiting for ${esc(first(t.name))}`}</span>`;
    // a group booking's deposits are paid together in one payment (snag list 3)
    if (b.status === 'accepted') return `<button class="btn quiet" data-a="withdraw" data-id="${b.id}">Withdraw</button><span class="grow"></span>${b.shoot_id ? `<button class="btn primary" data-a="shoot-pay" data-id="${b.shoot_id}">Pay the group's deposits</button>` : `<button class="btn primary" data-a="pay" data-id="${b.id}">Pay ${gbp(b.deposit_p)} deposit</button>`}`;
    if (b.status === 'confirmed') return `<button class="btn quiet" data-a="cancel" data-id="${b.id}">Cancel booking</button><button class="btn quiet" data-a="problem" data-id="${b.id}">Report a problem</button><span class="grow"></span><span class="s g">${b.shoot_date > today() ? 'Shoot ' + dMed(b.shoot_date) : 'Waiting for ' + esc(first(t.name)) + ' to mark it wrapped'}</span>`;
    // sign-off (Fiverr's exact deadline, Airtasker's "Payment secured" line): the pay button and Report a problem side by side
    if (b.status === 'wrapped') return `<div class="sobar"><p class="so-held xs g">${LOCK}Your ${gbp(b.deposit_p)} deposit is held by Stripe until you sign off.</p><button class="btn" data-a="problem" data-id="${b.id}">Report a problem</button>${b.balance_checkout_url ? `<a class="btn primary" href="${esc(b.balance_checkout_url)}">Confirm ${gbp(b.balance_p)} payment</a>` : `<button class="btn primary" data-a="signoff" data-id="${b.id}">Sign off and pay ${gbp(b.balance_p)}</button>`}</div>`;
    if (b.status === 'completed') return `<span class="grow"></span><button class="btn" data-a="offer" data-id="${t.id}">Book again</button>`;
    return '';
  }
  if (r === 'talent') {
    // the pay sits beside the decision (inDrive, Airtasker, Orb Social offer screens)
    if (b.status === 'offer') return `<div class="payline"><span class="l">You get</span><b class="money">${gbp(b.talent_fee_p)}</b><span class="xs g">0% commission · paid at sign-off</span></div><button class="btn danger" data-a="decline" data-id="${b.id}">Decline</button><span class="grow"></span><button class="btn primary" data-a="accept" data-id="${b.id}">Review and sign</button>`;
    if (b.status === 'accepted') return `<button class="btn quiet" data-a="pullout" data-id="${b.id}">I can't do it</button><span class="grow"></span><span class="s g">Waiting for ${esc(br.name)} to pay the deposit. You'll be told when it's confirmed.</span>`;
    if (b.status === 'confirmed') return `<button class="btn quiet" data-a="cancel" data-id="${b.id}">Cancel booking</button><button class="btn quiet" data-a="problem" data-id="${b.id}">Report a problem</button><span class="grow"></span>${b.shoot_date <= today() ? `<button class="btn primary" data-a="wrap" data-id="${b.id}">Mark wrapped</button>` : `<span class="s g">Mark it wrapped after the shoot on ${dMed(b.shoot_date)}</span>`}`;
    if (b.status === 'wrapped') return `<span class="s g">Waiting for ${esc(br.name)} to sign off. ${b.auto_signoff_at ? 'If they don\'t, it signs off automatically at ' + untilTxt(b.auto_signoff_at) + '.' : ''}</span>`;
    return '';
  }
  // Embr staff
  const out = [];
  if (b.status === 'confirmed') out.push(`<button class="btn quiet" data-a="cancel" data-id="${b.id}">Cancel with full refund</button>`);
  if (['offer', 'accepted'].includes(b.status)) out.push(`<button class="btn quiet" data-a="withdraw" data-id="${b.id}">Withdraw offer</button>`);
  if (b.status === 'disputed') out.push(`<button class="btn" data-a="resolve" data-id="${b.id}">Split the deposit</button>`);
  if (['wrapped', 'disputed'].includes(b.status)) out.push(`<span class="grow"></span><button class="btn primary" data-a="signoff" data-id="${b.id}">Sign off and pay talent in full</button>`);
  return out.join('');
}

// The talent's phone number: brands see it once the deposit confirms the booking, until 14 days after the shoot
// (rule kept in the database, _phone_open). Call button as on confirmed bookings in Trip.com, Uber Eats and Expedia.
function phoneLine(b) {
  if (b.talent_phone) return `<div class="phone-line mt8"><a class="btn sm" href="tel:${esc(b.talent_phone)}" data-tel>${RICON.phone}Call ${esc(first(b.talent.name))}</a><span class="s">${esc(b.talent_phone)}</span></div>`;
  if (['offer', 'accepted'].includes(b.status)) return `<p class="xs g mt4">Their phone number shows here once the deposit confirms the booking.</p>`;
  if (b.phone_open) return `<p class="xs g mt4">${esc(first(b.talent.name))} hasn't added a phone number. Message them here.</p>`;
  return '';
}

function sheet(b, sh = null, rv = null) {
  const r = S.me.role;
  const t = b.talent, br = b.brand;
  const other = r === 'talent' ? br : t;
  const [stl, stc] = status(b);
  const ph = photoUrl(t.photo);
  const notes = [];
  // private rating (brands only): a "Rate Amara" row on a completed booking until it's sent
  if (r === 'brand' && rv?.can_rate) notes.push(rateRow(b));
  if (r === 'talent' && b.status === 'offer') {
    // optional reply window (settings.offer_reply_hours): the offer lapses if it isn't accepted in time
    if (leftTxt(b.reply_by)) notes.push(`<p class="s reply-left">You have ${leftTxt(b.reply_by)} to reply, until ${untilTxt(b.reply_by)}. After that the offer lapses.</p>`);
    // the steps before accepting, numbered (Aave's "share, sign up, verify" list), so someone who joined from a
    // brand's invite link sees the whole way to the offer, not one prompt at a time
    const tt = S.me.talent || {};
    if (!tt.verified || !tt.payouts_enabled) {
      const idState = tt.verified ? '<span class="st ok">Done</span>' : ['processing', 'review'].includes(tt.identity_status) ? '<span class="st wait">Being checked</span>'
        : '<button type="button" class="btn sm primary" data-a="verify">Verify ID</button>';
      const payState = tt.payouts_enabled ? '<span class="st ok">Done</span>' : `<button type="button" class="btn sm ${tt.verified ? 'primary' : ''}" data-a="payouts">Set up payouts</button>`;
      notes.push(`<div class="accsteps"><h3>Before you can accept</h3><ol class="invsteps">
        <li class="${tt.verified ? 'done' : ''}"><span class="grow"><b>Verify your ID (18+)</b><span class="s g">Stripe checks your ID and a selfie.</span></span>${idState}</li>
        <li class="${tt.payouts_enabled ? 'done' : ''}"><span class="grow"><b>Set up payouts</b><span class="s g">So Embr can pay you through Stripe.</span></span>${payState}</li>
        <li><span class="grow"><b>Read the agreement, then accept and sign</b><span class="s g">Below, once the steps above are done.</span></span></li></ol></div>`);
    }
  }
  if (b.status === 'disputed') notes.push(`<div class="callout bad"><b>Problem reported.</b> ${esc(b.dispute_reason)}<div class="s mt4">Payments are paused. Embr will talk to both sides and decide how the money held is split, in line with the agreement.</div></div>`);
  if (b.status === 'cancelled' || b.status === 'withdrawn' || b.status === 'declined') notes.push(`<div class="callout">${stl}${b.cancel_reason ? ': ' + esc(b.cancel_reason) : '.'}${b.refunded_p ? ` ${gbp(b.refunded_p)} refunded to the brand.` : ''}${b.paid_to_talent_p && b.status === 'cancelled' ? ` ${gbp(b.paid_to_talent_p)} paid to the talent.` : ''}</div>`);
  if (r === 'brand' && b.status === 'wrapped' && !b.balance_checkout_url) notes.push(`<div class="callout act so-due"><b>${esc(first(t.name))} has wrapped.</b> ${b.auto_signoff_at ? `You have until ${untilTxt(b.auto_signoff_at)} to sign off. After that it signs off automatically.` : 'Sign off when you\'re happy.'}<div class="s mt4">Signing off charges the ${gbp(b.balance_p)} balance to the card you used for the deposit and pays ${esc(first(t.name))} in full. If something went wrong, report a problem instead.</div></div>`);

  return {
    kind: 'sheet', label: b.title, bookingId: b.id,
    head: `<div class="grow row" style="gap:10px"><span class="st ${stc}">${esc(stl)}</span><span class="s g">${esc(b.ref)}${r !== 'talent' ? (b.shoot_id && !sh?.solo ? ' · Group booking' : ' · Solo booking') : ''}</span></div>`,
    body: `${notes.length ? `<div class="stack mb24">${notes.join('')}</div>` : ''}
    <div class="cs-head"><div><p class="s g">${r === 'talent' ? esc(br.name) : r === 'ops' ? esc(br.name) + ' booking ' + esc(t.name) : 'Booking ' + esc(t.name)}</p><h2 class="display t-48 mt8">${esc(b.title)}</h2></div>
      <div class="cs-date"><div class="d">${dShort(b.shoot_date)}${b.days > 1 ? ' – ' + dShort(addDays(b.days - 1, b.shoot_date)) : ''}</div><div class="s g">${dWeekday(b.shoot_date)}${b.days > 1 ? ' to ' + dWeekday(addDays(b.days - 1, b.shoot_date)) + ', ' + b.days + ' days' : ''}</div></div></div>
    <div class="cs-grid"><div>
      ${sh?.shoot && r === 'brand' ? `<div class="cs-sec"><button class="btn sm" data-a="shoot" data-id="${sh.shoot.id}" data-who="${b.id}">${sh.solo ? 'Open the brief and chat' : 'Open the group booking'}</button></div>` : ''}
      ${r === 'talent' ? talentShootSec(b, sh) : ''}
      ${r === 'talent' && usageCards(b) ? `<div class="cs-sec usage-sum"><h4>What you're being paid for ${infoBtn('usage')}</h4>${usageCards(b)}</div>` : ''}
      <div class="cs-sec"><h4>The day</h4><dl class="kv"><dt>Where</dt><dd>${esc(b.location) || '<span class="g">To confirm in messages</span>'}</dd><dt>Call time</dt><dd>${esc(b.call_time) || '<span class="g">To confirm in messages</span>'}</dd>${b.day_hours ? `<dt>Hours</dt><dd>Up to ${b.day_hours} a day, including breaks</dd>` : ''}${usageLines(b.usage_terms).length ? `<dt>Photo use ${infoBtn('usage')}</dt><dd><ul class="plain-list">${usageLines(b.usage_terms).slice(0, 3).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>${b.usage_fee ? `<span class="s g">Usage fee ${pounds(b.usage_fee)}. </span>` : ''}<button class="link s" data-a="agreement" data-id="${b.id}">All the terms</button></dd>` : b.usage ? `<dt>Usage</dt><dd>${esc(b.usage)}${b.usage_fee ? ' (' + pounds(b.usage_fee) + ')' : ''}</dd>` : ''}${b.content_agreed ? `<dt>Content agreed</dt><dd>${esc(b.content_agreed)}</dd>` : ''}${b.notes ? `<dt>Notes</dt><dd style="white-space:pre-wrap">${esc(b.notes)}</dd>` : ''}</dl>${['accepted', 'confirmed', 'wrapped'].includes(b.status) ? `<div class="mt12">${dirBtn(b.location, 'sm')}</div>` : ''}</div>
      <div class="cs-sec"><h4>People</h4><div class="people">
        <div class="person"><div class="thumb" style="${ph ? `background-image:url('${ph}')` : ''}">${ph ? '' : esc(t.name[0] || '')}</div><div><div style="font-weight:700">${esc(t.name)}${t.verified ? ICON.tick : ''}</div><div class="s g">${b.role ? "Booked as " + esc(andList(b.roles?.length ? b.roles : [b.role])) : esc(t.category)}, ${esc(t.city)}</div>${r !== 'talent' ? phoneLine(b) : ''}</div></div>
        <div class="person">${thumb(br, true)}<div><div style="font-weight:700">${esc(br.name)}</div><div class="s g">${esc(br.contact_name || '')}${br.instagram ? ' · ' + esc(br.instagram) : ''}</div></div></div></div></div>
      <div class="cs-sec" id="msgs"><h4>Messages</h4>
        ${r === 'talent' ? talentChangeSec(b, sh) : ''}
        <div class="thread" id="thread">${b.messages.length ? b.messages.map((m) => `<div class="bubble ${m.mine ? 'me' : 'them'}">${m.from === 'embr' && !m.mine ? '<b>Embr</b><br>' : ''}${esc(m.body)}<div class="w">${m.mine ? 'You' : m.from === 'brand' ? esc(br.name) : m.from === 'talent' ? esc(first(t.name)) : 'Embr'} · ${ago(m.at)}</div></div>`).join('') : `<p class="s g">No messages yet.${['completed', 'cancelled', 'declined', 'withdrawn'].includes(b.status) ? '' : ' Keep bookings and payments on Embr so the agreement covers them.'}</p>`}</div>
        ${['declined', 'withdrawn'].includes(b.status) ? '' : `<form id="f-msg" data-id="${b.id}" class="row mt8"><input class="in" name="body" required maxlength="4000" placeholder="Write a message" aria-label="Message" autocomplete="off"><button class="btn ink" type="submit">Send</button></form>`}</div>
    </div><aside>
      <div class="cs-sec"><h4>${r === 'talent' ? 'Your pay' : 'Money'}</h4>${money(b, r)}</div>
      <div class="cs-sec"><h4>Progress</h4>${steps(b)}</div>
      <div class="cs-sec"><h4>Agreement</h4>${signedRecord(b)}<button class="btn sm mt8" data-a="agreement" data-id="${b.id}">Read or save a copy</button></div>
      ${r !== 'talent' && b.status === 'confirmed' ? `<div class="cs-sec"><h4>Cancelling</h4><p class="s g">${b.free_cancel_until >= today() ? `No-cost cancellation until 11:59pm on ${dMed(b.free_cancel_until)} (${cancelWindow(S.me.settings)}). After that, ${esc(first(t.name))} is paid ${gbp(b.late_cancel_p)} from the deposit.` : `It's past the no-cost cancellation time (${cancelWindow(S.me.settings)}): if you cancel, ${esc(first(t.name))} is paid ${gbp(b.late_cancel_p)} from the deposit and the rest is refunded.`}</p></div>` : ''}
      ${r === 'ops' ? `<div class="cs-sec"><h4>History</h4><div class="log">${b.events.map((e) => `<div><span>${dMed(e.at)} ${tShort(e.at)}</span><span>${esc(e.text)}</span></div>`).join('')}</div></div>` : ''}
    </aside></div>`,
    foot: footFor(b, r),
    after: (root) => { const th = root.querySelector('#thread'); if (th) th.scrollTop = th.scrollHeight; },
  };
}

// brands only, and only once the booking is completed: does it still need a private rating?
const reviewState = (b) => (S.me.role === 'brand' && b.status === 'completed' ? rpc('booking_review', { p_booking: b.id }).catch(() => null) : null);
export async function openBooking(id, { replace = false } = {}) {
  const [b, sh] = await Promise.all([rpc('booking_detail', { p_id: id }), rpc('booking_shoot', { p_booking: id }).catch(() => null)]);
  const rv = await reviewState(b);
  b.rate_due = !!rv?.can_rate;
  // a group booking sent with one person reads as a solo booking (Luke, 2026-12-02)
  if (sh?.shoot && S.me.role === 'brand') sh.solo = ((await rpc('shoot_detail', { p_id: sh.shoot.id }).catch(() => null))?.people || []).length === 1;
  const top = topLayer();
  if (replace && top?.bookingId === id) refreshTop(sheet(b, sh, rv)); else openLayer(sheet(b, sh, rv));
  return b;
}
const reopen = async (id) => { const b = await openBooking(id, { replace: true }); refreshMe().catch(() => {}); rerender(); return b; };
// after a private rating is sent, the booking underneath drops its "Rate" row
document.addEventListener('embr:rated', (e) => { if (topLayer()?.bookingId === e.detail) reopen(e.detail).catch(() => {}); });

A.booking = async (el) => {
  const id = el.dataset.id;
  const b = await openBooking(id);
  if (el.dataset.tabto === 'messages') setTimeout(() => $('#f-msg input')?.focus(), 50);
  // back from Stripe Checkout: the webhook may take a few seconds
  const paid = new URLSearchParams(location.search).get('paid');
  if (paid) {
    history.replaceState({}, '', location.pathname);
    const want = paid === 'deposit' ? 'confirmed' : 'completed';
    if (b.status !== want) {
      toast('Payment received. Confirming with Stripe…', 6000);
      for (let i = 0; i < 10; i++) {
        await new Promise((ok) => setTimeout(ok, 1500));
        const nb = await rpc('booking_detail', { p_id: id });
        if (nb.status === want || nb.status === 'wrapped' && want === 'completed' && !nb.balance_checkout_url) { const ob = await reopen(id); toast(want === 'confirmed' ? 'Deposit paid. The booking is confirmed.' : 'Paid. Thanks for booking through Embr.'); if (ob?.rate_due) rateSheet(ob); return; }
      }
      toast('Stripe is still confirming the payment. It will show here shortly.');
    }
  }
};

F['f-msg'] = async (form) => {
  const body = formData(form).body;
  await rpc('send_message', { p_id: form.dataset.id, p_body: body });
  await openBooking(form.dataset.id, { replace: true });
  setTimeout(() => $('#f-msg input')?.focus(), 30);
};

A.agreement = async (el) => {
  const b = await rpc('booking_detail', { p_id: el.dataset.id });
  agreementDialog(b);
};

// ---------------------------------------------------------------- brand actions
A.pay = async (el) => {
  busy(el, true, 'Opening Stripe…');
  try {
    const r = await action('pay_deposit', { booking_id: el.dataset.id });
    location.href = r.url;
  } catch (e) { busy(el, false); throw e; }
};
A.signoff = async (el) => {
  const b = await rpc('booking_detail', { p_id: el.dataset.id });
  const ops = S.me.role === 'ops';
  const ok = await confirmDialog({ title: ops ? 'Sign off for the brand?' : 'Sign off and pay?',
    body: `This charges the ${gbp(b.balance_p)} balance to the card ${ops ? 'the brand' : 'you'} used for the deposit, and pays ${esc(first(b.talent.name))} ${gbp(b.talent_fee_p)} in full.`, yes: 'Sign off and pay' });
  if (!ok) return;
  const r = await action('signoff', { booking_id: b.id });
  if (r.needs_action && r.url) { toast('Your bank needs you to confirm this payment'); location.href = r.url; return; }
  toast('Signed off. ' + first(b.talent.name) + ' has been paid.');
  const nb = await reopen(b.id);
  // then ask for a private rating (Airtasker: stars straight after releasing payment)
  if (nb?.rate_due) rateSheet(nb);
};
A.withdraw = async (el) => {
  const ok = await confirmDialog({ title: 'Withdraw this offer?', body: 'Nothing has been charged. The talent will be told.', yes: 'Withdraw offer', danger: true });
  if (!ok) return;
  await rpc('withdraw_offer', { p_id: el.dataset.id });
  await reopen(el.dataset.id);
};
A.cancel = async (el) => {
  const b = await rpc('booking_detail', { p_id: el.dataset.id });
  const r = S.me.role;
  const late = r === 'brand' && b.free_cancel_until < today();
  const body = r === 'talent' ? `${esc(b.brand.name)} gets their ${gbp(b.deposit_p)} deposit back in full. Cancelling confirmed bookings affects whether brands book you again, so only do this if you have to.`
    : r === 'ops' ? `The brand's ${gbp(b.deposit_p)} deposit is refunded in full.`
      : late ? `It's less than ${cancelWindow(S.me.settings)}, so ${esc(first(b.talent.name))} is paid ${gbp(b.late_cancel_p)} from your deposit and ${gbp(b.deposit_p - b.late_cancel_p)} is refunded to you.`
        : `Your ${gbp(b.deposit_p)} deposit is refunded in full.`;
  const reason = await confirmDialog({ title: 'Cancel this booking?', body, yes: 'Cancel booking', danger: true, field: { label: 'Why are you cancelling?', required: true } });
  if (!reason) return;
  await action('cancel', { booking_id: b.id, reason });
  toast('Booking cancelled');
  await reopen(b.id);
};
A.problem = async (el) => {
  const reason = await confirmDialog({ title: 'Report a problem', body: 'Payments are paused while Embr talks to both of you. Say what happened.', yes: 'Report problem', danger: true, field: { label: 'What went wrong?', required: true } });
  if (!reason) return;
  await rpc('report_problem', { p_id: el.dataset.id, p_reason: reason });
  toast('Reported. Embr will be in touch.');
  await reopen(el.dataset.id);
};

// ---------------------------------------------------------------- talent actions
A.accept = async (el) => {
  const b = await rpc('booking_detail', { p_id: el.dataset.id });
  if (!S.me.talent?.verified) return A.verify();
  if (!S.me.talent?.payouts_enabled) return A.payouts();
  openLayer(reviewSheet(b));
};
// after "Sign and accept" in the review sheet (contract.js)
document.addEventListener('embr:signed', (e) => { reopen(e.detail).catch(() => {}); });
A.decline = async (el) => {
  const reason = await confirmDialog({ title: 'Decline this offer?', body: 'The brand will be told you can\'t do it. A reason is optional.', yes: 'Decline', danger: true, field: { label: 'Reason (optional)' } });
  if (reason === null) return;
  await rpc('respond_offer', { p_id: el.dataset.id, p_accept: false, p_reason: reason === true ? null : reason });
  await reopen(el.dataset.id);
};
A.pullout = async (el) => {
  const reason = await confirmDialog({ title: 'Pull out of this booking?', body: 'Nothing has been paid yet. The brand will be told.', yes: 'Pull out', danger: true, field: { label: 'Why?', required: true } });
  if (!reason) return;
  await rpc('talent_withdraw', { p_id: el.dataset.id, p_reason: reason });
  await reopen(el.dataset.id);
};
A.wrap = async (el) => {
  const ok = await confirmDialog({ title: 'Mark the job wrapped?', body: `The brand then has ${S.me.settings.auto_signoff_hours} hours to sign off or report a problem. If they do neither, it signs off automatically and you're paid.`, yes: 'Mark wrapped' });
  if (!ok) return;
  await rpc('mark_wrapped', { p_id: el.dataset.id });
  toast('Marked wrapped');
  await reopen(el.dataset.id);
};

// ---------------------------------------------------------------- Embr staff
A.resolve = async (el) => {
  const b = await rpc('booking_detail', { p_id: el.dataset.id });
  const max = Math.min(b.deposit_p, b.talent_fee_p);
  openLayer({ kind: 'dialog', head: '<h2 class="t-24">Split the deposit</h2>',
    body: `<p class="s g">${gbp(b.deposit_p)} is held. Choose how much goes to ${esc(b.talent.name)}; the rest is refunded to ${esc(b.brand.name)}. To pay the talent in full, sign off instead.</p>
    <form id="f-resolve" data-id="${b.id}"><label class="field mt16">To the talent, £<input class="in" type="number" name="talent" min="0" max="${max / 100}" step="0.01" value="${(max / 100).toFixed(2)}" required></label>
    <label class="field mt16">Note for the record<textarea class="in" name="note" required placeholder="What both sides said and why"></textarea></label></form>`,
    foot: `<button class="btn quiet" data-a="close">Back</button><button class="btn ink" type="submit" form="f-resolve">Pay out and refund</button>` });
};
F['f-resolve'] = async (form) => {
  const d = formData(form);
  await action('resolve', { booking_id: form.dataset.id, talent_p: Math.round(parseFloat(d.talent) * 100), note: d.note });
  closeLayer();
  toast('Resolved');
  await reopen(form.dataset.id);
};
