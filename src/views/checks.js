// Brand-asked availability checks (D19, R11 item 1). Decision (Luke, 2026-11-30): availability checks only,
// option A in docs/research/r9-talent-interest-signals.md. The rules live in the database
// (migration 20261202000001_availability_checks.sql): a brand asks people in its own brief's matches; talent
// only answer, and only ever see the role, date, days and city. Nothing here lets talent start contact.
//
// Pattern (Mobbin, Rover "Request sent" then "Consider additional sitters"): after the first check, offer the
// next two ranked matches with tick boxes, "Check 2 more" and "Skip".
import { A, C } from '../state.js';
import { rpc, photoUrl } from '../api.js';
import { esc, dMed, pounds, first, toast, openLayer, closeLayer } from '../ui.js';

// what the brand sees on a ranked match or the talent detail screen
export const CHECK = {
  asked: ['wait', 'Asked'],
  free: ['ok', 'Free'],
  not_free: ['off', 'Not free'],
};
export const checkLine = (st) => (CHECK[st] ? `<p class="chk st ${CHECK[st][0]} xs" data-check="${st}">${CHECK[st][1]}</p>` : '');

// the brief screen and the talent detail screen redraw themselves (jobs.js, brand.js) before anything opens on top
async function refreshUnder(brief) {
  const wait = [];
  document.dispatchEvent(new CustomEvent('embr:checked', { detail: { brief, wait } }));
  await Promise.all(wait);
}
const pron = (t) => (t.gender === 'woman' ? 'she\'s' : t.gender === 'man' ? 'he\'s' : 'they\'re');

A['check-avail'] = async (el) => {
  const { brief, role, id } = el.dataset;
  el.disabled = true;
  let r;
  try { r = await rpc('check_availability', { p_brief: brief, p_talents: [id], p_role: role || null }); } finally { el.disabled = false; }
  await refreshUnder(brief);
  const name = el.dataset.name || 'them';
  const t = { gender: el.dataset.gender };
  openLayer({
    kind: 'dialog', cls: 'checksheet',
    head: `<h2 class="t-24">Asked ${esc(first(name))} if ${pron(t)} free on ${dMed(r.shoot_date)}</h2>`,
    body: `<p class="s g">You'll be told when ${esc(first(name))} answers. They see the role and the date only, not your brand or the brief, until you send an offer.</p>
      ${r.next.length ? `<h3 class="ck-h mt24">Check more at once</h3>
      <p class="s g mt4">The next ${r.next.length === 1 ? 'match' : r.next.length + ' matches'} for this role. Asking a few at once means you're not left waiting on one person.</p>
      <form id="f-checkmore" class="ck-list mt12" data-brief="${esc(brief)}" data-role="${esc(r.role_id || '')}">${r.next.map((x) => `<label class="ck-row">
          <span class="thumb" style="${x.photo ? `background-image:url('${esc(photoUrl(x.photo))}')` : ''}" aria-hidden="true">${x.photo ? '' : esc(x.name[0] || '')}</span>
          <span class="grow"><b>${esc(x.name)}</b><span class="xs g">${x.day_rate ? `From ${pounds(x.day_rate)} a day` : 'No day rate yet'} · ${esc(x.city)}</span></span>
          <input type="checkbox" name="t" value="${esc(x.id)}" checked data-change="check-count" aria-label="Ask ${esc(x.name)}"></label>`).join('')}</form>` : ''}`,
    foot: r.next.length
      ? `<button class="btn quiet" data-a="close">Skip</button><button class="btn ink" data-a="check-more" id="ck-more">Check ${r.next.length} more</button>`
      : '<button class="btn ink" data-a="close">Done</button>',
  });
};

// "Check 2 more" follows the ticks
C['check-count'] = () => {
  const n = document.querySelectorAll('#f-checkmore [name=t]:checked').length;
  const b = document.getElementById('ck-more');
  if (b) { b.textContent = n ? `Check ${n} more` : 'Check 0 more'; b.disabled = !n; }
};

A['check-more'] = async (el) => {
  const f = document.getElementById('f-checkmore');
  const ids = [...f.querySelectorAll('[name=t]:checked')].map((x) => x.value);
  if (!ids.length) return;
  el.disabled = true;
  try { await rpc('check_availability', { p_brief: f.dataset.brief, p_talents: ids, p_role: f.dataset.role || null }); } finally { el.disabled = false; }
  closeLayer();
  await refreshUnder(f.dataset.brief);
  toast(`Asked ${ids.length === 1 ? '1 more person' : ids.length + ' more people'}. You'll be told as they answer.`);
};

// ---------------------------------------------------------------- talent: the anonymised card
// Only the role, the date, the days and the city. No brand, no brief, no fee (r9 option A). Talent answer;
// they can't reply in words or contact the brand, and saying no carries no penalty.
export function checkCards(list) {
  if (!list?.length) return '';
  return `<section class="avail" aria-label="Availability checks">${list.map((c) => `<div class="avail-card" data-check-id="${esc(c.id)}">
      <p class="av-k">Availability check</p>
      <h3 class="av-q">A brand is asking if you're free</h3>
      <dl class="av-kv"><div><dt>Date</dt><dd>${dMed(c.shoot_date)}${c.days > 1 ? ` · ${c.days} days` : ''}</dd></div><div><dt>Role</dt><dd>${esc(c.role)}</dd></div><div><dt>Where</dt><dd>${esc(c.city)}</dd></div></dl>
      ${c.status === 'asked' ? `<div class="av-acts"><button class="btn" data-a="check-answer" data-id="${esc(c.id)}" data-free="0">Not this time</button><button class="btn primary" data-a="check-answer" data-id="${esc(c.id)}" data-free="1">I'm free</button></div>
      <p class="xs g mt8">Only your answer is shared, never a reason. If they want to book you, they'll send an offer with the details and the pay, and you decide then.</p>`
        : `<p class="s mt12"><span class="st ${c.status === 'free' ? 'ok' : 'off'}">${c.status === 'free' ? 'You said you\'re free' : 'You said not this time'}</span></p>`}
    </div>`).join('')}</section>`;
}

A['check-answer'] = async (el) => {
  el.disabled = true;
  const free = el.dataset.free === '1';
  let list;
  try { list = await rpc('answer_check', { p_id: el.dataset.id, p_free: free }); } finally { el.disabled = false; }
  const box = document.querySelector('.avail');
  if (box) box.outerHTML = checkCards(list) || '';
  toast(free ? 'Thanks. They\'ll see you\'re free.' : 'Thanks. They\'ll see you\'re not free.');
};
