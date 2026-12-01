# Embr positioning pack: "Unsigned, not unseen" (task M1)

**Changelog, 2026-12-01 (task M6):** People-word update. Role names first (model, make-up artist, nail technician and so on), "professionals" as the umbrella word, and "talent" kept for brand-facing and in-app use. Never "crew". Wording only; no rules, claims or [LUKE OK] marks changed. Decision (Luke, 2026-11-30, decision card 9); evidence in `docs/research/r10-people-word.md`.

**DRAFT: not sent, not published.** Version 3, 2026-11-30. It replaces the 2026-11-24 branch draft and the 2026-11-29 main-branch draft, and folds in Luke's answers from 2026-11-30. Every line stays unreleased until the app can take a real paid booking *(Decision (Luke, 2026-11-23))*. Lines marked **[LUKE OK]** need Luke's approval before public use.

This pack is the reference for every other draft (M2 invites, M3 landing, M4 posts).

## Luke's answers, 2026-11-30

| # | Question | Answer |
|---|---|---|
| 1 | Brand hook | **"Distinctive faces. Independent talent. Booked directly."** |
| 2 | Promise line under the platform line | **None.** "Unsigned, not unseen." stands alone. |
| 3 | Talent line beside "Let work find you" | **"Your name. Your bookings. All in one place."** |
| 4 | What to call the people on Embr | **Decided (card 9).** Role names first, "professionals" as the umbrella word, "talent" kept for brand-facing and in-app use. Never "crew". Luke doesn't think stylists or nail technicians would call themselves "talent" or "creatives" (R10). |
| 5 | Sign-up button wording | **On hold** until question 4 is settled. |
| 6 | Brand fee | **10% flat on every booking, including booking-link bookings.** The 7% and 5% repeat tiers and the 5% link rate are scrapped. The app still charges the old tiers until it is changed (D20). |
| 7 | Pay later | **Stays the lead brand message, and the pay-later charge is shown wherever pay later is offered.** |
| 8 | Founding brands | **No Embr fee on their first booking**, for founding pilot brands only. Needs an app change (D20). |
| 9 | Founder on camera | **Yes.** Luke will do whatever the evidence says works. The mix of founder-led and product-led posts is decided by experiment E4 (founder posts against product posts). |

---

## 1. Positioning

**Platform line:** Unsigned, not unseen. *(Approved, Luke, 2026-11-23. Stands alone, Luke, 2026-11-30.)*

**Brands:** Distinctive faces. Independent talent. Booked directly. Post a brief, Embr ranks who fits, and you choose who gets an offer. Book today and pay in 30 days if you'd rather, with a pay-later charge shown before you choose it. *(Pay-later sentence gated: section 5.)*

**Talent:** Let work find you. Your name. Your bookings. All in one place.

**The feeling:** pride in being independent. Unsigned is a status, not a level. These are models and other professionals who happen to be unsigned. Never a dig at anyone signed, and never a word that makes unsigned professionals sound ordinary *(Luke, 2026-11-24)*.

**Internal statement (not copy):** For independent UK brands that want distinctive faces for their own shoots, Embr is a booking board of unsigned models and other professionals. The brand searches, Embr ranks talent against the brief, and the brand makes the offer. Every booking carries a written agreement, a held deposit and agreed usage, and brands will be able to pay later on 30-day terms. *(Decisions: Agency position, Product and money, Campaign.)*

---

## 2. Who we're talking to

Brand-led, invite-only pilot in Manchester first. Brands are recruited first and talent are invited to match their briefs *(Decision (Luke, 2026-11-23))*.

**Brands:** independent fashion and streetwear labels shooting lookbooks and drops; independent beauty and skincare brands; photographers and small studios booking for a client *(campaign plan, section 3)*. Why they would switch is a hypothesis for the brand interviews (R5 kit), not a finding.

**Talent:** working unsigned models who already take bookings from Instagram enquiries; models who have left representation; new faces with a professional portfolio; and the other roles in the app: UGC creator, actor, content creator, photographer, videographer, make-up artist, hair stylist, nail technician and stylist *(src/ui.js `CATS`, read 2026-11-30)*. All 18+ *(decisions.md)*.

---

## 3. Messaging house

```
                       UNSIGNED, NOT UNSEEN

  BRANDS                                     TALENT
  "Distinctive faces. Independent            "Let work find you."
   talent. Booked directly."                 "Your name. Your bookings.
                                              All in one place."

  B1  Book today, pay in 30 days (lead)      T1  Your bookings, in one place
  B2  Distinctive, independent talent        T2  One profile, every role
  B3  Embr ranks. You choose.                T3  Your own booking page
  B4  Booked properly                        T4  Safety tools you can see

  Proof for both: Founded by a model (Luke on camera)
  Foundations: invite-only, Manchester first · premium and independent ·
  never agency-like · every claim sourced
```

### Brand pillars

**B1. Book today, pay in 30 days.** *(Lead pillar. Working name "book now, pay later".)*
Book the shoot now and pay on 30-day terms, so shoots fit the invoicing cycle the business already runs on. The talent are still paid on completion.
- Basis: Decision (Luke, 2026-11-17, confirmed 2026-11-23); partner Billie *(Decision (Luke, 2026-11-29))*; through Stripe, Billie offers "Pay in 30" and pays the seller up front *(docs/research/r7b-billie.md, Stripe pages read 2026-11-30)*.
- Brands who choose pay later pay a pay-later charge, so paying now stays cheaper *(Decision (Luke, 2026-11-30))*. Every place pay later is offered shows that a charge applies *(Luke, 2026-11-30)*. Amount not set.
- **Gated (section 5).** Not built (D5), Billie not signed up, charge not set, and CAP's delayed-payment guidance applies *(R6, section 4)*.

**B2. Distinctive, independent talent.**
Unsigned models and other professionals on one board, each with a portfolio for every role they do.
- Basis: multi-role profiles, live only when every role's portfolio is filled; Model role carries full comp-card measurements *(Decision (Luke, 2026-11-23); CHANGELOG 2026-11-23)*.
- "Distinctive" describes the talent. It is not a comparison and carries no number.
- No counts of talent until real numbers exist (**unverified: needs measuring**).

**B3. Embr ranks. You choose.**
One brief can hold every role for the shoot. Embr ranks the talent who fit each role. You can option up to three per spot, and nothing moves on without you.
- Basis: brands search and Embr ranks against the brief *(Decision (Luke, 2026-11-20))*; several roles per brief, day-rate ranges, up to three ranked options, brand decides each next offer *(Decision (Luke, 2026-11-26); CHANGELOG 2026-11-26)*.
- Never "the best talent", "perfect match" or "we find them for you".

**B4. Booked properly.**
One fee, shown before you book. A 50% deposit held through Stripe, the balance on completion. Usage agreed in writing. Automatic sign-off 72 hours after wrap unless a problem is reported.
- Basis: decisions.md, Product and money; 10% flat fee *(Decision (Luke, 2026-11-30))*; agreement text in `src/views/brand.js`.
- **[LUKE OK]** money and terms claim. Stays out of public copy until test-mode bookings pass (B4 task) and live payments run. Cancellation terms (48 hours) are in the BPP review, so they are not used *(decisions.md; D18)*. Never "escrow".

### Talent pillars

Talent copy describes tools. It never says or implies that Embr gets anyone work *(CLAUDE.md, hard rule 2)*.

**T1. Your bookings, in one place.** Offers, terms, call times, usage, travel and messages for every booking, in one app. *(src/views/booking.js; travel and usage on briefs, Decision (Luke, 2026-11-26).)*

**T2. One profile, every role.** Pick every role you do. Each gets its own portfolio section. *(Decision (Luke, 2026-11-23).)*

**T3. Your own booking page.** Share one link from Instagram and the enquiry becomes a proper booking. *(Booking link and `/@name` Book-me page, decisions.md.)*

**T4. Safety tools you can see.** 18+ only, with an ID check. A written agreement on every booking. Messages stay on the booking.
- Basis: 18+ *(decisions.md)*; ID checks shipped on the test site *(CHANGELOG 2026-11-25)*.
- "ID check" goes public only once it runs in live mode. Never "vetted" or "verified safe". Describe safety as tools, never as protection or representation *(campaign plan, section 2)*.

**Proof point for both sides: Founded by a model.** Approved *(Decision (Luke, 2026-11-23))*. Luke fronts it on camera *(Luke, 2026-11-30)*. Founder posts are labelled as promotion when they run from Luke's own account *(R6, section 6)*.

---

## 4. Approved lines and copy

| Line | Use | Status |
|---|---|---|
| Unsigned, not unseen. | Platform line. Stands alone. | Approved (Luke, 2026-11-23 and 2026-11-30) |
| Distinctive faces. Independent talent. Booked directly. | Brand hook | Approved (Luke, 2026-11-30) |
| Let work find you. | Talent line. Never next to a price or membership. | Approved (Luke, 2026-11-20) |
| Your name. Your bookings. All in one place. | Talent line, with "Let work find you" | Approved (Luke, 2026-11-30) |
| Founded by a model. | Proof point, both sides | Approved (Luke, 2026-11-23) |
| Post a brief. Embr ranks who fits. You choose. | Brand how-it-works | Recommended; describes the product as built |
| Book today. Pay in 30 days. A pay-later charge applies. | Pay-later line | Gated (section 5) |
| No Embr fee on your first booking. | Founding brand invite | Gated (section 5) |

**Brand copy (short):** Distinctive faces. Independent talent. Booked directly. Post a brief, see who fits, make the offer.

**Brand copy (long):** Embr is a booking board of unsigned models and other professionals, starting in Manchester. Post one brief with every role for your shoot. Embr ranks the talent who fit, and you choose who gets an offer. The agreement, the deposit and the usage sit in one place, and you see the fee before you book. *(Fee and deposit wording [LUKE OK].)*

**Founding brand invite (pilot only):** You're one of the first brands on Embr in Manchester. There's no Embr fee on your first booking. *(Gated: section 5.)*

**Talent copy (short):** Unsigned, not unseen. Let work find you. Your name. Your bookings. All in one place.

**Talent copy (long):** Embr is built for unsigned professionals: models, make-up artists, hair stylists, nail technicians and more. Make one profile for every role you do. When a brand books you, the offer, the agreement, the usage, the travel and the pay are in one place. Got an enquiry on Instagram? Send your Embr booking link and it becomes a proper booking.

**Boilerplate (press drafts only):** Embr is a UK booking app where independent brands book unsigned models and other professionals directly. Brands post a brief, Embr ranks the talent who fit, and the brand chooses who to book. Embr is founded by a model and is running an invite-only pilot in Manchester. *(Needs incorporation for trading details, and the pilot open.)*

---

## 5. Money lines: exact wording and what clears them

These stay accurate to how the app and the decisions work. None goes public until its gate clears.

| Claim | Wording | Basis | Gate |
|---|---|---|---|
| Brand fee | Copy says "One fee, shown before you book." It doesn't quote 10%. | Decision (Luke, 2026-11-30): 10% flat | App changed to 10% flat (D20). Quoting "10%" is possible later, after an R6 check, now that it's one number. |
| Founding brands' first booking | "No Embr fee on your first booking." Always add "for founding pilot brands" where the offer is explained. Never "free booking": the brand still pays the talent's fee (R6, 3.23 to 3.24). | Decision (Luke, 2026-11-30) | App change (D20); end date of the founding offer set |
| Pay later | "Book today. Pay in 30 days. A pay-later charge applies." The charge is shown wherever pay later is offered, and its amount is shown before the brand chooses it. Never "interest-free" or "free credit". | Decisions (Luke, 2026-11-29 and 2026-11-30); r7b-billie.md | D5 built and tested; Billie account live (likely needs incorporation, r7b section 4); charge amount set; wording checked against CAP's delayed-payment guidance and the surcharge question (R6; r7b) |
| Talent pay | "Paid on completion" or "paid after sign-off". Never "instantly". | decisions.md; R6, section 4 | Payout timing measured on real test bookings |
| Talent fee kept | Held out of copy. Luke removed the welcome-screen fee line, not reworded *(Decision (Luke, 2026-11-26))*. If it ever returns, R6's wording: "Talent keep 100% of their session fee. Brands pay the Embr fee." | decisions.md; R6 | Luke asks for it back |
| Deposit and sign-off | "A 50% deposit held through Stripe. The balance on completion. Signed off automatically 72 hours after wrap, unless a problem is reported." | decisions.md; src/views/brand.js | Five test bookings pass (B4 task); live payments |
| ID check | "18+ only" now; "with an ID check" once live mode runs it | decisions.md; CHANGELOG 2026-11-25 | Live-mode ID checks |
| Talent cost during the pilot | Never use the word "free" in public copy (Decision (Luke, 2026-11-30, card 8)). Say "No membership fee during the pilot. We'll tell you well before anything changes." | decisions.md; R6, 3.23 to 3.24 | [LUKE OK] Luke confirms what happens after the pilot |

---

## 6. Words to use and avoid

| Use | Avoid, and why |
|---|---|
| booked, bookings, your bookings | find work, get work, jobs for you, apply, browse jobs (agency reading, hard rule 2) |
| brands make offers | talent pitch or message brands (they can't, decisions.md) |
| Embr ranks talent against the brief | we match you, we put you forward, we represent (agency reading) |
| professional, distinctive, independent, unsigned (as a status) | ordinary, common, everyday, real people, relatable, amateur, "the unsigned" as a noun, "faces that look like your customers" (rejected by Luke, 2026-11-24) |
| board, profile, booking page | roster, "our talent", "our models" (sounds like representation) |
| pay in 30 days, with the charge shown | "book now, pay later" in public copy without the charge; interest-free; free credit (Luke, 2026-11-30; CAP delayed-payment guidance) |
| deposit held through Stripe | escrow, guaranteed pay |
| paid on completion, paid after sign-off | instantly (payout timing unverified) |
| one fee, shown before you book | free, no fees, zero fees, 0% (R6 3.23 to 3.26; Luke removed fee claims, 2026-11-26) |
| role names first (model, make-up artist, nail technician), "professionals" as the umbrella word, "talent" for brand-facing and in-app use | crew (never, Luke, 2026-11-24); "creatives" as an umbrella word (stylists and nail technicians don't use it, R10; Decision (Luke, 2026-11-30)) |
| independent, unsigned, new faces | better than an agency, cheaper, Burn Agency Fees, any competitor name (CAP 3.41; decisions.md) |
| crew | never (Luke, 2026-11-24) |

---

## 7. Objections and answers (1:1 conversations and FAQ drafts)

| Objection | Answer |
|---|---|
| Talent: "How do I get booked?" | "Brands search the board and post briefs. Embr ranks profiles against each brief, and brands send offers. Keep your profile full and your dates up to date." No promise of bookings. |
| Talent: "What does it cost?" | "There's no membership fee for founding professionals during the pilot. We'll tell you well before anything changes." [LUKE OK] |
| Talent: "Is it safe?" | "Everyone is 18+ and ID-checked, every booking has a written agreement, and the brand pays a deposit before the shoot." (ID and deposit wording gated, section 5.) |
| Talent: "I already get enquiries on Instagram." | "Keep them. Send your Embr booking link and the enquiry becomes a proper booking with agreed terms and a deposit." |
| Brand: "We pay suppliers on 30 days." | Until D5 is built: "We're building that now. Today it's a 50% deposit and the balance on completion." Once live: "Choose pay later and pay in 30 days. There's a pay-later charge, shown before you choose it." |
| Brand: "What does it cost?" | "A booking fee on top of the talent's fee, shown before you book. As a founding brand, your first booking has no Embr fee." |
| Brand: "Why not just DM models?" | "You can. Embr puts the agreement, deposit and usage in one place and shows you who fits your brief." |
| Anyone: "Is Embr an agency?" | "No. Embr is a booking app. Brands choose who to book, and Embr doesn't represent anyone." (Legal-adjacent; keep it this short. The app's agreement already says "Embr is not an agency.") |

---

## 8. Three checks for any new line

1. **Agency test:** could a reader think Embr gets talent work, puts them forward, or that talent can apply? Rewrite.
2. **Source test:** is every fact in decisions.md, the CHANGELOG, the code or a dated research brief? If not, cut it or mark "unverified: needs measuring".
3. **Respect test:** would an unsigned model feel proud reading it, and does it avoid making anyone else look worse? If not, rewrite.

---

## 9. What to call the people on Embr

Decided 2026-11-30 *(Decision (Luke, 2026-11-30, decision card 9); research in `docs/research/r10-people-word.md`)*:

- **Role names first.** Model, make-up artist, nail technician, hair stylist, stylist, photographer and so on, wherever a line names who is bookable.
- **"Professionals"** is the umbrella word where one word is needed in talent-facing copy. R10 found it on NHBF, BABTAC, bookingagency.io, Project Casting and Fresha. "Professional" could read as a credential claim, so check it with CAP before public use (R10).
- **"Talent"** stays for brand-facing copy and in-app use (the brand hook, the product, the sign-up screens).
- **Never "crew".** Avoid "creatives" as the umbrella word.

The sign-up button ("I'm talent") is in-app wording and stays as it is. Its final wording is still open. R10 recommends asking "What do you do?" and showing role names. Test the wording in the founding-talent conversations and the brand interviews (Luke contacts them; no outreach made here).

---

## Sources and claims to check

- `docs/decisions.md` (read 2026-11-30): campaign lines, agency position, deposit, sign-off, 48-hour cancellation, multi-role, options, pay later and Billie, welcome-screen fee line removed, founding talent free.
- Luke's answers in the project thread, 2026-11-30: questions 1 to 9 above.
- `docs/dev/CHANGELOG.md` (read 2026-11-30): ID checks (2026-11-25), several roles per brief and options (2026-11-26), welcome screen drops the fee line (2026-11-26).
- `src/ui.js` `CATS` (ten roles) and `src/views/brand.js` agreement text (read 2026-11-30).
- `docs/research/r6-cap-code-checklist.md` (CAP 3.7, 3.23 to 3.26, 3.41, delayed-payment guidance, section 6 on Luke's Instagram) and `docs/research/r7b-billie.md` (Pay in 30, seller paid up front, 3.5% + 25p via Stripe, incorporation likely needed).
- Campaign plan (provisional), https://claude.ai/artifact/CzJgtfXvCefoRdZ3AnNKHC (read 2026-11-23): segments, E4 founder experiment, never "escrow".
- Superseded drafts: this branch's 2026-11-24 version, and main's 2026-11-29 version (its R6 rules and 2026-11-26 product facts are carried over here).

Still for Luke before public use: the B4 deposit and sign-off wording, the founding-brand offer's end date, what happens to talent after the free pilot, and the pay-later wording once the charge is set.
