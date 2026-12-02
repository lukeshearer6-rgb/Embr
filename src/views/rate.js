// Private star ratings after sign-off (R11 item 7, flow 15).
// Decision (Luke, 2026-12-02): brands rate after sign-off; talent never see stars; ratings only feed ranking.
//
// Airtasker's "Release payment" flow asks for separate star ratings straight after the money is released,
// with "Usama won't see your star rating" (https://mobbin.com/flows/5fa506cb-6266-4f20-8ca4-3eae48c9c825).
// Embr does the same after each sign-off (solo, and each person in a group booking): three rows, a line
// saying the person won't see the stars, an optional private note to Embr, then Send or Skip, and a short
// thank-you. A skipped rating stays as a "Rate Amara" row on the completed booking until it's sent.
// Brands only: talent never reach this, and the database refuses them (submit_review, booking_review).
import { A, C, F } from '../state.js';
import { rpc } from '../api.js';
import { esc, first, openLayer, replaceLayer, closeLayer, formData } from '../ui.js';

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.7l6.2-.9z"/></svg>';
const ROWS = [
  ['punctuality', 'Punctuality', 'On time and ready at the call time'],
  ['communication', 'Communication', 'Easy to reach and clear before and on the day'],
  ['as_profile', 'As on their profile', 'Looks and skills matched their profile'],
];
const WORD = ['', 'Poor', 'Below what you expected', 'OK', 'Good', 'Excellent'];

const starRow = ([k, label, hint]) => `<fieldset class="rate-row"><legend class="rate-l"><b>${label}</b><span class="xs g">${hint}</span></legend>
  <div class="stars" data-change="rate-star" data-v="0">${[1, 2, 3, 4, 5].map((n) => `<label class="star"><input type="radio" name="${k}" value="${n}" required aria-label="${label}: ${n} star${n > 1 ? 's' : ''}, ${WORD[n].toLowerCase()}">${STAR}</label>`).join('')}</div></fieldset>`;

// the sheet itself; booking needs id and talent.name
export function rateSheet(b) {
  const who = esc(first(b.talent.name));
  openLayer({
    kind: 'dialog', cls: 'ratesheet', rateFor: b.id,
    head: `<h2 class="t-24">How was ${who}?</h2>`,
    body: `<p class="s rate-private">${who} won't see your stars. They help Embr suggest the right people.</p>
      <form id="f-rate" data-id="${esc(b.id)}" novalidate>${ROWS.map(starRow).join('')}
        <label class="field rate-note">A private note to Embr <span class="hint">Optional. Only Embr reads it.</span>
          <textarea class="in" name="note" maxlength="1000" rows="3" placeholder="Anything Embr should know"></textarea></label>
        <p class="xs rate-err" role="alert" hidden>Tap a star on each row.</p></form>`,
    foot: `<button class="btn" type="button" data-a="rate-skip">Skip</button><button class="btn ink" type="submit" form="f-rate">Send</button>`,
  });
}

C['rate-star'] = (el, e) => { if (e.target.matches('input')) { el.dataset.v = e.target.value; el.closest('form').querySelector('.rate-err').hidden = true; } };

F['f-rate'] = async (form) => {
  const d = formData(form);
  if (!ROWS.every(([k]) => d[k])) { form.querySelector('.rate-err').hidden = false; return; }
  const id = form.dataset.id;
  await rpc('submit_review', { p_booking: id, p_punctuality: +d.punctuality, p_communication: +d.communication, p_as_profile: +d.as_profile, p_note: d.note || null });
  replaceLayer({
    kind: 'dialog', cls: 'ratesheet rated',
    head: '<h2 class="t-24">Thanks</h2>',
    body: `<p class="s g">Your stars stay private, between you and Embr. They help Embr suggest the right people for your next brief.</p>`,
    foot: '<button class="btn ink" type="button" data-a="close">Done</button>',
    // the booking underneath drops its "Rate" row
    onClose: () => document.dispatchEvent(new CustomEvent('embr:rated', { detail: id })),
  });
};

A['rate-skip'] = () => closeLayer();

// "Rate Amara" row on a completed booking
A.rate = async (el) => {
  const b = await rpc('booking_detail', { p_id: el.dataset.id });
  rateSheet(b);
};

// the row on the booking sheet, shown to the brand until they've rated
export const rateRow = (b) => `<button type="button" class="raterow" data-a="rate" data-id="${esc(b.id)}"><span class="grow"><b>Rate ${esc(first(b.talent.name))}</b><span class="xs g">Private. ${esc(first(b.talent.name))} won't see your stars.</span></span><span class="rr-stars" aria-hidden="true">${STAR.repeat(5)}</span></button>`;
