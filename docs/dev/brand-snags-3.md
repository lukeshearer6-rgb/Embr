# Brand snag list 3 (D23)

Luke's third brand snag list, 2026-12-01 18:08 UTC. Migration `supabase/migrations/20261201000001_brand_snags_3.sql`. Screens are in `docs/dev/brand-snags-3/`.

## What changed for users

| Snag | What brands and talent see now |
|---|---|
| 12-month clause | Section 9 "Booking through Embr" is gone from the booking agreement (v4). Old sections 10 and 11 are now 9 and 10. Offers not yet answered move to v4; bookings already signed keep the text they were signed with. |
| One deposit for a group | On a group booking, every deposit due is paid in one card payment, one line per person on the Stripe page. Each person's balance is still charged at their own sign-off, and a problem reported on one person only holds that person's money. New agreement line 4e says so. |
| Solo and group names | "Solo booking" (one person) and "Group booking" (several people for one shoot). "Shoot roster" and "Shoots" are gone; "Add to shoot" is "Add to group"; "Jobs" are "Briefs". |
| One Bookings section | Brands have one Bookings tab with Upcoming, Briefs and Past at the top and a "New booking" button that offers Solo booking, Group booking or Post a brief. A group booking is one row ("Group · 3 people"); its people are not listed again as solo bookings. |
| Brand logo | Account has a Logo row (add, change, remove). Talent see the logo instead of the brand's initials on their bookings, offers and to-dos. |
| Messages | Brands have no Messages tab. Each chat is on its booking (solo) or in the group booking. Brands now have four tabs: Board, Bookings, Shortlist, Account (no More). Old links to `/jobs`, `/shoots` and `/inbox` (in notifications and emails) open the right place in Bookings. |

## Decisions I made, and why

### Group deposit, separate final payments

- Fits the existing Stripe Connect model ("separate charges and transfers", `supabase/functions/_shared/payments.ts`). One Checkout session charges the total; each booking records the same payment intent and charge. Payouts are separate transfers from that charge (`source_transaction`), and every refund names its amount, so one person's cancellation or problem is settled from their share only. Each booking's balance is a separate off-session charge at its own sign-off, exactly as before.
- Which bookings a payment covers is stored in a new table, `deposit_checkouts`, not in Stripe metadata (it has a 500-character limit per value). If a booking moves on while the brand is paying (withdrawn, or paid separately), only its share is refunded and staff are told; the others are confirmed.
- Timing: deposits are due once each person accepts, as before. The checkout lists who has said yes and who hasn't, and says the brand can pay for everyone who has said yes now or wait and pay for the whole group together. Paying before people accept would hold money for offers that may be declined, so I kept "pay only if they accept".
- People who haven't finished payout setup are left out of the payment until they do (same rule as a solo deposit).
- Chargebacks on a shared payment alert staff for one booking on the charge; staff check the others by hand. Rare, and staff already decide chargebacks by hand.
- The wording is a draft for BPP: agreement questions 15 and 16, and one paragraph added to `docs/dev/bpp-enquiry-draft.md`. This replaces Luke's earlier card 7 choice (combined payment waits for BPP), because his snag list asked for it outright; it is in the test app only.

### Names (Mobbin, iOS, checked 2026-12-01)

- Fresha, the closest booking app to Embr's beauty roles, calls booking several people a "group appointment" ("Book a group appointment for up to 15 guests", [Add guests and services](https://mobbin.com/screens/4dbd517d-542d-4d23-85d2-6ee325414003)) and shows "Multiple professionals" when more than one person is booked ([Select date and time](https://mobbin.com/screens/f82d8a36-8251-4140-bcef-e1a35cd4119e)). So: "Group booking", and "Solo booking" for one person, which reads as its plain opposite.
- Booking.com shows several bookings inside one trip card with a count ("Mar 19–20 · 1 booking", [Trips](https://mobbin.com/screens/01f09b89-e73a-4762-b026-5d13eae5f34d)). So a group booking is one row with stacked faces and "Group · 3 people".
- "Briefs" instead of "Jobs": the screens already said "Post a brief", and "jobs" pulls towards a job board, which Embr must not look like (CLAUDE.md hard rule 2).

### One section

- Tock ([Reservations](https://mobbin.com/screens/bd0b660e-3123-4487-aab8-2e45bb4fc476)), Peerspace ([Bookings](https://mobbin.com/screens/2a1a4de1-a142-4fa0-9feb-4a139e565cb6)) and IHG ([Stays](https://mobbin.com/screens/e84d2315-5b01-4d81-a46c-36d2bb39256a)) put every booking under one tab with a segmented control at the top. Embr uses Upcoming / Briefs / Past, 48px tall (DESIGN_RULES 2.2).
- With Jobs, Shoots and Messages gone, brands have four tabs and no More, which is what DESIGN_RULES 1.1 asks for.
- "New booking" opens a short sheet with the three ways to book (DESIGN_RULES 3.1, bottom sheet for a short choice).

### Logo

- A square, like the existing initials tile, so nothing else moves. Uploaded to the brand's own folder in the photos bucket (the same storage rule as moodboards), and the database refuses a logo path outside the brand's own folder.

### Messages

- Nothing becomes unreachable: solo chats open from each booking row (which still shows "New message"), group chats from the group booking row (which shows "New message" too), and notification links to `/inbox` open Bookings. Talent keep their Messages tab, because Luke's list was about the brand side.

## Not built, for later

- Paying a group's deposits before anyone accepts.
- A per-person "report a problem" shortcut on the group booking screen (it is on each person's booking, one tap from the group).
