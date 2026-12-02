// "Offer sent" sheet (R11 item 2): after a brand sends an offer, say who it went to and what happens next, as
// Depop and Vestiaire do straight after an offer. It works without an offer time limit; if one is set
// (settings.offer_reply_hours), the reply time is added by the caller.
import { A } from '../state.js';
import { esc, first, andList, openLayer, closeLayer, closeAll, topLayer } from '../ui.js';

// waits for a layer to open (a route change opens the booking sheet a moment later)
export async function layerReady(test, ms = 4000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (test(topLayer())) return true; await new Promise((ok) => setTimeout(ok, 50)); }
  return false;
}

export function offerSent({ names, group = false, reply = '', booking = '', shoot = '' }) {
  const who = names.length === 1 ? esc(first(names[0])) : esc(andList(names.map(first)));
  const one = names.length === 1;
  openLayer({
    kind: 'dialog', cls: 'sentsheet',
    head: `<h2 class="t-24">${one ? `Offer sent to ${who}` : `Offers sent to ${who}`}</h2>`,
    body: `${reply ? `<p class="s sent-reply">${reply}</p>` : ''}<ol class="sent-steps mt8">
        <li><b>${one ? `${who} reviews the offer` : 'Each person reviews their own offer'}</b><span>${one ? 'They' : 'Each of them'} read the terms and sign the booking agreement to accept.</span></li>
        <li><b>You pay only when ${one ? 'they accept' : 'people accept'}</b><span>${group ? 'The 50% deposits for everyone who has accepted go in one card payment.' : 'The 50% deposit is charged then, by card through Stripe.'} Nothing is charged before.</span></li>
        <li><b>You'll hear straight away</b><span>We email you and show it here as soon as ${one ? 'they answer' : 'each person answers'}.</span></li>
      </ol>`,
    foot: `<button class="btn" data-a="sent-see" data-booking="${esc(booking)}" data-shoot="${esc(shoot)}">${group ? 'See the group booking' : 'See the booking'}</button><button class="btn ink" data-a="sent-done">Done</button>`,
  });
}
// the booking (or group booking) is usually open underneath; if not (an offer sent from a brief), open it
A['sent-see'] = async (el) => {
  const { booking, shoot } = el.dataset;
  closeLayer();
  const top = topLayer();
  if (booking && top?.bookingId !== booking) return A.booking({ dataset: { id: booking } });
  if (shoot && top?.shoot !== shoot) { const { openShoot } = await import('./shoot.js'); return openShoot(shoot); }
};
A['sent-done'] = () => closeAll();
