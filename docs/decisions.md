# Embr decisions

Locked decisions from Luke. Change one only when Luke says so, and record the date. Cite these as "Decision (Luke, date)".

## Company and team
- Embr is not incorporated yet. Incorporation is the first company step. (2026-11-18)
- The team is Luke and Claude. Claude drafts, researches, designs and builds. Luke sends, posts, calls and tests. (2026-11-23)
- Zero cash budget: be creative. The only accepted costs are incorporation and a domain, and each still needs approval. (2026-11-23)
- No estimated figures. Research and cite everything, and list what can't be sourced as something to measure. (2026-11-18)
- Ask Luke before every external action for now. Autonomy grows as trust is built. (2026-11-23)

## Agency position (2026-11-20)
- Avoid Embr being an employment agency.
- Talent cannot apply for jobs or message brands about jobs. Brands search the board, and Embr ranks talent against the brief.
- Embr keeps brand-side matching and closes the booking.
- No commission on talent ("0% of your earnings"). A paid talent subscription is kept for tools and premium features, not for getting work. The paid membership comes only after brands book and a specialist opinion is obtained.
- The defence leans on Equity v Talent Systems (Spotlight, 2025). A specialist legal opinion is still recommended before talent are charged.
- No separate availability check (Decision, Luke, 2026-12-02): talent already block out the dates they can't do, and a brief's ranked matches only include people free on its dates, so brands go straight from the matches to an offer. The "Check availability" step below was built (D19) and then removed (migration 20261202000004_remove_availability_checks.sql). Talent still cannot apply, browse briefs or message brands.
- SUPERSEDED 2026-12-02 by the line above. Brand-asked availability checks (Decision, Luke, 2026-11-30): a brand can tap "Check availability" on its top-ranked matches for a brief. Each talent gets an anonymised card and answers "I'm free" or "Not this time", with no penalty for declining. Talent still cannot apply, flag interest unprompted, browse briefs or message brands. Luke rejected a view-only "Demand view" ("window shopping") and unprompted interest signals (spam risk). Research: docs/research/r8-talent-brief-visibility.md and r9-talent-interest-signals.md. The Spotlight ruling is under appeal (Equity got permission in Nov 2025), so specialist advice matters more.
- Talent are 18+ only.

## Product and money
- Brands pay a 50% deposit, held through Stripe, and the balance on completion. There is no reduced deposit for repeat brands.
- **Book now, pay later** is one of the biggest brand features. Brands book on their traditional invoicing cycles, and creatives are paid instantly on completion. It would be delivered through a plugged-in B2B "Klarna-style" pay-later partner, not by Embr lending its own money. (Luke, 2026-11-17, confirmed 2026-11-23.) It is not built in the pilot yet (R7, D5). Luke chose to approach Billie as the partner (Luke, 2026-11-29); brands who choose pay later pay a pay-later charge to cover the fee, so paying now stays cheaper (Luke, 2026-11-30; amount and wording not set, r7b).
- Brand fee: **10% flat on every booking, including booking-link bookings.** The repeat tiers (7% from the 2nd, 5% from the 5th) and the 5% booking-link rate are scrapped. Talent get 100% of the fee. Decision (Luke, 2026-11-30). Built in D20 (PR 51); live on the test site once migration 20261130000001 is pushed (D19). The separate pay-later charge for Billie is not part of this fee.
- Founding pilot brands pay no Embr fee on their first booking (pilot only). Decision (Luke, 2026-11-30). Copy says "No Embr fee on your first booking", never "free booking".
- Automatic sign-off 72 hours after wrap. Free cancellation until 48 hours before the shoot day begins (was 7 days; Luke asked for 48 or 72 hours, 2026-11-26). After that, talent get 50% of the session fee. Draft: in BPP question list (booking agreement v3, question 14).
- Usage applies only if the talent makes the final cut.
- Pay later stays the lead brand message, and the pay-later charge is shown wherever pay later is offered. Decision (Luke, 2026-11-30).
- Booking link and Book-me page (`/@name`) move Instagram enquiries onto Embr.
- Multi-role profiles: talent pick every role they do, each role has a portfolio section, and the profile goes live only when every section is filled. (2026-11-23)
- The Model role needs full comp-card measurements. (2026-11-23)
- Staff use a separate desktop admin site at `/admin`, not the app. (2026-11-23)
- Jobs/briefs stay in the brand's main navigation. The app must feel premium and keep the independent, new-faces feel.
- It is a web app (PWA) first. No app-store build yet.

## Campaign
- "Unsigned, not unseen" is the campaign platform. (2026-11-23)
- "Let work find you" is the talent line. (2026-11-20)
- "Burn Agency Fees" is not a headline.
- "Founded by a model" can be used in campaign copy. (2026-11-23)
- Invite-only, brand-led pilot in Manchester first. No public teaser until the app can take a real paid booking. (2026-11-23)
- Founding talent are free during the pilot.
- "Founded by a model" is approved for use. (2026-11-23, recorded from project memory on 2026-11-29)
- Brand hook: "Distinctive faces. Independent talent. Booked directly." Talent line beside "Let work find you": "Your name. Your bookings. All in one place." No promise line: "Unsigned, not unseen." stands alone. Decision (Luke, 2026-11-30).
- Luke fronts the campaign on camera as the founder; the founder-versus-product mix follows experiment E4. Decision (Luke, 2026-11-30).
- The umbrella word for people on Embr (talent, creatives or other) is on hold: Luke doesn't think stylists or nail technicians would use either. Research first (R10). Never "crew". (Luke, 2026-11-24 and 2026-11-30)
- Still open: pilot city confirmation.

## Workspace (2026-11-23)
- The code lives in a private GitHub repo, with Luke's Mac folder `Documents/EMBR` as the local copy.
- The pilot app is the repo root. The prototypes are archived.
- Use whichever tools are most token-, time- and cost-efficient, and use all connected plugins (Mobbin, Canva and others) to make the best app and company.

## Legal review (2026-11-24)
- Booking agreement review: Luke chose the BPP Legal Advice Clinic for Enterprise (free, online). Decision (Luke, 2026-11-24). Luke submits the enquiry himself; route and draft in docs/research/r3-agreement-review-shortlist.md and docs/dev/bpp-enquiry-draft.md. Don't approach other advisers on the same matter while BPP is considering it.

## Autonomy (2026-11-24)
- Agents may push branches, open and merge their own PRs once CI is green, and change the pilot's test setup (Supabase test project, Stripe sandbox) without asking. Public deploys, publishing, contacting people, spending, credentials and live money still need Luke. Decision (Luke, 2026-11-24).

## Payout account losses (2026-11-25)

- Talent payout accounts are Stripe Accounts v2 recipients. Stripe only accepts Embr (the platform) as losses collector for this kind of account (Stripe API error, 2026-11-25), so Embr carries negative balances on talent accounts, as it already carries chargebacks on its own charges under separate charges and transfers. Needs Embr's Connect platform profile finished in Stripe.

## Usage fee when talent are cut from the edit (2026-11-26)

- No "no usage fee if the talent doesn't make the final cut" rule for now. It only applies to commercials where talent miss the final cut, and Embr isn't for productions that size at first. The usage fee stays charged with the booking. Decision (Luke, 2026-11-26).

## Pilot money and copy (2026-11-26)
- Incorporation and domain: Luke pays when he is ready. Until then Embr keeps running as a pilot; don't ask about this spend again. Decision (Luke, 2026-11-26).
- The welcome screen carries no fee claim ("Embr takes 0% of your fee" removed, not reworded). Decision (Luke, 2026-11-26).

## Brand snag list 2 (2026-11-26)
Luke asked for these on 2026-11-26; Claude made the detailed calls with evidence in docs/dev/brand-snags-2.md.
- Options: brands option up to 3 talent per spot on each role, ranked. If option 1 declines or doesn't answer in time, Embr asks the brand whether to offer option 2. Nothing advances on its own. Talent see "Optioned", never their number, until an offer is made or they are released. Decision (Luke, 2026-11-26). Answer window 24 hours by default (12 or 48 selectable), following published UK agency terms.
- A brief can hold several roles, each with its own head count, days, day-rate range, usage fee, travel and casting. Decision (Luke, 2026-11-26).
- Day rate on briefs is a range, with an optional "only show talent within this price range" box. Decision (Luke, 2026-11-26).
- Travel wording: "Local talent only" or "Travel paid for non-local talent". Decision (Luke, 2026-11-26).
- ~~Booking-link 5% applies only when the brand had not already found that talent on Embr.~~ Superseded 2026-11-30: booking links are a flat 10% like every booking (see Product and money).
- Gender: optional on talent profiles; briefs set "Casting" per role, default Any (Equality Act 2010 Sch 9 para 1). Talent who don't state it are never filtered out.


## Roster bookings (2026-11-30)

- No roster discount: brands pay the same brand fee however many people they book for a shoot. Big shoots are sold on convenience (one brief, one roster, one shoot thread), and marketing copy quotes no fee numbers. Revisit only if pilot data shows brands booking part of a team off Embr. Decision (Luke, 2026-11-30, choosing the marketer's recommendation over 7.5% for 3+ people and 5% for 6+). Reasoning and Stripe cost figures: https://claude.ai/artifact/ALQdu6d9TobsSypc6TLENT

## Morning brief answers (2026-11-30)

- Brand fee migration: push the flat 10% fee migration (20261130000001_brand_fee.sql) to the test Supabase project with --yes, and redeploy the test site. Decision (Luke, 2026-11-30, decision card 1, 14:40 UTC).
- Brand-facing line approved: "Talent can see how many brands viewed or saved their profile, never which brand." It stays on the talent Today screen and goes into the privacy notice draft for BPP. Decision (Luke, 2026-11-30, decision card 6).
- "Free" stays out of all public copy, and talent may share their own booking page. Decision (Luke, 2026-11-30, decision card 8).
- People word: role names first (model, make-up artist, nail technician and so on), with "professionals" as the umbrella word and "talent" kept for brand-facing and in-app use. Never "crew". Decision (Luke, 2026-11-30, decision card 9; research docs/research/r10-people-word.md).
- Shoot thread offers: if a brand offers the talent's advertised day rate or more, the talent cannot request a change. If the brand offers less than the advertised day rate, the talent can send a change request or a custom offer. Decision (Luke, 2026-11-30, answering card 7 in words). This touches the not-an-agency position, so it is on the BPP review list.
- Landing draft fee lines approved (Luke, 2026-12-01, card 6): "One fee, shown before you book"; "No Embr fee on your first booking, for founding pilot brands" (still needs D20 and an end date); "Book today. Pay in 30 days. A pay-later charge applies." (still gated until pay later is built). The deposit, sign-off, payment and cost FAQ lines are not covered and stay marked [LUKE OK].
- ~~Shoot checkout: the single combined shoot payment and the cancellation and protection wording wait for the BPP review. Until then, one deposit per person and the draft wording stays marked. Decision (Luke, 2026-12-01, card 7).~~ Superseded the same day by brand snag list 3 (below): the combined deposit is built in the test app; the wording stays a draft for BPP.

## Brand snag list 3 (2026-12-01)
Luke asked for these on 2026-12-01 at 18:08 UTC; Claude made the detailed calls with evidence in docs/dev/brand-snags-3.md.
- Booking agreement: remove section 9 "Booking through Embr" (the 12-month clause): "not necessary, will be too difficult to enforce". Agreement v4. Decision (Luke, 2026-12-01).
- Group bookings: the brand pays one 50% deposit payment for everyone on a group booking, but Embr treats each person's final payment separately, so a problem with one person (not turning up for a day, substantially late, not as advertised) doesn't hold up the others. Decision (Luke, 2026-12-01). Wording is a draft for BPP (agreement question 15).
- Naming: "Solo booking" (one person) and "Group booking" (several people for one shoot) replace "Shoots"/"Shoot roster"; "Jobs" are called "Briefs". Decision (Luke, 2026-12-01, asked for Mobbin-backed names; Claude chose them from Fresha and Booking.com patterns).
- One Bookings section for brands holds bookings, briefs and group bookings (Upcoming / Briefs / Past). Decision (Luke, 2026-12-01).
- Brands have a logo (display picture) in Account. Decision (Luke, 2026-12-01).
- No Messages tab for brands: messages live on each booking and group booking. Decision (Luke, 2026-12-01). Talent keep their Messages tab (Luke's list was brand-side only).

## Private reviews (2026-12-02)

- Build private star reviews now. Brands rate after sign-off; talent never see stars; ratings only feed ranking. Decision (Luke, 2026-12-02). Built as three 1-5 ratings (punctuality, communication, "as on their profile") plus an optional private note to Embr, once per completed booking. Ranking threshold and weight (3 reviews; a nudge of round((average - 3) x 2), at most 4 either way, on the portfolio-depth tie-breaker) were Claude's call in the build, documented in migration 20261202000003_private_reviews.sql; Luke can change them. This supersedes the earlier card note that a public star rating would show once real reviews exist: stars are never shown to brands or talent.

## Brand invite links (2026-12-02)

- Brands can send a link to someone they've seen (on Instagram, say) who isn't on Embr yet, to add them to a brief or booking that's already on Embr. Decision (Luke, 2026-12-02). The person joins as a professional through the link, finishes the ID check and payouts, and answers the brand's offer. Embr never contacts outside people: the brand copies or shares the link itself. One link, one person; it closes when used, withdrawn, the brief closes or the shoot date passes. Talent still can't browse, apply or flag interest, and the brand books and pays through Embr at the usual fee. These details were Claude's calls in the build (docs/dev/brand-invite-links.md); Luke can change them.

## Landing page (2026-12-02)

- Keep the embronline.co.uk landing page a private preview for now: not deployed to the domain, and the invite form collects no emails. Decision (Luke, 2026-12-02, morning brief card 2). Ask again when the pilot is close to opening.
- Landing draft payment lines approved (Luke, 2026-12-02): brand line "Every booking in writing. Rate, dates and usage agreed before the shoot."; step 3 kept as written; FAQ "How does payment work?" is "Book with a 50% deposit. Pay the rest when it's done. Sign-off is automatic 72 hours after the shoot (unless a problem is reported), then the professional is paid." Still not public until the test bookings pass and live payments run.

## Morning brief and Billie (2026-12-10)

- Morning brief cadence: a full brief every Monday, plus a brief on any other day when something changes (new work, mail that needs Luke, a decision). Quiet days send nothing. Decision (Luke, 2026-12-10, brief card 2).
- Billie: chase through Billie's "Book a demo" form, because the 1 December partner form got no reply. Claude writes the wording, and Luke submits it himself. Decision (Luke, 2026-12-10, brief card 1).
