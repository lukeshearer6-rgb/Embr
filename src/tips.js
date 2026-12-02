// First-time tips and info sheets (docs/dev/first-time-tips.md, DESIGN_RULES.md section 5).
//
// A tip explains a feature the first time someone meets it, then goes for good once they tap
// "Got it". Seen tips are saved on the phone (localStorage) and on the person's sign-in
// (Supabase auth user metadata), so a tip dismissed on one device stays gone on the others.
// No database table or migration is needed.
//
// An info sheet (the small "i" button) keeps guidance that people may want again, such as how
// usage works, one tap away instead of written out on every screen.
import { sb } from './api.js';
import { S, A } from './state.js';
import { esc, openLayer, toast } from './ui.js';

const INFO_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5" stroke-linecap="round"/></svg>';

// icons for the three usage cards (where, how long, what it pays), 1.5px line like the tab bar
export const UC_ICON = {
  where: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="m3 15 5-5 4 4 3-3 6 6"/><circle cx="15.5" cy="8.5" r="1.5"/></svg>',
  long: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/></svg>',
  pay: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M15.5 6.5A3.5 3.5 0 0 0 9 8.5V17m-2.5-5H13M6.5 17.5h11"/></svg>',
};

const uid = () => S.session?.user?.id || 'anon';
const lsKey = () => 'embr-tips:' + uid();
let cache = { id: null, set: new Set() };

function seenSet() {
  if (cache.id === uid()) return cache.set;
  const set = new Set();
  try { (JSON.parse(localStorage.getItem(lsKey()) || '[]') || []).forEach((k) => set.add(k)); } catch { /* private mode: tips just show again */ }
  (S.session?.user?.user_metadata?.tips_seen || []).forEach((k) => set.add(k));
  cache = { id: uid(), set };
  return set;
}

export const tipSeen = (key) => seenSet().has(key);

let saveT;
export function markTipSeen(key) {
  const set = seenSet();
  if (set.has(key)) return;
  set.add(key);
  try { localStorage.setItem(lsKey(), JSON.stringify([...set])); } catch { /* ignore */ }
  // carry it to the person's other devices; batch quick taps into one save
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    if (!S.session) return;
    sb.auth.updateUser({ data: { tips_seen: [...seenSet()] } })
      .then(({ data }) => { if (data?.user && S.session) S.session.user = data.user; })
      .catch(() => { /* saved on this phone; the next dismissal tries again */ });
  }, 400);
}

// A tip card: title, one or two short lines, "Got it". Returns '' once it has been seen.
export function tip(key, title, body) {
  if (!S.session || tipSeen(key)) return '';
  return `<aside class="tip" data-tip="${esc(key)}" role="note" aria-label="Tip: ${esc(title)}">
    <div class="tip-tx"><b>${esc(title)}</b><p>${body}</p></div>
    <button type="button" class="tip-ok" data-a="tip-ok" data-tip="${esc(key)}">Got it</button></aside>`;
}

// "Show tips again" in Account (My BMW lists its tutorials to replay): forget every dismissal, here and on the sign-in
export async function resetTips() {
  clearTimeout(saveT);
  cache = { id: uid(), set: new Set() };
  try { localStorage.removeItem(lsKey()); } catch { /* ignore */ }
  if (!S.session) return;
  const { data, error } = await sb.auth.updateUser({ data: { tips_seen: [] } });
  if (error) throw new Error('Couldn\'t reset tips on your other devices. Try again.');
  if (data?.user && S.session) S.session.user = data.user;
}
export const tipsRow = () => `<div class="panel tips-row"><h3>Tips</h3><p class="s g mt8">Seen the first-time tips and want them back?</p><button type="button" class="btn sm mt12" data-a="tips-reset">Show tips again</button></div>`;
A['tips-reset'] = async (el) => {
  el.disabled = true;
  try { await resetTips(); } finally { el.disabled = false; }
  toast('Tips will show again as you go');
};

// Where one screen has more than one tip, number them "1 of 2" (monday.com, My BMW). Tips can sit in the
// page or in a sheet, so they're counted per screen and renumbered as each one is dismissed.
function numberTips() {
  const groups = new Map();
  document.querySelectorAll('.tip').forEach((t) => {
    const g = t.closest('.sheet,.dialog') || t.closest('main') || document.body;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(t);
  });
  groups.forEach((list) => list.forEach((t, i) => {
    const want = list.length > 1 ? `${i + 1} of ${list.length}` : '';
    let n = t.querySelector('.tip-n');
    if (!want) { n?.remove(); return; }
    if (!n) { n = document.createElement('span'); n.className = 'tip-n'; t.querySelector('.tip-tx')?.prepend(n); }
    if (n.textContent !== want) n.textContent = want;
  }));
}
if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
  let raf = 0;
  new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; numberTips(); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
}

A['tip-ok'] = (el) => {
  const key = el.dataset.tip;
  markTipSeen(key);
  document.querySelectorAll(`.tip[data-tip="${CSS.escape(key)}"]`).forEach((t) => t.remove());
};

// ---------------------------------------------------------------- info sheets
// Plain-English guidance people can reopen any time. Keep these short and factual: they describe
// how Embr works, not legal advice. The booking agreement stays the full, binding text.
export const INFO = {
  usage: {
    title: 'How usage works',
    body: (role) => `<div class="ucards" role="list">
        <div class="ucard" role="listitem"><span class="uc-ic" aria-hidden="true">${UC_ICON.where}</span><div><b>Where the photos can go</b><p>Only the places listed on the booking, such as their own social posts, ads or their website.</p></div></div>
        <div class="ucard" role="listitem"><span class="uc-ic" aria-hidden="true">${UC_ICON.long}</span><div><b>For how long</b><p>A set number of months, counted from the day the work first goes live.</p></div></div>
        <div class="ucard" role="listitem"><span class="uc-ic" aria-hidden="true">${UC_ICON.pay}</span><div><b>${role === 'brand' ? 'What the usage fee pays' : 'What the usage fee pays you'}</b><p>${role === 'brand' ? 'Money to the talent for that use, on top of the day rate for their time. Paid to them in full at sign-off.' : 'Money for that use, on top of the day rate for your time. Paid to you in full at sign-off.'}</p></div></div>
      </div>
      <dl class="info-dl mt24">
      <dt>What usage is</dt><dd>Usage is where and for how long the brand can use the photos or video, for example Instagram for 6 months.</dd>
      <dt>The usage fee</dt><dd>It's paid on top of the day rate, which covers time on the shoot. £0 means no usage fee.</dd>
      <dt>When it starts</dt><dd>The months count from the day the work first goes live. If nothing has gone live 6 months after the shoot, they start then.</dd>
      <dt>Anything else</dt><dd>Using the work anywhere not listed, or for longer, needs a new booking through Embr.</dd>
      <dt>Where it's written</dt><dd>The usage is set out in plain English in the booking agreement, so both sides see it before signing.</dd></dl>`,
  },
};

export const infoBtn = (key, label) => `<button type="button" class="info-btn" data-a="info" data-info="${esc(key)}" aria-label="${esc(label || INFO[key]?.title || 'More info')}">${INFO_ICON}</button>`;

A.info = (el) => {
  const i = INFO[el.dataset.info];
  if (!i) return;
  openLayer({
    kind: 'dialog', cls: 'info-sheet',
    head: `<h2 class="t-24">${esc(i.title)}</h2>`,
    body: typeof i.body === 'function' ? i.body(S.me?.role) : i.body,
    foot: '<button class="btn ink" data-a="close">Got it</button>',
  });
};
