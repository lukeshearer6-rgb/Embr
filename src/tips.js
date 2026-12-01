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
import { esc, openLayer } from './ui.js';

const INFO_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5" stroke-linecap="round"/></svg>';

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
    body: `<dl class="info-dl">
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
    body: i.body,
    foot: '<button class="btn ink" data-a="close">Got it</button>',
  });
};
