# Changelog

Newest first. One entry per change: date, what changed for users, files, and tests.

## 2026-12-02: Brands invite someone who isn't on Embr by link
Luke (2026-12-02): brands can send a link, like a talent's booking link, to someone they've seen on Instagram who isn't on Embr yet, to add them to a brief or booking they already have.
- Brands: each brief role has "Someone not on Embr yet?" with "Invite someone by link", and each solo or group booking screen has "Add someone not on Embr yet". The sheet sets the offer (day rate; on a booking also the role, which days and the usage fee), shows the total with the Embr fee, and has the booking agreement tick, like any offer. Then "Your invite link" shows the link with Copy, a ready-written message, and Share (the phone's share sheet, so it can go in an Instagram DM). An optional "Who it's for" note (for example "@name on Instagram") is only seen by the brand. Each link is listed under the role or booking: Waiting for them to join, Joined (with See offer), Withdrawn or Closed, with Share and Withdraw while it's open.
- The person: /i/CODE shows "Rivet Studio has invited you to a booking on Embr", the job, role, dates, place, day rate, photo use and what's paid to them, then four numbered steps (account, ID check, payouts, read and sign) and one black "Join Embr to answer" button, or "I already have an account". The brief text and the brand's note are never shown. They join as a professional with no invite code (the role they were invited for is already picked) and land on the offer.
- Talent offers: when ID or payouts aren't done, the offer shows a numbered "Before you can accept" list (Verify ID, Set up payouts, then read and sign) with a button or "Done" on each, instead of one prompt at a time.
- Rules kept: Embr sends nothing to the person; only the brand shares the link. One link, one person. Talent still can't browse, apply or flag interest. The brand pays the flat 10% fee (or none on a founding brand's first booking). A link closes when used, withdrawn, its brief closes or the shoot date passes. Accepting still needs the ID check and payouts. If the 48-hour reply option stays, the clock starts when they join.
- Database: migration 20261202000005_brand_invite_links.sql adds brand, brief role, booking, offer terms, note, withdrawn and booking columns to `invites`; new functions `create_talent_invite`, `invite_quote`, `my_talent_invites`, `withdraw_talent_invite`, `public_invite` (anyone with the link), `claim_invite` (a talent who already has an account); `create_profile` and `check_invite` redefined so a brand link needs no other code and makes the offer with the account.
- Files: src/views/invite.js (new), src/views/jobs.js, src/views/shoot.js, src/views/auth.js, src/views/booking.js, src/main.js, src/style.css, docs/dev/brand-invite-links.md.
- Tests: db 163 (9 new: only the brand's own brief, agreement needed; the public page hides the note and brief text; joining needs no other code and lands on the offer at 10%; reopening finds the same offer and the brand is told; ID still needed to accept; one person per link; withdrawn and closed-brief links refused; a booking link adds the person to that booking on the chosen days; someone not free can't take it and brand accounts can't claim). e2e 102 (5 new: brand makes and shares a link on a phone; the link shows as waiting; the invite page; joining lands on the offer with the steps; the brand sees who joined). Screenshots: /mnt/project-files/invite-links/.

## 2026-12-02: "Check availability" removed
Decision (Luke, 2026-12-02): talent already block out the dates they can't do, so Embr knows who is free. The extra step is gone.
- Brands: a brief's matches have no "Check availability" button, no "Asked / Free / Not free" labels and no "Check more at once" sheet. Each card goes straight to Option or Send offer, under a line that says "Everyone here is free on your dates". The talent detail screen opened from a brief says "Free on your date" beside Send offer.
- Talent: the anonymised "A brand is asking if you're free" card on Today is gone.
- Matches already leave out anyone who has blocked out the brief's dates or is booked then (`_is_free`), so nothing changes in who is shown.
- Database: migration 20261202000004_remove_availability_checks.sql redefines `_rank_role` without the `check` field (review nudge kept) and drops `check_availability`, `brief_checks`, `my_checks`, `answer_check`, `_check_next`, `_dshort` and the `availability_checks` table.
- Files: src/views/checks.js (deleted), src/views/brand.js, src/views/jobs.js, src/views/talent.js, src/style.css.
- Tests: db (matches drop someone who blocks out the date; the functions and table are gone), e2e (no check step on matches, blocked-out talent not shown, "Free on your date" bar, no card on talent Today). db 154, e2e 97 passed locally.

## 2026-12-02: Private star ratings after sign-off (D26 round 4, R11 item 7)
Decision (Luke, 2026-12-02): brands rate after sign-off; talent never see stars; ratings only feed ranking.
- Brands: straight after signing off (solo, and each person in a group booking), a sheet asks "How was Amara?" with three rows of stars (Punctuality, Communication, As on their profile), the line "Amara won't see your stars. They help Embr suggest the right people.", an optional private note to Embr, and Skip or Send. Sending shows a short thank-you. If they skip, or the booking signed off automatically, a "Rate Amara" row sits at the top of the completed booking until they rate. Each booking can be rated once. Stars are 48px targets, in ink, not orange. R11 flow 15 (Airtasker).
- Talent: nothing changes. They never see stars, counts, the note or that a rating exists, on any booking, card, profile or notification.
- Board and cards: the old public star display path on the creative card (`ratingTxt` in src/views/card.js and its `.cc-rating` styles) is removed, so a star rating can never show. The trust line ("Rebooked by N brands") stays.
- Shoot day hub: the "Review: Not on Embr yet" step is gone, because rating now happens on each booking after sign-off.
- Ranking: from 3 reviews, the average of all three scales nudges a person's place in a brief's ranked matches, by round((average - 3) x 2), at most 4 either way, added to the portfolio-depth tie-breaker. With fewer than 3 reviews there's no effect. It never lifts someone above a better day-rate fit, a local match, the casting fit or the 18+ check. The threshold and weight live in one function, `_review_nudge_for`.
- Admin (staff): People has a read-only "Private ratings" section with each person's average per scale, overall, whether they count in ranking yet (and the nudge) and the notes with brand, booking and date.
- Database: new table `reviews` (RLS on, no grants). Security-definer functions: `submit_review` (brand, own completed booking, once, 1-5 on each row, note up to 1,000 characters), `booking_review` (brand, own booking, returns only whether it still needs rating), `ops_reviews` (staff only). `_rank_role` and `_rank` use `_review_nudge`. No notification or booking history line is written.
- BPP enquiry draft: one sentence on private brand ratings used in ranking, not shown to talent. DESIGN_RULES 3.7 adds the rating sheet with its Mobbin evidence.
- Files: supabase/migrations/20261202000003_private_reviews.sql, src/views/rate.js (new), src/views/booking.js, src/views/card.js, src/views/ops.js, src/views/shootday.js, src/style.css, docs/decisions.md, docs/dev/architecture.md, docs/dev/bpp-enquiry-draft.md, DESIGN_RULES.md.
- Tests: db (161, 14 new): the nudge function's threshold and cap; nudge helpers not callable by signed-in users; talent can't rate or ask; only completed bookings; only the brand's own bookings; each row 1-5 and note cap; once only; no one signed in can read the table and only staff get `ops_reviews`; no booking, profile, search, ranked list, public page, notification or booking history carries a rating; brands can't see other brands' ratings; ranking unchanged with 2 reviews and nudged with 3; the nudge never beats an out-of-range match; staff averages and notes. e2e (96, 4 new): the sheet after a solo sign-off (rows, private line, Skip/Send, empty-send message, saved ratings and note, thank-you, row gone); talent see nothing; group sign-off with Skip leaving a 48px "Rate Amara" row, 48px stars, rating from the row; admin People shows averages and notes read-only. Payments 17 and agreement 9 still pass. Screenshot: /mnt/project-files/mobbin-round/rating-sheet-phone.png.

## 2026-12-02: Optional: offers lapse after 48 hours without a reply (expiry option, D26 round 3)
This is a separate commit that can be dropped. The "Offer sent" sheet works without it. Luke decides.
- Brands and talent: a new offer must be accepted within 48 hours. The brand's offer reads "Amara has 1 day 23 hours to reply". The talent's offer reads "You have 1 day 23 hours to reply, until 6pm, Fri 4 Dec. After that the offer lapses." The "Offer sent" sheet adds "Amara has 48 hours to reply..." (group: "Each person has 48 hours to reply..."). If the brand changes the money, date or usage, the clock restarts. Option offers from a brief keep their own reply time and nudge, so they don't lapse here. Offers sent before this change don't lapse.
- When time runs out, the offer becomes withdrawn ("Not accepted within 48 hours, so the offer lapsed"), both sides are told, and nothing is charged. Accepting after the deadline is refused in the database.
- One setting: `settings.offer_reply_hours` (48 by default, 1 to 336), read by the app through `me()`. Decision (Luke, 2026-12-02 round 3 brief): 48 hours, as an option.
- Files: supabase/migrations/20261202000002_offer_expiry.sql (`bookings.reply_by`, trigger, `svc_expire_offers()` every 15 minutes through pg_cron where it exists, a lapse check in `booking_detail`, `me()` with the setting), src/ui.js (`leftTxt`), src/views/booking.js, src/views/brand.js, src/views/roster.js, src/style.css.
- Tests: db (147, 6 new): the 48-hour window from the setting; changing terms restarts it but other edits don't; a lapsed offer can't be accepted, becomes withdrawn and both sides are told; `svc_expire_offers` works and is server-only; option offers have no window; changing the setting changes the window. e2e (92, 2 new): countdown lines on the brand's and talent's offer, and the reply line on the solo and group "Offer sent" sheets.

## 2026-12-02: Mobbin flow improvements, round 3: availability checks and "Offer sent" (D26, D19)
- Brands: every person in a brief's ranked matches has a "Check availability" button. After the first check, a sheet says "Asked Amara if she's free on Sat 23 Jan" and offers "Check more at once": the next two ranked matches, ticked, with "Check 2 more" and "Skip". Each card then shows Asked, Free or Not free. Opened from a brief, the talent detail screen has a sticky bar with "From £x a day" and "Check availability" (then "Send offer"). Decision (Luke, 2026-11-30), r9 option A; R11 item 1 (Rover).
- Talent: Today shows an anonymised "A brand is asking if you're free" card with only the date, role and city (no brand, brief or fee) and two answers, "I'm free" and "Not this time". They can't reply in words or contact the brand. Saying no carries no penalty and gives no reason. The card goes when the brief closes, the date passes or that brand sends them an offer.
- Database: new table `availability_checks` (RLS on, no direct access) and security-definer functions. `check_availability` works only on the brand's own open brief, for people in that brief's ranked matches, up to three at once, never twice. `answer_check` lets talent answer only their own checks. `my_checks` returns only role, date, days and city. `brief_checks` is brand only. `_rank_role` now carries each person's answer.
- Brands: after sending an offer, an "Offer sent to Amara" sheet explains what happens next. She reviews it and signs the agreement. You pay the 50% deposit only when she accepts, and nothing before. We email you when she answers. It has "See the booking" and "Done" buttons. Group bookings get "Offers sent to Amara and Jay", with one card payment for everyone who accepts, and "See the group booking". It doesn't depend on any offer expiry. R11 item 2 (Depop, Vestiaire).
- BPP enquiry draft: added the availability checks to the employment agency question.
- Files: supabase/migrations/20261202000001_availability_checks.sql, src/views/checks.js (new), src/views/sent.js (new), src/views/jobs.js, src/views/brand.js, src/views/roster.js, src/views/talent.js, src/style.css, docs/dev/bpp-enquiry-draft.md.
- Tests: db (141, 9 new): talent can't ask; another brand can't ask; only people in the brief's matches; three at once at most; no asking twice; anonymised notification; my_checks has only the eight safe fields; talent can't read availability_checks, briefs, brief_detail or brief_checks; only the person asked can answer; answers show in the ranked list; closing the brief clears the card. e2e (90, 7 new): Check more sheet, the sticky bar on the detail screen, the talent card and its answer, Free/Not free/Asked on the ranked list, and the Offer sent sheet for solo, group and from-a-brief offers.

## 2026-12-02: Mobbin flow improvements, round 2: usage cards, Getting there, unavailable dates, brand setup, tips, group total (D26)
- Talent: usage now opens with three calm cards built from the booking's own terms: where the photos can go (channels and countries), for how long (months from go-live) and what the usage fee pays them (£x on top of the day rate, paid in full at sign-off, or "No usage fee"). They sit at the top of the offer ("What you're being paid for") and the Review and sign usage section, before the detailed lines and the agreement. The "How usage works" sheet opens with the same three cards, worded for whoever is reading. R11 item 9 (Redfin).
- Brands: on the shoot day and the day before, the Shoot day hub opens on "Getting there": the address (opens maps), the call time, "Get directions" and "Copy address". Lower down, "Need to make a change?" gives the real no-cost cancellation date as a sentence ("Cancel anyone until 11:59pm on Sun 28 Dec… That's 48 hours before the shoot day"), from each booking's `free_cancel_until`. Amounts stay on each booking. R11 item 10 (Airbnb, Vrbo, GetYourGuide).
- Talent: blocked dates show as "Upcoming unavailable dates" with "Brands can't send you an offer for these days, and you don't show in searches for them." (matches `_is_free()` in create_offer and the date search), plus Edit and Unblock on each range. R11 item 11 (Fiverr).
- Brands: a "Get set up" card on the board with a segmented bar and ticks: company details, logo, and a first brief or offer. It notes that no card is needed until someone accepts (the deposit is paid then). Only the brand name is required before booking. The card goes once every step is done. R11 item 12 (Nextdoor, monday.com).
- Everyone: when a screen has more than one first-time tip they're numbered ("1 of 2") and renumber as each is dismissed. "Show tips again" in brand Account and talent Profile clears the seen tips on the phone and on the sign-in. R11 item 13 (monday.com, My BMW).
- Brands: the group booking's pinned bar reads "£x · N people" and "Deposits £y when they accept", from the same quotes as the breakdown. R11 item 14 (Fresha).
- Brands: logos are cropped to a centred square (800px) on upload; display was already a square cover fit. R11 flow 17 note.
- No database, money logic or migration changes. Nothing deployed.
- Files: `src/tips.js`, `src/api.js`, `src/views/contract.js`, `src/views/booking.js`, `src/views/shootday.js`, `src/views/rates.js`, `src/views/brand.js`, `src/views/talent.js`, `src/views/roster.js`, `src/style.css` (round 2 block at the end), `tests/e2e.test.mjs`.
- Tests: e2e 83 (eight new: usage cards on an offer; shoot day change deadline; Getting there on the day; unavailable dates with Edit and numbered tips; brand Get set up; group total bar; square logo, setup hidden when done and brand "Show tips again"; talent "Show tips again"; plus usage cards in the review sheet and info sheet), db 132, payments 17, agreement 9.

## 2026-12-02: Mobbin flow improvements, round 1: code sign-in, ID check, payouts, sign-off deadline, signature bar (D26)
- Everyone: the sign-in code screen shows the email in the heading, one box per digit (typing moves on, backspace goes back, paste and phone autofill still work through `autocomplete="one-time-code"` on the first box, and an 8-digit code grows the boxes to 8), "Can't find it? Check your spam folder." and "Send a new code in 0:59" before the link turns on. Supabase sends 6 digits in this project (`supabase/config.toml` otp_length, `docs/builds/SETUP.md`). From R11 item 5 (Headway), approved by Luke 2026-12-02.
- Talent: a short "Verify your ID" screen before Stripe opens: why Embr asks (18+ for every professional), that brands only see "Verified 18+" and never the ID or date of birth, and that Stripe does the check, then "Start ID check". Back from Stripe, a calm "We'll let you know" (Embr notifies in the app and by email when the result arrives) with a small "Check now", instead of "Tap Check again". No time promise. The unsourced "about two minutes" line on offers is removed. R11 item 6 (Airbnb, LinkedIn).
- Talent: the Wallet shows a payouts card with a tick, "Connected to Stripe", "Your bank details stay with Stripe, not Embr", "Open Stripe payouts" and "Powered by Stripe", and an Earnings list from Embr's own booking data: on the way (deposit paid and held by Stripe, waiting for sign-off, or paused) and paid (signed off). One line on timing that matches `payments.ts`: Embr sends the full fee to the talent's Stripe account at sign-off, and Stripe pays it to their bank on their payout schedule. R11 item 4 (Rover).
- Brands: after a wrap, the booking says "You have until 6pm, Thu 12 Dec to sign off. After that it signs off automatically." (exact UK date and time, not "in 3 days"), with "Report a problem" beside "Sign off and pay £x" and "Your £x deposit is held by Stripe until you sign off." The Shoot day hub, the Today list and the talent's waiting line use the same exact deadline. R11 item 3 (Fiverr, Airtasker).
- Talent: the Review and sign sheet pins "Needs your signature" with Back and "Sign and accept" at the bottom while the terms scroll; the offer button now reads "Review and sign". Brands: a group booking shows "Agreements: 2 signed, 1 waiting". R11 item 8 (Docusign).
- No database, money logic or migration changes. Nothing deployed.
- Files: `src/views/auth.js`, `src/views/talent.js`, `src/views/booking.js`, `src/views/contract.js`, `src/views/shoot.js`, `src/views/shootday.js`, `src/views/brand.js`, `src/views/common.js`, `src/ui.js` (`untilTxt`), `src/style.css` (round 1 block at the end), `tests/e2e.test.mjs`.
- Tests: e2e 75 (six new: code sign-in boxes, focus and countdown; ID intro and waiting state; review-and-sign bar; earnings on the way; exact sign-off deadline and footer at phone width; group signed count; plus payouts card and paid-list checks), db 132, payments 17, agreement 9.
## 2026-12-02: one-person bookings use solo wording
- Brands: a group booking sent with only one person now reads as a solo booking everywhere. It sits under "Solo bookings" as "Solo · Gary Shearer", the shoot day says "Chat with Gary", "Message Gary" and "Open the full chat", the tracker says "Not marked wrapped by Gary yet" instead of "0 of 1", and the chat opens on that person with no "Everyone" switcher. Checkout, notes and the booking sheet say "Solo booking" too. Reported by Luke, 2026-12-02 (screenshot of "Summer 27").
- The data was right (the booking was sent through the group flow); only the labels counted it as a group. No database change.
- Files: `src/views/shoot.js`, `src/views/shootday.js`, `src/views/brand.js`, `src/views/booking.js`, `tests/e2e.test.mjs`.
- Tests: new e2e check for a one-person group booking. db 132 and e2e 70 pass locally.

## 2026-12-02: Atelier: a premium new look for the app and the landing page (D25)
- Everyone: one design system across the app and the landing page. Bodoni Moda for names, titles and totals; Archivo at normal width for everything else. White, stone and ink colours with fine hairlines; the Embr orange is kept for things that need you, saved hearts and one word on the landing page. Decision (Luke, 2026-12-02: "Yes, roll it out").
- Everyone: black pill buttons in sentence case, stone-filled inputs, pill chips, 4:5 photos with a slight radius, a frosted header and a frosted icon-and-label tab bar on phones, sheets that rise on one ease curve.
- Talent and brands: profile stats show as a three-column comp card; money summaries sit on stone panels; dialogs become bottom sheets with a grabber on phones. Every touch target stays at least 48px.
- Landing page (draft from PR 61, not live): restyled to match, with every app screenshot retaken in the new look.
- No features, flows or database changes. Nothing deployed.
- Files: `src/style.css` (Atelier layer at the end), `index.html`, `admin.html`, `DESIGN_RULES.md` (section 6), `docs/dev/atelier-redesign.md`, `marketing/landing/site/index.html`, `marketing/landing/site/img/*`, `marketing/landing/site/README.md`, `tests/e2e.test.mjs`.
- Tests: e2e filter-sheet radius now expects 20px (the new sheet shape).

## 2026-12-01: Less explaining on every screen: first-time tips and a "How usage works" sheet (D24)
- Everyone: explanations that only matter the first time now show as a tip card with "Got it", once per person per feature. Once dismissed they stay gone on every device (saved on the phone and on the sign-in, no database change). Request (Luke, 2026-12-01).
- Everyone: an "i" next to each usage heading (offer form, brief, group booking, booking link, review and sign, booking detail) opens "How usage works" in plain English.
- Brands and talent: repeated or obvious lines cut and long field hints shortened. Legal, payment, cancellation, consent and ID wording stays inline. "Free" removed from the copy touched.
- Files: `src/tips.js` (new), `src/main.js`, `src/style.css`, `src/views/brand.js`, `src/views/booking.js`, `src/views/contract.js`, `src/views/jobs.js`, `src/views/public.js`, `src/views/rates.js`, `src/views/roster.js`, `src/views/shoot.js`, `src/views/shootday.js`, `src/views/talent.js`, `scripts/dev-server.mjs`, `tests/e2e.test.mjs`, `DESIGN_RULES.md`, `docs/dev/first-time-tips.md`.
- Tests: db 132, e2e 69 (two new: tip shows once across devices; usage info sheet).

## 2026-12-01: Brand snag list 3: no 12-month clause, one deposit for a group, Solo and Group bookings in one Bookings tab, brand logo, no brand Messages tab (D23)
- Everyone: the booking agreement (v4) no longer has section 9 "Booking through Embr" (12 months). New 4e: a group booking's deposits can be paid in one card payment, each booking still settled on its own. Decision (Luke, 2026-12-01). Draft for BPP (questions 15 and 16).
- Brands: one card payment for every deposit due on a group booking; each person's balance is charged at their own sign-off, and a problem with one person only holds their money. Decision (Luke, 2026-12-01).
- Brands: "Solo booking" and "Group booking" replace "Shoots" and "Shoot roster"; "Add to group" on cards; "Jobs" are "Briefs". One Bookings tab with Upcoming / Briefs / Past and a "New booking" sheet. Four tabs: Board, Bookings, Shortlist, Account. Old `/jobs`, `/shoots` and `/inbox` links open Bookings.
- Brands: a logo in Account; talent see it on bookings and offers.
- Brands: no Messages tab; every chat is on its booking or group booking. Talent keep theirs.
- Database (migration 20261201000001): agreement v4 (`_agreement`, settings, unanswered offers regenerated); `brands.logo`, `save_brand` (own-folder check), `me()`; `_booking_row` and `booking_detail` carry `shoot_id` and the brand logo; `deposit_checkouts`, `svc_shoot_deposits_due`, `svc_set_shoot_checkout`, `svc_shoot_checkout_items`. Payments: `payShootDeposit`, group branch in `checkoutCompleted`, `pay_shoot_deposit` action.
- Files: `supabase/migrations/20261201000001_brand_snags_3.sql` (new), `supabase/functions/_shared/payments.ts`, `supabase/functions/_shared/handlers.ts`, `src/state.js`, `src/main.js`, `src/style.css`, `src/views/brand.js`, `src/views/booking.js`, `src/views/card.js`, `src/views/common.js`, `src/views/jobs.js`, `src/views/roster.js`, `src/views/shoot.js`, `scripts/fake-stripe.mjs`, `scripts/dev-server.mjs`, tests, `docs/dev/booking-agreement.md`, `docs/dev/bpp-enquiry-draft.md`, `docs/decisions.md`, `DESIGN_RULES.md`, `docs/dev/brand-snags-3.md`.
- Tests: db 132, e2e 67, payments 17, agreement 9.

## 2026-12-01: Talent sign-up says "I'm a professional" (D21)
- Talent: the welcome screen button and the account-type switch read "I'm a professional" instead of "I'm talent", and the sign-up button reads "Create professional account". The 18+ lines on the welcome screen, the sign-up form and the ID check say "professionals", and so does the Membership panel. Decision (Luke, 2026-11-30, people word: role names first, "professionals" as the umbrella word).
- Brand screens and the admin site keep "talent". No "crew" anywhere. Copy only: no database names or code identifiers changed.
- Files: `src/views/auth.js`, `src/views/talent.js`, `tests/e2e.test.mjs`.
- Tests: one new e2e check (the welcome screen shows "I'm a professional" and no "I'm talent" or "crew"). db 129, e2e 65.

## 2026-11-30: The brand fee is a flat 10% on every booking, and founding brands pay no Embr fee on their first
- Brands: the Embr fee is 10% on every booking, first or fifth, and on booking-link bookings too. The repeat-booking drops (7% from the 2nd, 5% from the 5th) and the 5% booking-link rate are gone. Decision (Luke, 2026-11-30).
- Brands: the offer form, talent profile bar, Shortlist "Booked before" list and Account "What you pay" panel no longer mention fees dropping. The fee line reads "Embr fee, 10%, Same on every booking".
- Creatives: the Booking links page says the brand pays Embr's usual 10% on top, and talent keep 100%.
- Founding brands: no Embr fee on their first booking (Decision, Luke, 2026-11-30). A founding brand is one that joins while founding places are open (on for the whole pilot; staff turn off `settings.founding_open` to close them). The first booking is the first that isn't declined, withdrawn or cancelled, so a declined offer doesn't use it up. The fee line reads "No fee on a founding brand's first booking", and the agreement says the same. The profile bar says "No Embr fee on your first booking", Account explains it, and the Shoot Roster total makes only the first person fee-free. A re-priced offer keeps the fee it was made with.
- Bookings already made keep the fee they were made at. The pay-later charge for Billie is separate and unchanged.
- Database (migration 20261130000001): settings `fee_repeat`, `fee_loyal` and `fee_link` set to 10% (columns kept so nothing breaks); `fee_for` always returns the flat rate; `public_link` shows it; `_found_on_embr` dropped; `settings.founding_open`, `brands.founding` (set on sign-up by a trigger), `_founding_free`; `answer_change` keeps the offer's fee; `me()` gives the brand `founding` and `first_booking_free`. Payments code unchanged (it never set the rate).
- Files: `supabase/migrations/20261130000001_brand_fee.sql` (new), `src/views/brand.js`, `src/views/talent.js`, `src/views/roster.js`, `tests/db.test.mjs`, `tests/e2e.test.mjs`, `tests/payments.test.mjs`, `docs/decisions.md`, `docs/legal/pilot-terms-draft.md`, `README.md`.
- Tests: db 129, e2e 64, payments 13.

## 2026-11-26: Brand snag list 2: several roles per brief with day-rate ranges, editing briefs, options 1-2-3, optional gender, 48-hour cancellation, a Shoots section
- Brands: a brief holds several roles, each with its own head count, days, day-rate range (From/To), usage fee, travel ("Local talent only" or "Travel paid for non-local talent") and optional casting gender. One switch: "Only show talent within each day-rate range". Left off, people outside the range still show, marked over or under it.
- Brands: "Edit brief" on every open job. Roles can be changed, added or removed; offers already sent keep their own terms.
- Brands: option up to 3 people per place in a role, in order (1st, 2nd, 3rd), reorder or release them, and send the offer to the 1st with a time to answer (12, 24 or 48 hours, default 24). If it isn't accepted in time, or the talent can't do it, Embr asks the brand (in the app, by email and on the job) whether to move to the next option. Moving on withdraws the unanswered offer and opens the offer for the next person. Booking someone releases everyone else still held. Closing a brief releases everyone held.
- Creatives: an "Optioned" list on Bookings with the brand, role, dates and city. Never their number, the brief or the rate. "Can't do it" takes them off the hold and tells the brand. They're told when they're released.
- Creatives: an optional gender on Profile (Woman, Man, Non-binary, or Prefer not to say). Only used when a brief casts a gender; people who leave it blank still show, after matches.
- Brands: Shoots under More lists every Shoot Roster in progress and every sent shoot, so several can run at once. Each job has a "Shoot roster" button that opens that brief's roster.
- Everyone: free cancellation now ends 48 hours before the shoot day begins (was 7 days). Draft agreement v3, question 14 added for BPP.
- Brands: the Account page no longer mentions the booking-link rate. The 5% link rate now only applies when the brand hadn't already found that talent on Embr (viewed, saved, optioned or booked them); otherwise the usual rate. The link page shows the rate the signed-in brand would pay.
- Database (migration 20261126000003): `brief_roles`, `brief_options`, `briefs.only_in_range`, `talents.gender`, `settings.free_cancel_hours` and `option_hours`; `create_brief` takes roles, new `update_brief`, `_rank_role`, `option_add/remove/up/offer/pass/unavailable`, `my_options`, `svc_option_nudge` (pg_cron every 15 minutes where pg_cron exists), a bookings trigger that moves options along; `fee_for` and `public_link` apply the link rule. Payments code unchanged; the cancellation setting changed, with a test.
- Notes, research and screens: docs/dev/brand-snags-2.md.
- Files: `supabase/migrations/20261126000003_brand_snags_2.sql` (new), `src/views/jobs.js` (new), `src/views/brand.js`, `src/views/roster.js`, `src/views/talent.js`, `src/views/booking.js`, `src/views/shoot.js`, `src/views/contract.js`, `src/views/public.js`, `src/ui.js`, `src/state.js`, `src/style.css`, `docs/dev/booking-agreement.md`, `tests/db.test.mjs`, `tests/e2e.test.mjs`, `tests/payments.test.mjs`.
- Tests: db 125, e2e 64, payments 12, agreement 9, office 13.

## 2026-11-26: Brand snag list: several usages with any length, a separate usage fee, per-day booking, several skills, date ranges, phone after confirmation
- Brands: briefs, offers and the Shoot Roster pick several uses at once and the length on its own: 3, 6, 12 or 24 months, or a custom number (1 to 120). The agreement names every use; "all of it" is gone.
- Brands: briefs have a usage fee per person, separate from the day rate (the talent's time, the basic studio fee). Offers and rosters started from a brief carry it, each roster person has their own usage fee, and shoot offers no longer force it to £0.
- Brands: on a multi-day shoot, each roster person has day chips, so one model can do day 1, another day 2, and a third both. Dates show as a range everywhere ("Thu 10 Dec – Fri 11 Dec").
- Brands: one booking can cover several of a creative's skills (for example Model and UGC creator); the agreement says "booked as: Model and UGC creator".
- Creatives: an optional phone number on Profile, with its own consent tick. Brands see it on the booking (Call button) and the Shoot Day Hub only once the deposit confirms the booking, until 14 days after the shoot.
- Database (migration 20261126000002): `briefs.usage_terms`, `briefs.usage_fee`, `bookings.roles`, `talents.phone`, `talents.phone_consent_at`; `_usage_clean` takes 1 to 120 months; `shoot_offer` takes `start_day`, `days` and `usage_fee`; new `save_phone`, `my_phone`; agreement text updated (draft, for BPP review). Payments unchanged.
- Notes, Mobbin references and screens: docs/dev/brand-snags.md. Solicitor export updated: docs/dev/booking-agreement.md.
- Files: `supabase/migrations/20261126000002_brand_snags.sql` (new), `src/ui.js`, `src/icons.js`, `src/style.css`, `src/views/contract.js`, `src/views/brand.js`, `src/views/roster.js`, `src/views/booking.js`, `src/views/shoot.js`, `src/views/shootday.js`, `src/views/talent.js`, `src/views/common.js`, `tests/db.test.mjs`, `tests/e2e.test.mjs`.
- Tests: db 108, e2e 56, agreement 9, payments 11, office 13.

## 2026-11-26: Plain-English usage and in-app signing for every booking (held for the final round; draft wording for BPP review)
- Brands: the offer form, the Shoot Roster and the brief-to-offer flow pick usage from chips (where, how long from first use, which countries) plus hours a day, with a live sentence showing what the talent will read.
- Creatives: "Accept offer" opens Review and sign: pay, the day, what the brand can do with the photos and cancellation in plain words, the full agreement one tap away, then type your full name and tick. Booking links are signed the same way when created.
- Both: the booking shows who signed and when; "Read or save a copy" downloads the agreement with the signature record (name, time, version, SHA-256 fingerprint).
- Database (migration 20261126000001): agreement version pilot-2026-11-v2 with plain-English headings, hours, structured usage (section 5) and a signing clause (section 11); `usage_terms`, `day_hours`, `talent_signed_name`, `agreement_sha` on bookings, links and shoots; `respond_offer` refuses an accept without a typed name. The old `usage` text is still filled in as a summary. Payments unchanged.
- Research: https://claude.ai/artifact/PNFUMcKEETLqD9a22oHoC8. Solicitor export: docs/dev/booking-agreement.md.
- Files: `supabase/migrations/20261126000001_booking_contract.sql` (new), `src/views/contract.js` (new), `src/views/booking.js`, `src/views/brand.js`, `src/views/roster.js`, `src/views/talent.js`, `src/views/public.js`, `src/style.css`, `docs/dev/booking-agreement.md`, `tests/db.test.mjs`, `tests/e2e.test.mjs`.
- Tests: db 101, e2e 49, agreement 9, payments 11, office 13.
## 2026-11-26: Welcome screen drops the fee line
- Everyone: the welcome screen no longer says "Talent keep everything they earn: Embr takes 0% of your fee". Luke asked for it to go, not be reworded (Decision (Luke, 2026-11-26)).
- Files: `src/views/auth.js`, `tests/e2e.test.mjs`.
- Tests: e2e adds a check that the welcome screen makes no fee claim.

## 2026-11-26: Profile sits in the phone tab bar (Luke's snag list)
- Creatives: the phone bar is now Bookings, Wallet, Messages, Profile, More. Today and Links are under More, and sign-in lands on Bookings. Luke will review what Today is for.
- Brands: the phone bar is now Board, Bookings, Messages, Account, More, with Jobs and Shortlist under More (DESIGN_RULES 1.2 and 1.7: Account last).
- Files: `src/state.js`, `tests/e2e.test.mjs`.
- Tests: e2e 46, db 94, payments 11, agreement 9.

## 2026-11-25: Phone polish: one type scale, even card padding, safe areas, 48px targets, skeletons and empty states (held for the final UI round)
- Brands and creatives: the new phone screens share one type scale, one card padding and one screen-title style; sheets clear the status bar and home indicator when installed; close buttons, chips, the shortlist heart and the moodboard controls are 48px to tap.
- Brands: the board and creative profiles show card-shaped skeletons while loading, photos fade in over grey; no-results, empty-role and empty-roster screens each say why and offer the next step.
- Creatives: a new profile with no photos shows "Show brands your work" with Add photos and Set your rates; empty photo sections become one "Add your first…" tile.
- Payments and database unchanged. Notes, Mobbin references and before/after: docs/dev/mobile-polish.md.
- Files: `src/style.css`, `src/ui.js`, `src/main.js`, `src/views/brand.js`, `src/views/roster.js`, `src/views/talent.js`, `src/views/rates.js`, `src/icons.js`, `tests/e2e.test.mjs`.
- Tests: e2e 46, db 94, payments 11.

## 2026-11-25: Shoot Day Hub: roster, call times, directions, group chat and a post-shoot tracker (held for the final UI round)
- Brands: once anyone is confirmed, a shoot opens on its day screen: when and where with one-tap Directions (Apple Maps on iPhone, Google Maps elsewhere, plain links), the confirmed roster with call times and status, the latest group messages with "message everyone", and a tracker (shoot day, wrapped, signed off and paid, then deliverables and review shown as not on Embr yet). Sign-off still happens on each booking.
- Creatives: a Directions button on their booking once they've accepted.
- Payments and database unchanged. Deliverables and reviews need new tables, listed in docs/dev/shoot-day-hub.md.
- Files: `src/views/shootday.js` (new), `src/views/shoot.js`, `src/views/booking.js`, `src/icons.js`, `src/ui.js`, `src/style.css`, `tests/e2e.test.mjs`.
- Tests: e2e 45, db 94.

## 2026-11-25: Shoot Thread: one shoot brief, offer cards in the chat, change requests and one shoot checkout (held for the final UI round)
- Brands: the roster gets a shoot brief (moodboard images, link, notes). Sending saves the shoot and sends one offer per person with the shoot's shared details, then opens the Shoot Thread: brief pinned on top, people chips, each person's offer as a card in their chat, "message everyone", and an orange "Pay N deposits" bar opening one checkout with deposits, balances, a cancellation timeline and protections (draft wording from the booking agreement, marked for solicitor review).
- Creatives: their offer shows the shoot brief and "Ask [brand] for a change" (day rate and a note) before they answer. Only the brand can change the offer; accepting re-prices it with the same fee rules and rewrites its agreement.
- Payments unchanged: each deposit is still its own Stripe Checkout, run one after another from the shoot checkout. `payments.ts` and Stripe untouched.
- Database (final round): `20261125000008_shoot_thread.sql` adds `shoots`, `bookings.shoot_id`, `offer_changes` and the shoot functions.
- Notes, open questions for Luke, Mobbin references and before/after: docs/dev/shoot-thread.md.
- Files: `src/views/shoot.js` (new), `src/views/roster.js`, `src/views/booking.js`, `src/views/brand.js`, `src/api.js`, `src/ui.js`, `src/style.css`, `supabase/migrations/20261125000008_shoot_thread.sql`, `tests/db.test.mjs`, `tests/e2e.test.mjs`.
- Tests: db 94, e2e 44.

## 2026-11-25: Rates and availability editor, and a brand-facing creative detail screen with a sticky "Add to shoot" bar (held for the final UI round)
- Talent: Profile shows a Rates and availability card. Its full-screen editor sets a Full day and an optional Half day package (price, hours, what's included), previews how brands see them, and blocks a range of dates in one go (single days still tap on the grid).
- Brands: a creative's profile opens as a full screen with photos edge to edge, a photo counter and heart, the packages as tappable rows, and a sticky bar with the picked package's price and "Add to shoot" (the Shoot Roster from PR 29). A half day goes into the roster and the offer form as one day at the half-day price.
- Payments unchanged: a package only fills the offer's day rate and days; the package is written at the top of the offer's notes.
- Database (final round): `20261125000007_rate_packages.sql` adds `talents.packages`, `save_rates()` and `set_off_range()`.
- Notes, Mobbin references and before/after: docs/dev/rates-and-detail.md.
- Files: `src/views/rates.js` (new), `src/views/brand.js`, `src/views/roster.js`, `src/views/talent.js`, `src/ui.js`, `src/style.css`, `supabase/migrations/20261125000007_rate_packages.sql`, `tests/db.test.mjs`, `tests/e2e.test.mjs`.
- Tests: db 82 (ranges, packages, refusals, half-day quote), e2e 43 (editor, blocking, 48px targets, detail screen, package into roster and offer form).

## 2026-11-25: Shoot Roster: group creatives under one shoot and send their offers together (held for the final UI round)
- "Add to shoot" now adds the creative to a shoot roster (from a brief or a new shoot) and keeps the brand on the board, with a black roster bar showing the shoot, head count and day rates.
- The roster has one shared date, days, location and call time, a row per creative (role, day rate, remove), "Need a make-up artist?" prompts that open the board on that role and date, and the combined cost from the same per-person quotes.
- "Send N offers" sends one offer per creative through create_offer. Payments, deposits and holds are unchanged; each person accepts and is paid through their own booking.
- Notes, Mobbin references and before/after: docs/dev/shoot-roster.md.
- Files: `src/views/roster.js` (new), `src/views/card.js`, `src/views/brand.js`, `src/main.js`, `src/style.css`, `tests/e2e.test.mjs`.
- Tests: e2e 41 (roster from a brief, bar position, missing roles, board on the missing role, sending two offers with shared details), db 77.

## 2026-11-25: CreativeCard: swipeable photos, video preview and "Add to shoot" on board cards (held for the final UI round)
- Brands swipe through up to 5 photos on each board card, with dots below. A creative with a video link gets a black play tile as the last slide and a play badge on the card.
- "Add to shoot" on each card (brands only) opens a short sheet with the brand's open briefs and "A new shoot"; picking one opens the offer form filled from the brief.
- A star rating shows only when real reviews exist (none yet); otherwise "Rebooked by N brands" sits beside the name.
- Notes, Mobbin references and before/after: docs/dev/creative-card.md.
- Files: `src/views/card.js` (new), `src/views/brand.js`, `src/style.css`, `supabase/migrations/20261125000006_card_media.sql`, `tests/e2e.test.mjs`.
- Tests: e2e 40, db 77.

## 2026-11-25: Brand board rebuilt as a native phone screen (held for the final UI round)
- Brands switch roles with a sideways row of pills (All, Model, UGC creator …, each with an icon) instead of a dropdown in a sentence.
- Applied filters show as pills (Filters with a count, date, city, day rate); each opens one filter sheet with Availability, Location, Day rate and, for models, sizes and height. The sheet's button shows how many people match before applying; "Clear all" resets.
- Board cards: photo first with the day rate on a small black pill, name, roles and city below; 48px save heart. Count reads "people", not "persons".
- Notes, Mobbin references and before/after: docs/dev/board-mobile.md.
- Files: `src/views/brand.js`, `src/icons.js`, `src/style.css`, `src/ui.js` (dialogs accept an extra class), `tests/e2e.test.mjs`.
- Tests: e2e 39 (new phone check for the filter sheet, live count and 48px targets), db 77.

## 2026-11-25: Interface round 2: black header and money, photo-led board, orange "needs you", motion
- Every screen: black header bar. Brand board: search in a black band; talent photos edge to edge with name, role, city, height and day rate on the photo (also on the shortlist).
- Talent Today: offers and setup in an orange block; earnings and seen/saved counts in one black block.
- Booking sheet: title block in black; the talent's offer bar ("You get", Decline, Accept) in black.
- Motion: cards rise in, meters and bars fill, figures fade up, buttons press. Off when the device asks for reduced motion.
- Notes and Mobbin references: docs/dev/interface-redesign.md (Round 2). Before/after: docs/dev/redesign/before-after-round2.png.
- Files: `src/style.css`, `src/views/common.js`, `src/views/brand.js`, `src/views/talent.js`, `tests/e2e.test.mjs`.
- Tests: e2e 38 (new checks: photo cards carry name, role and rate; search in the band; money block), db 77.

## 2026-11-25: Interface round 1: fit reasons, pay beside Accept, next step first
- Brands: each person in "Best fit for this brief" now shows why they fit (free on the date, where they're based, day rate against the brief, model details). Cards are wider so names don't wrap.
- Talent: a new offer shows "You get £X" in the footer beside Accept, so the pay is visible without scrolling.
- Talent Today: offers to answer, and the setup panel while the profile is new, now come before the earnings figures.
- Backed by Mobbin references: docs/dev/interface-redesign.md. Before/after: docs/dev/redesign/before-after-2026-11-25.png.
- Files: `src/views/brand.js`, `src/views/booking.js`, `src/views/talent.js`, `src/style.css`, `tests/e2e.test.mjs`.
- Tests: e2e 38 (new checks: fit reasons on the brief, pay in the offer footer, setup panel above earnings), db 77.

## 2026-11-25: "Set up payouts" works on Stripe's newer platforms
- New Stripe platforms refuse to create connected accounts the old way (Accounts v1), so "Set up payouts" failed with a Stripe message. Talent payout accounts are now created with Stripe Accounts v2 as recipients (they receive transfers; Embr pays Stripe's fees and carries losses; Express dashboard), using the request Stripe's own error message set out. If Stripe refuses a v1 onboarding link for such an account, Embr uses a v2 link. Platforms without v2 still get v1 Express accounts.
- Not yet proven against real Stripe: v1 transfers, account status and `account.updated` webhooks for v2 accounts (Stripe's docs say v2 account IDs work with v1 endpoints and v2 accounts still send `account.updated`). Check on the first test booking.
- Stripe refused Embr as the losses collector on a new platform (`account_creation_losses_collector_unavailable`), so Stripe is now the losses collector for talent accounts; Embr still pays the fees.
- Stripe then said recipient-only payout accounts can only have Embr as losses collector, so that is back to Embr. The first refusal means Embr's Connect platform profile in the Stripe Dashboard isn't finished; "Set up payouts" now says so and how to fix it.
- If both ways fail, the error now shows Stripe's Accounts v2 reason (with its code), not only the v1 refusal.
- Files: `supabase/functions/_shared/payments.ts`, `supabase/functions/_shared/deps.ts`, `scripts/fake-stripe.mjs`, `tests/payments.test.mjs`.
- Tests: payments 10 checks (new: v2 account created once when v1 is blocked, v2 onboarding link fallback, v1 fallback without v2), e2e 38 (payout setup now goes through the v2 path).

## 2026-11-25: Clearer staff email when an ID check needs confirming
- The staff alert now says what to do ("go to People, and tap Confirm 18+ under ID checks to confirm") and its button opens the admin People page.
- Files: `supabase/migrations/20261125000005_id_alert_wording.sql`, `tests/db.test.mjs`.

## 2026-11-25: "Around my region" means nearby cities, and saving the profile keeps typed model details
- Travel range now decides which other cities a talent appears in for brand search and brief matching. "Around my region" covers nearby cities only (North: Manchester, Liverpool, Leeds; Midlands: Birmingham; South: London, Bristol; Scotland: Glasgow); "Anywhere in the UK" and "UK and abroad" cover every city. Before, any travelling talent showed up everywhere. The profile form says which cities "around my region" covers for your city.
- Saving the profile form no longer redraws the model details below it, so measurements typed but not saved stay put.
- An ID check left on "Checking your ID…" now offers "Check again" and "Start again", instead of saying it went through.
- Talent who haven't confirmed their agency status are hidden from brands until they do.
- Files: `supabase/migrations/20261125000004_travel_regions.sql`, `src/ui.js`, `src/views/talent.js`.
- Tests: db 77 checks (new: region talent appear in nearby cities only), e2e 38 checks (region hint shown).

## 2026-11-25: ID checks no longer get stuck after a pass
- Stripe only shares the date of birth from an ID check with a restricted key allowed to read sensitive results. Embr asked for it with the standard key, Stripe refused, and a passed check stayed on "Checking your ID…". Embr now reads the date of birth with an optional restricted key (`STRIPE_IDENTITY_KEY`); if that's missing or refused, it reads the result without it and the check goes to "Confirming your age".
- Staff see "ID checks to confirm" on the admin People page and can confirm 18+ after checking the session in Stripe (`ops_confirm_age`).
- Files: `supabase/functions/_shared/payments.ts`, `supabase/functions/_shared/deps.ts`, `supabase/migrations/20261125000003_id_review.sql`, `src/views/ops.js`, `scripts/fake-stripe.mjs`, `docs/builds/SETUP.md`.
- Tests: payments 8 checks (new: refused date of birth goes to review; with the restricted key the talent is verified), db 76 checks (new: staff confirm 18+ only for checks waiting on review).

## 2026-11-25: Talent Today screen has something to see after setup
- **Seen and saved:** three tiles under the earnings card: how many brands opened your profile this week, how many have saved you, and offers received. Counts only, never which brand ("Brands make the first move"). Before the profile is live the tiles say "Not live yet" and lead to the profile.
- **Profile strength:** once you're ready to be booked, the checklist becomes a strength bar with one "Next" step (more photos, bio, tags, comfort note, Instagram, half-day rate, dates confirmed). No claim that it ranks you higher.
- **This week on Embr:** anonymised whole-pilot totals (briefs posted, bookings confirmed, brands joined, briefs for your roles when 2 or more). No titles, names, dates or rates, and nothing to tap. Lifetime totals when the week is quiet.
- **Your dates:** one tap to confirm your free dates are up to date. No streaks.
- **Last 6 months** earnings bars and a **Your Embr so far** milestones row.
- A brand saving your profile sends one quiet in-app note a day (no email, no brand name).
- Design and reasoning (Mobbin research, what was rejected and why): `docs/dev/talent-engagement.md`.
- Files: `supabase/migrations/20261125000002_talent_engagement.sql`, `src/views/talent.js`, `src/style.css`.
- Tests: db 75 checks (new: a brand view counts once a day, staff and self views don't, no brand ids returned, one quiet save note a day, pilot totals have no titles or names, talent still can't read briefs or view logs, one-tap dates), e2e 38 checks (new: tiles, strength, this week panel with nothing to click, dates check-in, milestones, no brand names and no jobs-board wording on Today).

## 2026-11-25: Talent demo fixes: photos keep your details, ID check, travel, new roles, agency status
- **Photos no longer wipe the profile form.** Adding, removing or choosing a cover photo redrew the whole profile page, so anything typed but not saved was lost. Only the work sections are redrawn now, and typed model details are kept too.
- **ID check no longer says "under 18" after a pass.** Stripe only returns the date of birth when asked for it by name; Embr wasn't asking, so a passed check had no date of birth and was treated as under 18. Embr now asks for it, and if a passed check ever arrives without one it goes to "Confirming your age" for staff to check, never "under 18". The test Stripe stand-in now behaves like real Stripe here.
- **Travel is a preference, not yes/no.** Talent pick how far they'll travel (local, region, anywhere in the UK, UK and abroad) and how costs work (brand covers travel, nearby included, agree per booking). The form says they still decide offer by offer. Brands and the Book-me page show the new wording.
- **Hair stylist and Nail technician** added to the things talent can do (3 photos each).
- **Agency status declaration** at talent sign-up, and a prompt for existing talent; profiles stay hidden until it's confirmed. The wording is a DRAFT for solicitor review: `docs/dev/agency-declaration.md`.
- Files: `supabase/migrations/20261125000001_talent_snags.sql`, `supabase/functions/_shared/payments.ts`, `scripts/fake-stripe.mjs`, `src/api.js`, `src/ui.js`, `src/views/auth.js`, `src/views/talent.js`, `src/views/brand.js`, `src/views/public.js`, `docs/dev/agency-declaration.md`.
- Tests: db 69 checks (new: declaration required and stored, travel range and costs, new roles, passed check without date of birth goes to review), e2e 36 checks (new: sign-up tick box, travel saved, photo upload keeps unsaved fields, ID check needs the date of birth asked for by name).

## 2026-11-25: "I already have a code" on the sign-in screen
- If the sign-in email can't be sent, or someone already has a code from an earlier email, they can tap "I already have a code" and type it in. Until Embr has its own domain, Resend only emails the account owner, so in testing Embr staff make the codes for test accounts and pass them on.
- Files: `src/views/auth.js`, `tests/e2e.test.mjs` (the café brand signs in this way).

## 2026-11-24: "Copy invite link" works on the admin site
- The copy button's code only loaded in the app, so on the admin site "Copy invite link" did nothing. It now lives in shared code used by both.
- Files: `src/views/common.js`, `src/views/talent.js`, `tests/e2e.test.mjs` (clicks Copy invite link on the admin site and checks it copied).

## 2026-11-24: Admin menu shows on narrow windows
- On a browser window narrower than 820px, the admin website hid its top menu and had nothing in its place, so Invites couldn't be reached. The menu now stays visible and scrolls sideways if needed.
- Files: `src/style.css`, `tests/e2e.test.mjs` (checks Invites is visible at 760px wide).

## 2026-11-24: Sign-in accepts 8-digit codes
- New Supabase projects email 8-digit sign-in codes, and the sign-in box only took 6, so every code looked wrong. The box now takes 6 to 8 digits and ignores spaces, and its label no longer says "6-digit".
- Files: `src/views/auth.js`, `scripts/dev-server.mjs` (test stand-in also accepts an 8-digit code), `tests/e2e.test.mjs`.
- Tests: e2e signs the brand in with an 8-digit code (33 checks).

## 2026-11-24: Admin website loads on Cloudflare Pages
- Fixes an endless redirect on /admin. Cloudflare Pages already serves admin.html at /admin and redirects /admin.html back to /admin, so the old `/admin -> /admin.html` rewrite looped. `/admin/*` now rewrites to `/admin`.
- Files: `public/_redirects`.
- Tests: checked on the live test site (embr-pilot.pages.dev/admin and /admin/people load); the local test server has its own routing, so e2e is unchanged (33 checks).

## 2026-11-24: Security review and hardening before the test deploy
- No visible change for users. Pages now tell browsers to run scripts only from Embr itself (Content-Security-Policy) and to always use HTTPS, as a second line of defence against unsafe text. Review findings are in `docs/dev/security-review-2026-11-24.md`.
- Files: `public/_headers`, `scripts/dev-server.mjs` (sends the same headers locally), `tests/e2e.test.mjs`, `docs/dev/security-review-2026-11-24.md`.
- Tests: e2e 33 checks (new: HTML typed into a bio shows as text and never runs; pages send the CSP and no-framing headers), db 64 checks.

## 2026-11-24: Booking agreement exported for solicitor review
- No change for users. New `docs/dev/booking-agreement.md` holds the booking agreement text exactly as the `_agreement` function writes it (migration `20261123000001_embr_pilot.sql`, line 373), with `{placeholders}` for the parts filled in per booking, a table of where each comes from, and questions for the solicitor limited to points in the text.
- Files: `docs/dev/booking-agreement.md`, `tests/agreement-export.test.mjs`, `package.json` (new `test:agreement` script), `.github/workflows/ci.yml`.
- Tests: new `npm run test:agreement` (9 checks, no database needed, also in CI) fails if the doc and the function's text drift apart.

## 2026-11-24: Payment safety fixes
- From a review of the Stripe integration. Brands can no longer be charged twice and talent can't be paid twice when a step fails halfway: the balance charge and each transfer are saved the moment they happen, and retries reuse them (even after Stripe's 24-hour idempotency window).
- A webhook that fails is forgotten, so Stripe's retry is processed instead of skipped as a duplicate.
- Staff sign-off closes the brand's open balance payment page first; a second balance payment that still arrives is refunded automatically and staff are told.
- Only card problems (authentication, declines) send the brand to the Checkout fallback; other errors are errors, and the failed payment is cancelled.
- New webhook events: chargebacks (staff alerted; transfer reversal stays a staff decision), expired balance pages, failed payouts, disconnected talent Stripe accounts. SETUP.md lists them.
- The deposit Checkout says when the saved card will be charged for the balance.
- Files: `supabase/functions/_shared/payments.ts`, migration `20261124000001_payment_safety.sql`, `scripts/fake-stripe.mjs`, `docs/builds/SETUP.md`.
- Tests: new `tests/payments.test.mjs` (6 checks, also in CI); db 64 and e2e 32 checks still pass.

## 2026-11-23: Animated office view
- New `docs/office.html`: a top-down office where the researcher, developer, app builder, marketer and orchestrator walk between rooms carrying their work, and take things to Luke's desk when they need his OK. Every walk comes from `docs/workflow-state.md` (waits-on links, "hand to" next actions, approval needs, "Agents now").
- Built by `npm run office`, and also by `npm run dashboard` and the edit hook. The dashboard links to it. Parsing moved to `scripts/workflow-state.mjs`, shared by both pages (dashboard output unchanged).
- Tests: `npm run test:office`, 13 checks pass. CI runs it.

## 2026-11-23: Workspace set up
- The pilot app is now the repo root, with docs, agents, CI and a dashboard around it. The app's behaviour is unchanged.
- `SETUP.md` moved to `docs/builds/SETUP.md`. `scripts/db-reset.sh` now reads `PGHOST`/`PGPORT`, so CI can use it.
- Added `npm run dashboard` (scripts/dashboard.mjs → docs/dashboard.html).
- The browser test now makes its own test photos instead of needing files outside the repo, and its screenshots go to the system temp folder.
- Tests: db 64 checks and e2e 32 checks pass.

## 2026-11-23: Full model details; staff admin moved to /admin
- The Model role needs full comp-card measurements, and briefs and board search filter on them (migration 3).
- Staff use a separate desktop admin site (`admin.html`, `/admin`).

## 2026-11-23: Multi-role talent profiles
- Talent pick every role they do at sign-up. Each role has a portfolio section, and the profile goes live only when every section is filled (migration 2).

## 2026-11-23: Pilot app
- Database, Stripe payments, ID check, emails, app screens and tests (migration 1).
