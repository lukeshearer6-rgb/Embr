# Embr workflow state

This file is the single source of truth for what's happening. Every session reads it first and updates it before stopping. The dashboard (`docs/dashboard.html`) is generated from it with `npm run dashboard`, so keep the table layout exactly as it is.

Statuses: `todo`, `doing`, `blocked`, `needs-approval`, `done`. Agents: `researcher`, `developer`, `app-builder`, `marketer`, `luke`, `orchestrator`.

Last updated: 2026-12-02

## Current focus

Get the pilot online in Stripe test mode, run five full test bookings, then open the invite-only Manchester pilot.

## Agents now

| Agent | Working on | Status |
|---|---|---|
| researcher | No unblocked research task | idle |
| developer | No unblocked task (D2, D3, D5 waiting) | blocked |
| app-builder | B5 Release checklist (tick as work lands) | doing |
| marketer | No unblocked marketing task | idle |

## Waiting on Luke

| ID | What Luke needs to do | Why |
|---|---|---|
| B9 | Answer the open items in the legal drafts (docs/legal/): data retention periods, the support contact address and reply time, whether the photo bucket stays public, how accounts get deleted, what brands may do with a talent's phone number, and whether the ICO fee is deferred with incorporation | Legal and privacy choices are Luke's, then BPP reviews |
| B2 | Create Supabase, Stripe (test mode), Resend and Cloudflare accounts (docs/builds/SETUP.md). Supabase signed up 2026-11-24; Stripe CLI installed on Luke's Mac (~/Documents/EMBR/tools/stripe-cli), login pending | Only Luke can sign up and hold the passwords |
| D6 | Add the talent agency-status declaration to the BPP review (docs/dev/agency-declaration.md, draft wording live in the test app only) | Legal wording needs the solicitor before real talent sign up |
| D16 | Add booking agreement v2 (plain-English usage, typed-name signing; docs/dev/booking-agreement.md, 13 questions) to the BPP review, and call the next final round when ready (PR held) | Legal wording and shipping are Luke's calls |
| D18 | Add booking agreement v3 question 14 (48-hour cancellation, docs/dev/booking-agreement.md) to the BPP review | Legal wording is Luke's call |
| R7 | Book now, pay later: Luke chose to approach Billie (2026-11-29). Review docs/research/r7b-billie.md, approve or edit the Billie enquiry draft (in the project thread) and send it yourself via Billie's "Book a demo" form. Fee payer decided 2026-11-30: brands pay a pay-later charge (r7b option B). Hokodo has closed, so it is off the shortlist | Contacting Billie and fee choices are Luke's calls |
| M2 | Review the invite drafts (marketing/posts/invites-draft.md) against positioning pack v3 (brand hook, 10% flat fee, founding-brand first booking with no Embr fee), then send them yourself | Sending is Luke's to do |
| R8 | (Answered 2026-11-30: availability checks only, D19) Decide how much of the live briefs talent see (docs/research/r8-talent-brief-visibility.md): keep as is, free anonymised Demand view with no apply (recommended), or a full job board | Agency position and talent-facing product are Luke's calls; specialist opinion still needed before talent pay |
| D4 | Send the enquiry to BPP's free online business clinic (draft: docs/dev/bpp-enquiry-draft.md; agreement v4 questions 15 (one payment for a group's deposits) and 16 (12-month clause removed) added 2026-12-01; add the shoot-thread offers rule from 2026-11-30, the shoot checkout wording and whether one combined shoot payment is fine (Luke, 2026-12-01), where talent may counter below their advertised day rate; form linked in docs/research/r3-agreement-review-shortlist.md) | Contacting BPP is Luke's to do |
| M7 | (Answered 2026-12-02: keep it a private preview, no email collection) Ask again when the pilot is close to opening: deploy the landing page (preview https://claude.ai/artifact/1VgonJBkpc6x3ftCA9kb4R, files marketing/landing/site/) to embronline.co.uk, and decide whether the invite form collects emails (needs a GDPR/PECR check) | Going public and collecting emails are Luke's calls |

## Backlog

### Research

| ID | Task | Agent | Status | Verify by | Next action |
|---|---|---|---|---|---|
| R1 | Check Cloudflare Pages free-plan terms allow a commercial app | researcher | done | Every quote re-read on the live pages 2026-11-24; brief docs/research/r1-cloudflare-pages-free-plan.md | Unclear, leaning allowed; keep talent photos in Supabase Storage |
| R2 | Incorporation and domain: steps, official fees, cheapest compliant option | researcher | done | Figures re-read on gov.uk, ICO and Porkbun 2026-11-25; docs/research/r2-incorporation-and-domain.md | Deferred: Luke pays when ready; run as a pilot until then (Decision (Luke, 2026-11-26)). ICO tier 1 price conflicts (£52 vs £40) |
| R3 | Routes to a specialist agency-law opinion at zero or low cost (law clinics, pro bono, founder schemes) | researcher | done | Quotes re-read on live pages 2026-11-24; docs/research/r3-agreement-review-shortlist.md | Luke chooses who to contact |
| R4 | Competitor brief: UK platforms where brands book unsigned models and creatives | researcher | done | Claims re-read on each platform's live pages 2026-11-26; docs/research/r4-competitor-brief.md | Marketer reads it; no comparative claims in public copy without Luke |
| R5 | Brand interview kit: Manchester independent brand target list and interview script | researcher | done | 14 brands, Tier A Manchester links re-read on their own sites 2026-11-27; docs/research/r5-brand-interview-kit.md | Draft only; Luke chooses who to contact |
| R7 | Book now, pay later: how talent get paid at sign-off before the brand pays. Cover credit risk and who carries it, Embr's cash position (zero), UK B2B pay-later and invoice-finance partners (e.g. Kriya, Two) and their terms, fit with Stripe Connect, whether it's FCA-regulated, and partner fees and who absorbs them | researcher | done | Every quote re-read on Stripe, provider, FCA and legislation.gov.uk pages 2026-11-28; docs/research/r7-book-now-pay-later.md | Luke picks a partner to approach (Waiting on Luke) |
| R10 | What to call the people on Embr: the word each of the ten roles uses for itself (incl. hair stylists, nail technicians, stylists), how UK platforms for these freelancers address them, and what brands call who they book | researcher | done | Main quotes re-read on live pages 2026-11-30 (two corrected); docs/research/r10-people-word.md | Luke picks the word (recommendation: role names first, "professionals" fallback, "talent" brand-side) |
| R11 | Mobbin flow audit: compare all 19 Embr flows (sign-up, ID, payouts, search, availability, offers, group booking, checkout, agreement, usage, shoot day, sign-off, rates, brand account, briefs, tips) with top apps; prioritised improvements | researcher | done | 21 Mobbin searches 2026-12-02, every reference linked; Embr side read from code on main after PR 62; docs/research/r11-mobbin-flow-audit.md | Luke picks which improvements go into the next final UI round; decide whether offers expire (item 2) and whether to add private reviews (item 7) |
| R6 | CAP Code checklist for launch claims ("0% of your earnings", fee claims) | researcher | done | Rule numbers and quotes re-read on asa.org.uk 2026-11-25; docs/research/r6-cap-code-checklist.md | Marketer uses the checklist for M1-M5 |

### Development

| ID | Task | Agent | Status | Verify by | Next action |
|---|---|---|---|---|---|
| D0 | Restructure pilot into the workspace layout, add CI, dashboard and agent docs | orchestrator | done | db and e2e tests passed locally on 2026-11-23 | None |
| D1 | Check CI passes on the first GitHub push | developer | done | Run 45287047084 green on 2026-11-23 | None |
| D2 | Test server functions against real Supabase and Stripe test mode | developer | blocked | Test-mode payments, payouts and ID check work | Waits on B3 |
| D3 | Fix anything found in the five test bookings | developer | blocked | Tests added for each fix | Waits on B4 |
| D5 | Build book now, pay later at the balance step with the chosen partner | developer | blocked | Tests cover on-terms balance and instant talent payout | Waits on R7 and Luke's partner choice |
| D4 | Export the booking agreement text for solicitor review | developer | done | npm run test:agreement 9/9 passed 2026-11-24 (exact match to `_agreement`); docs/dev/booking-agreement.md | Luke picks a solicitor (Waiting on Luke) |
| D8 | Rebuild the brand board as a native phone screen (role pills, filter sheet, photo-first cards) from Mobbin research | developer | needs-approval | e2e 39 and db 77 passed 2026-11-25; docs/dev/board-mobile.md has Mobbin refs and before/after | Held for Luke's final UI round: merge the PR when he folds it in |
| D9 | Reusable mobile CreativeCard (swipeable photos, video tile, rating when real, Add to shoot) from Mobbin research, built on D8 | developer | needs-approval | e2e 40 and db 77 passed 2026-11-25; docs/dev/creative-card.md has Mobbin refs and before/after | Held for Luke's final UI round: merge after D8; needs `supabase db push` for the card media migration |
| D10 | Shoot Roster: group creatives under one shoot date and place, combined cost, missing-role prompts, send every offer at once (one offer per creative, payments unchanged), built on D9 | developer | needs-approval | e2e 41 and db 77 passed 2026-11-25; docs/dev/shoot-roster.md has Mobbin refs and before/after | Held for Luke's final UI round: merge after D9. A single combined payment would need new payment work (not built) |
| D11 | Rates and availability editor (full/half-day packages, blocked date ranges) and brand-facing creative detail screen with sticky "Add to shoot" bar, built on D10 | developer | needs-approval | db 82 and e2e 43 passed 2026-11-25; docs/dev/rates-and-detail.md has Mobbin refs and before/after | Held for Luke's final UI round: merge after D10, then `supabase db push` for 20261125000007_rate_packages.sql. Optional later: bookings.package column so half days are labelled on the booking screen |
| D13 | Shoot Day Hub: confirmed roster, call times, map directions, group chat, post-shoot tracker over the existing wrap and sign-off, built on the Shoot Thread PR | developer | needs-approval | e2e 45 and db 94 passed 2026-11-25; docs/dev/shoot-day-hub.md has Mobbin refs and before/after | Held for Luke's final UI round: merge after the Shoot Thread PR. No migration. Deliverables and reviews need new tables (listed in the doc) |
| D14 | Phone polish: one type scale, card padding, safe areas and 48px targets across PRs 27-33; skeleton loaders for the board and creative profile; empty states for no results, an empty Shoot Roster and a new creator profile | developer | needs-approval | e2e 46, db 94, payments 11 passed 2026-11-25; docs/dev/mobile-polish.md has Mobbin refs and before/after | Held for Luke's final UI round: merge after the Shoot Day Hub PR. No migration. Tab bar restructure and the phone dialog grabber left for Luke's call |
| D16 | Booking contract v2: plain-English usage chips (brand offer, roster, booking links), hours a day, talent Review and sign with typed name, signed record and saved copy | developer | needs-approval | db 101, e2e 49, agreement 9/9 passed 2026-11-26 | Luke adds it to the BPP review; ships with the next final round |
| D17 | Brand snag list: several usages with custom months, separate usage fee on briefs and shoots, per-day booking on multi-day shoots, several skills per booking, date ranges, talent phone shown to brands after confirmation (built on D16) | developer | done | db 108, e2e 57, agreement 9, payments 11 passed 2026-11-26; merged in PR 41; migrations 000001 and 000002 pushed and embr-pilot.pages.dev serving the new build (200) 2026-11-26 12:40 UK, Luke's go; docs/dev/brand-snags.md | Run the test ID checks on the live build when that thread finishes |
| D18 | Brand snag list 2: options (3 per spot, brand chooses the next), several roles per brief, day-rate ranges with in-range box, editable briefs, casting/gender, 48-hour cancellation (agreement v3), link-fee rule, Shoots tab and job roster button | developer | done | db 125, e2e 64, payments 12, agreement 9, office 13 passed 2026-11-26; merged in PR 43; migration 20261126000003 pushed and embr-pilot.pages.dev serving the new build (200, new brand script checked) 2026-11-26 16:30 UK, Luke's go; docs/dev/brand-snags-2.md | Luke adds agreement v3 question 14 to the BPP review |
| D20 | Brand fee 10% flat on every booking (incl. booking links) and no Embr fee on a founding pilot brand's first booking: quote function (new migration 20261130000001_brand_fee.sql), UI text, tests, CHANGELOG | developer | done | db 129, e2e 64, payments 13 pass locally and in CI (PR 51) | Luke says the words for the db push (D19), then deploy the site |
| D21 | Apply the people word in the app: talent sign-up says "I'm a professional" and "Create professional account"; talent-facing 18+ and membership lines say "professionals"; brand and admin keep "talent" | developer | done | db 129 and e2e 65 passed 2026-12-01; CHANGELOG entry | Merged to main; reaches the test site with the next deploy Luke calls |
| D23 | Brand snag list 3: remove the 12-month clause (agreement v4), one deposit payment for a group booking with each person settled separately, Solo/Group booking names, one brand Bookings tab (Upcoming / Briefs / Past), brand logo, no brand Messages tab | developer | done | db 132, e2e 67, payments 17, agreement 9 passed locally 2026-12-01; docs/dev/brand-snags-3.md | Luke runs the db push for 20261201000001_brand_snags_3.sql, then deploy the functions and the site; agreement questions 15 and 16 go to BPP |
| D24 | Less explaining: first-time tips that show once per person (saved on the phone and the sign-in, no migration), "How usage works" info sheet, cut or shortened explainer copy on brand and talent screens; legal and payment wording kept inline | developer | done | db 132 and e2e 69 passed locally 2026-12-01; docs/dev/first-time-tips.md has Mobbin refs | Reaches the test site with the next site deploy (no db push, no function deploy) |
| D25 | Atelier premium redesign of the app and landing page: one design system (Bodoni Moda + Archivo, white/stone/ink, rare orange, black pills, photo-first), DESIGN_RULES section 6 | developer | done | Luke said go 2026-12-02; PR 62 restyles the app and the landing page (PR 61 folded in); all suites pass, see CHANGELOG | Deploy to the test site and the landing page only on Luke's words |
| D26 | Mobbin flow improvements from R11, round 1 of 3 (approved by Luke 2026-12-02): code sign-in digit boxes with spam hint and resend countdown (item 5), ID check intro and calm "We'll let you know" state (item 6), payouts card and earnings list (item 4), exact sign-off deadline with Report a problem beside Sign off and pay (item 3), pinned "Needs your signature" bar and group signed count (item 8). UI only, no migration. Round 2: usage cards (item 9), shoot day Getting there and change deadline (10), upcoming unavailable dates with Edit (11), brand Get set up card (12), numbered tips and Show tips again (13), group total bar (14), square logo crop. Round 3: brand-asked availability checks (item 1, D19; migration 20261202000001_availability_checks.sql), "Offer sent" sheet (item 2), and an optional, droppable 48-hour offer reply window (separate commit). Round 4: private star ratings after sign-off (item 7, Decision (Luke, 2026-12-02); migration 20261202000003_private_reviews.sql; brand-only sheet and "Rate" row, staff read-only ratings, ranking nudge from 3 reviews, public card star path removed) | developer | doing | Round 1: db 132, e2e 75; round 2: db 132, e2e 83 (8 new), payments 17, agreement 9 passed locally 2026-12-02; round 3: db 141, e2e 90, payments 17, agreement 9 (before the expiry commit); with the expiry commit db 147, e2e 92; round 4: db 161, e2e 96, payments 17, agreement 9 passed locally 2026-12-02; commits on claude/project-thread-85ot7c, not pushed; screenshots /mnt/project-files/mobbin-round/ (round 4: rating-sheet-phone.png) | PR for Luke; he decides whether to keep the 48-hour expiry commit and can change the ratings threshold (3) and weight (±4) in `_review_nudge_for`; hosted migrations need his approval (app-builder, needs-approval) |
| D22 | Shoot thread offers rule: when a brand's offer is at or above the talent's advertised day rate, hide "Ask for a change"; below it, let the talent send a change request or a priced custom offer (enforced in the database, not only the app) | developer | todo | Decision (Luke, 2026-11-30); db and e2e tests for both cases; CHANGELOG | Builds into the held Shoot Thread PR; ships with the final round Luke calls; BPP to review the agency angle |
| D19 | REMOVED 2026-12-02 (Decision (Luke, 2026-12-02): talent already block out dates; matches only show people free on the brief's dates; migration 20261202000004 drops it). Was: Brand-asked availability checks: "Check availability" on a brief's top matches; talent get an anonymised card and answer I'm free / Not this time; replies marked in the brand's ranked list; talent still never read raw briefs (security-definer function, tests) | developer | done | Built in D26 round 3 (migration 20261202000001_availability_checks.sql): db 141 (9 new), e2e 90 passed locally 2026-12-02; commit on claude/project-thread-85ot7c, not pushed; screenshots /mnt/project-files/mobbin-round/check-more-sheet-phone.png and talent-availability-card-phone.png | Luke reviews in the round 3 PR; hosted db push of the migration needs Luke (app-builder, needs-approval) |
| D27 | Brand invite links: a brand sends a link with its offer to someone not on Embr (from a brief role or a solo/group booking); they join as a professional with no code and land on the offer; ID check and payouts before accepting; Embr sends nothing itself (Luke, 2026-12-02) | developer | done | db 163 and e2e 102 passed locally 2026-12-02; docs/dev/brand-invite-links.md has Mobbin refs; screenshots /mnt/project-files/invite-links/ | Luke runs the db push for 20261202000005_brand_invite_links.sql (after PR 66's 20261202000004), then deploy the site |

### App build

| ID | Task | Agent | Status | Verify by | Next action |
|---|---|---|---|---|---|
| B1 | Push the workspace to a private GitHub repo | app-builder | done | github.com/lukeshearer6-rgb/Embr main at 53aa598 | None |
| B2 | Luke creates Supabase, Stripe test, Resend and Cloudflare accounts | luke | todo | Values collected per SETUP.md | Luke follows docs/builds/SETUP.md steps 1–3 |
| B3 | Deploy database, functions and app in test mode | app-builder | blocked | Build log saved, admin site loads | Waits on B2; needs approval |
| B4 | Run five full test-mode bookings, including a cancellation and a refund | app-builder | blocked | Build log with each booking's result | Waits on B3 |
| B5 | Release checklist for opening the invite-only pilot | app-builder | doing | Every item ticked with evidence | docs/builds/release-checklist.md written 2026-11-26 (83 items, 12 evidenced, IDs and paths checked); tick items as B2, B3, B4 and B9 land |
| B9 | Write the pilot terms and privacy notice the sign-in screen already links to (src/views/auth.js line 48), plus a support route and incident routine. Must cover the talent phone number (D17): shared with a brand from the deposit until 14 days after the shoot, consent tick, how to remove it | researcher | done | Drafts in docs/legal/ (terms, privacy notice, support and breach routine); code cites spot-checked and ICO 72-hour rule re-read 2026-11-27 | Luke answers the open items (Waiting on Luke), then send to BPP with the agreement |
| B6 | Domain and Resend sender on the domain | app-builder | blocked | Test email arrives from the domain | Waits on R2 and spend approval |
| B7 | Stripe restricted key for ID-check date of birth (STRIPE_IDENTITY_KEY: "Identity Verification Results" + "Recent Detailed Verification Results", Read). Not offered in the test sandbox on 2026-11-25; until then passed checks go to admin People, "ID checks to confirm" | luke | blocked | A passed test ID check shows Verified 18+ without staff | Retry when Identity is activated for the account, before launch |
| B8 | Move payout account creation to Stripe Accounts v2 (POST /v2/core/accounts, recipient config, express dashboard). New Stripe platforms block v1 account creation unless "Accounts v1 support" is switched on (test sandbox: switched on 2026-11-25 as a stopgap). Check v1 account links, transfers, accounts.retrieve and account.updated still work for v2 accounts; every money change needs a test | developer | doing | payments tests pass with a v2-created account; live sandbox payout onboarding works with v1 support switched off | Code switched to v2 2026-11-25 (payments 11/11). Recipient accounts need losses_collector 'application', which Stripe only allows once the Connect platform profile is finished (Luke asked 2026-11-25 18:30); confirm transfers and account.updated on the first live-sandbox booking |

### Marketing

| ID | Task | Agent | Status | Verify by | Next action |
|---|---|---|---|---|---|
| M1 | Positioning pack: "Unsigned, not unseen" messaging for brands and talent | marketer | done | v3 2026-11-30 folds in Luke's 9 answers and replaces both earlier drafts; claims traced to decisions, CHANGELOG, code, R6 and r7b; banned-word scan 2026-11-30; marketing/positioning/positioning-pack.md | Copy waits on its gates (pack section 5) |
| M2 | Founding talent invite DMs and brand invite emails | marketer | done | Copy rules and sources checked 2026-11-29; marketing/posts/invites-draft.md | Drafts only; Luke OKs the marked lines and sends |
| M3 | Landing and waitlist copy (not public until B5) | marketer | done | Fee and terms claims matched to decisions 2026-11-30; marketing/landing/landing-copy-draft.md | Luke OKs the [LUKE OK] lines; not public until B5 |
| M4 | Instagram launch posts for Luke's account | marketer | done | 8 post drafts with Canva briefs; banned-word scan and decisions check 2026-12-02; marketing/posts/instagram-launch-draft.md | Held until a real paid booking works; Luke OKs [LUKE OK] lines and posts |
| M6 | Apply the people word to the positioning pack, invite drafts and landing draft | marketer | done | Wording checked against Decision (Luke, 2026-11-30) 2026-12-01; "free" removed from the pack's talent cost line | Drafts only |
| M5 | Zero-cash growth experiments with one metric each | marketer | done | No predicted results; claims checked against decisions and R6 2026-11-28; marketing/experiments/zero-cash-experiments.md | Luke confirms the copy points (Waiting on Luke) |

## Session log

- 2026-12-02 daily run: M4 Instagram launch post drafts (8 posts, held until a real paid booking works) done and checked; D22 left for the held shoot-thread work.
- 2026-12-02 developer: D27 brand invite links built (migration 20261202000005_brand_invite_links.sql, src/views/invite.js); db 163, e2e 102 passed locally.
- 2026-12-02 developer: D26 round 4 private star ratings (R11 item 7, Decision (Luke, 2026-12-02)) built and committed locally; migration 20261202000003_private_reviews.sql; db 161, e2e 96, payments 17, agreement 9 passed.
- 2026-12-02 developer: Check availability removed (Decision (Luke, 2026-12-02)): matches already only hold people free on the brief's dates. Migration 20261202000004_remove_availability_checks.sql, src/views/checks.js deleted; db 154, e2e 97 passed locally.
- 2026-12-02 developer: D26 round 3 expiry option (offers lapse after 48 hours, settings.offer_reply_hours) committed separately so it can be dropped; migration 20261202000002_offer_expiry.sql; db 147, e2e 92, payments 17, agreement 9 passed.
- 2026-12-02 developer: D26 round 3 (R11 items 1 and 2: availability checks D19, Offer sent sheet) built and committed locally; migration 20261202000001_availability_checks.sql; db 141, e2e 90, payments 17, agreement 9 passed.
- 2026-12-02 developer: D26 round 2 (R11 items 9-14, logo crop) built and committed locally; db 132, e2e 83, payments 17, agreement 9 passed; no migration.
- 2026-12-02 developer: D26 round 1 (R11 items 3, 4, 5, 6, 8) built and committed locally; db 132, e2e 75, payments 17, agreement 9 passed; no migration.
- 2026-12-02 orchestrator: R11 Mobbin flow audit done (docs/research/r11-mobbin-flow-audit.md, also a Claude Doc); 19 flows compared, 15 ranked improvements; no code changed.
- 2026-12-02 orchestrator: D25 Atelier redesign direction from Mobbin research (ZARA, Doji, Places, Apple Music, Fresha); preview published; DESIGN_RULES section 6 added; waiting on Luke's go.
- 2026-12-02 developer: D25 Luke said go; Atelier layer in src/style.css across every screen, landing page restyled and screenshots retaken; tests green; not deployed.
- 2026-12-02 marketer: M7 landing page for embronline.co.uk designed from Mobbin research (marketing/landing/mobbin-landing-research.md) with real app screens; e2e 69 checks pass on the screens' build; private preview published; deploy waits on Luke.
- 2026-12-01 developer: D24 first-time tips and usage info sheet built from Mobbin research (Medium, Headspace, Deliveroo, Trainline); explainer copy cut across brand and talent screens; db 132, e2e 69.
- 2026-12-01 developer: D23 brand snag list 3 built (agreement v4 without the 12-month clause, one group deposit payment with per-person balances and problems, Solo/Group naming from Mobbin, one brand Bookings tab, brand logo, brand Messages tab removed); all suites pass; db push waits on Luke.
- 2026-12-01 orchestrator: D19 live. Luke pushed the brand-fee migration from his Mac about 17:50 UK and the test site redeployed from main 30ed07d; flat 10% and the founding-brand first booking are live on the test site.
- 2026-12-01 orchestrator: Luke approved the landing draft fee lines (card 6); deposit and payment lines still marked. Shoot payment and checkout wording deferred to BPP (card 7; D8 closed, added to D4).
- 2026-12-01 daily run: D21 app copy (talent sign-up says "I'm a professional"; db 129, e2e 65 pass) and M6 marketing drafts updated to the people word; "free" removed from the pack.
- 2026-11-30 orchestrator: Luke set the shoot-thread offers rule (no change request at or above the advertised day rate, custom offer below it); D22 added, flagged for BPP.
- 2026-11-30 orchestrator: morning brief cards answered: fee push approved (handed to the fee thread), talent view-count line approved (D7 closed); "free" kept out of copy and talent may share their booking page (M5 closed); people word set to role names first (R10 closed, M6 and D21 added).
- 2026-11-30 daily run: R10 people-word research and M3 landing and waitlist copy done and checked; choices added to Waiting on Luke for the morning brief.
- 2026-11-30 developer: brand fee is now a flat 10% on every booking incl. booking links (Decision, Luke, 2026-11-30); migration 20261130000001, UI copy, tests plus no Embr fee on a founding brand's first booking (db 129, e2e 64, payments 13 pass). DB push waits on Luke (D19).
- 2026-11-30 marketer: positioning pack v3 with Luke's 9 answers (hook, talent line, no promise line, 10% flat fee, founding-brand first booking, pay later with charge shown, founder on camera; people word on hold as R10); D20 and R10 added.
- 2026-11-30 researcher: R9 talent interest signals deep research done (docs/research/r9-talent-interest-signals.md), recommends brand-asked checks then a scarce free weekly Keen flag; R8 talent brief visibility done (docs/research/r8-talent-brief-visibility.md); recommends a free anonymised "Demand view" with no apply; Luke's decision requested in thread.
- 2026-11-30 orchestrator: recorded Luke's choice that brands pay a pay-later charge for the Billie fee (r7b, decisions).
- 2026-11-30 orchestrator: R7b Billie brief (UK terms, Stripe fee, fee options, FCA points, Mondu and Two comparison, Hokodo closed) and enquiry draft for Luke; nothing sent.
- 2026-11-29 daily run: M1 positioning pack and M2 invite drafts done and checked; "Founded by a model" recorded in decisions; copy approvals added to Waiting on Luke.
- 2026-11-28 daily run: R7 book now, pay later brief (Billie, Kriya, Mondu, direct partners, FCA perimeter) and M5 zero-cash experiments done and checked; decisions added to Waiting on Luke.
- 2026-11-27 daily run: B9 legal drafts (pilot terms, privacy notice, breach routine) and R5 brand interview kit (14 Manchester brands) done and checked; open legal choices added to Waiting on Luke.
- 2026-11-26 developer: D18 deployed with Luke's go: 20261126000003 db push run from his Mac after his "yes, push the migration" (CLI needs --yes for agent runs), Pages deployed (two Cloudflare auth/504 retries), live site checked.

- 2026-11-26 developer: D18 brand snag list 2 built (options, multi-role briefs, ranges, edit brief, casting, 48h cancellation, link rule, Shoots tab); all suites pass; PR opened, live deploy waits for Luke.

- 2026-11-26 developer: D17 deployed with Luke's go (without waiting for ID checks): migrations 000001 and 000002 pushed to Supabase test, Pages deployed, live site checked.

- 2026-11-26 developer: D17 brand snag list (usage, usage fee, per-day booking, skills, date ranges, phone) on a branch built on D16; db 108, e2e 56; not merged, migrations not pushed.
- 2026-11-26 orchestrator: removed the welcome-screen fee line on Luke's word (e2e 47 passed); incorporation and domain spend deferred until Luke is ready.
- 2026-11-26 daily run: R4 competitor brief (claims re-read live) and B5 release checklist (83 items, 12 evidenced) done; new task B9 for the missing pilot terms and privacy notice; sign-in fee line flagged for Luke.
- 2026-11-26 orchestrator: final UI round shipped on Luke's go. PRs 27, 28, 29, 31, 32, 33, 34 merged with 35 (phone tab bar: Profile/Account in the bar, Today, Links, Jobs and Shortlist under More). Migrations 000006 to 000008 pushed to the pilot; Pages deployed from Luke's Mac (build 3915c7e, site returns 200 with the new assets). Tests: db 94, e2e 46, payments 11, agreement 9; CI green on every PR.
- 2026-11-26 developer: D16 booking contract v2 (plain-English usage, typed-name signing, saved copy) on a PR stacked on PR 34; research page published; db 101, e2e 49; not merged or deployed.
- 2026-11-25 developer: D14 phone polish (type, padding, safe areas, skeletons, empty states) on a PR stacked on the Shoot Day Hub PR (not merged); e2e 46.
- 2026-11-25 developer: D13 Shoot Day Hub on a PR stacked on the Shoot Thread PR (not merged); e2e 45, db 94; no database changes.
- 2026-11-25 developer: Shoot Thread built on a branch stacked on PR 31 (shoot brief, offer and change cards, message everyone, one shoot checkout over the existing per-booking deposits); db 94 and e2e 44 pass; three questions added to Waiting on Luke (D8); not merged or deployed.

Newest first. One line per session: date, agent, what happened.

- 2026-11-25 developer: D11 rates editor and creative detail screen on a PR stacked on D10 (not merged); db 82, e2e 43.
- 2026-11-25 developer: D10 Shoot Roster on a PR stacked on D9 (not merged); e2e 41, db 77.
- 2026-11-25 developer: D9 CreativeCard on a PR stacked on D8 (not merged); e2e 40, db 77.
- 2026-11-25 developer: D8 brand board rebuilt as a native phone screen on a PR (not merged; Luke wants all UI fixes in one final round); e2e 39, db 77.
- 2026-11-25 orchestrator: wrote DESIGN_RULES.md from Mobbin (Airbnb, Fiverr, Peerspace, Behance, Spotify; iOS) plus Apple and Android touch-target guidance; linked from CLAUDE.md and the developer, app-builder and marketer agents. Gaps in the current app listed in the file, app code unchanged.
- 2026-11-25 orchestrator: interface round 2 (black header and money blocks, photo-led board, orange needs-you block, motion) after Luke chose a mix of three Mobbin-backed directions; e2e 38 and db 77 passed.
- 2026-11-25 orchestrator: interface round 1 from Mobbin references (brief fit reasons, talent offer pay beside Accept, Today next step first); docs/dev/interface-redesign.md; e2e 38 and db 77 passed.
- 2026-11-25 daily run: R2 incorporation and domain brief and R6 CAP Code checklist done, every figure and rule re-read on the live pages; spend approval added to Waiting on Luke.
- 2026-11-25 marketer: talent engagement design written (docs/dev/talent-engagement.md; Mobbin studied, 6 features ranked, build spec for developer); no app code changed; Luke to review and hand to developer.
- 2026-11-24 orchestrator: pushed the daily run (PR #3, Luke approved); R3 shortlist done (MMU Business Law Cafe, BPP Enterprise Clinic, Law Society Find a Solicitor), quotes verified; PR #3 merged by Luke; R3 pushed.
- 2026-11-24 orchestrator: Luke loosened the approval gates (agents push and merge their own PRs, change test setup); CLAUDE.md and decisions updated; .claude/settings.json left for Luke.
- 2026-11-24 orchestrator: Luke chose BPP's free online business clinic for the agreement review; application route verified on BPP's pages, enquiry drafted; recorded in decisions.
- 2026-11-24 daily run: R1 Cloudflare terms brief (quotes verified) and D4 agreement export (test 9/9, added to CI) done; payment-safety PR #2 merged; push waiting on Luke (DR1).
- 2026-11-24 orchestrator: reviewed the Stripe integration; fixed lost webhooks, double balance charge/transfer after partial failure, staff sign-off double payment, over-broad Checkout fallback; added dispute/payout/deauthorized webhooks; tests/payments.test.mjs 6 checks pass, db 64 and e2e 32 pass. Branch claude/payment-safety committed locally, push waiting on Luke (B3).

- 2026-11-23 orchestrator: added the animated office view (docs/office.html, npm run office) driven by this file; 13 office checks pass; Luke approved push and pull request (2026-11-23).
- 2026-11-23 orchestrator: added book now, pay later to README and decisions (planned, not built); new tasks R7 and D5.
- 2026-11-23 orchestrator: pushed to github.com/lukeshearer6-rgb/Embr (Luke approved); CI tests green on first run.
- 2026-11-23 orchestrator: created the workspace (CLAUDE.md, four agents, decisions, backlog, CI, dashboard); pilot app moved to the repo root; local tests passed.
- 2026-12-02 morning brief: Luke kept the landing page a private preview (card 2), recorded in decisions.md; D27 Waiting row removed because Luke ran the db push and deploy for PR 66 and PR 67 at 04:06 UK.
- 2026-12-02: Luke approved the landing draft payment lines (new brand line, step 3 as written, three-step payment FAQ); M3 Waiting row cleared.
- 2026-12-10: Luke set the morning brief to Mondays plus any changes, and chose to chase Billie via the Book a demo form (Claude drafts, Luke submits). Recorded in decisions.md.
