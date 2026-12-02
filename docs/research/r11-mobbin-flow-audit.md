# R11 Mobbin flow audit: every Embr flow against top apps

Checked 2026-12-02 on Mobbin (search_flows), iOS unless marked web. Mobbin has no Android. Embr's side was read from the app code on `main` after PR 62 (the Atelier look), not from screenshots. Research only: no code was changed.

How to read each flow: **Embr now** is what the app does today. **What top apps do** names the pattern, with the Mobbin flow link. **Recommendation** is what to change, if anything. Where Embr already matches the pattern, it says so.

Business rules that shaped the picks: talent can't apply, browse jobs or message brands for work; brands search, Embr ranks, brands make offers (CLAUDE.md hard rule 2, Decision (Luke, 2026-11-30) on availability checks). Patterns that break that rule are listed as "don't copy".

## Prioritised improvements

Ranked by how much each one helps a booking happen and builds trust with money, then by effort. Effort is a rough size for one developer session, not a time estimate.

| # | Improvement | Flow | Why it matters | Effort | Status |
|---|---|---|---|---|---|
| 1 | Build "Check availability" with a sticky bar on the talent screen and, after one check, offer to check the next two ranked matches at once | Discovery, availability | It's the brand's first real action. Rover shows "Request sent" then "Consider additional sitters" with tick boxes, so the brand isn't left waiting on one person | Large (D19, new security-definer function) | Already queued as D19; this adds the "check more at once" step |
| 2 | "Offer sent" confirmation sheet that says how long the talent has to reply, and a countdown on the offer while it waits | Offers | Depop and Vestiaire both tell the buyer the reply window straight away. Embr shows "Waiting for [name]" with no time limit | Small (UI), plus a product decision | Needs Luke to decide if offers expire and after how long |
| 3 | Sign-off sheet with the exact deadline ("You have until 6pm, Thu 12 Dec. After that it signs off automatically"), one big "Sign off and pay" button and "Report a problem" beside it | Completion | Fiverr spells out the date and time; Airtasker puts a "Payment secured" badge on the release sheet. Embr says "Signs off automatically in 3 days" | Small | New |
| 4 | Payouts status card for talent: ticked "Connected to Stripe", "Powered by Stripe", and a simple earnings list (on the way / paid) with one line on timing | Payouts | Rover shows all of this on one screen. Embr shows "Set up" and a button to Stripe's dashboard | Medium (needs payout data from Stripe) | New |
| 5 | Code sign-in polish: six separate digit boxes that fill from the email, "Check your spam folder", and a resend countdown | Sign-in | Headway does exactly this. Embr has one text box and a plain "Send a new code" link, and Resend can be slow | Small | New |
| 6 | ID check wrapper: a short screen before Stripe ("Why we ask: brands only see that you're Verified 18+, never your ID"), and a clear "We'll let you know" screen after | ID check | Airbnb and LinkedIn both explain who sees the ID and what happens next. Embr goes straight to Stripe and then asks talent to tap "Check again" | Small | New |
| 7 | Private reviews after sign-off: a few separate star ratings (punctuality, communication, as on profile), "They won't see your stars", then thanks | Completion | Airtasker's version feeds trust without making talent anxious. It would also give Embr's ranking a real quality signal | Large (new tables, ranking rules) | Listed in docs/dev/shoot-day-hub.md as needing new tables |
| 8 | Agreement screen: sticky bottom bar with "Needs your signature" and "Review and sign", plus a "Waiting for others" count for group bookings | Agreement | Docusign keeps the one action pinned and counts what's waiting. Embr's review sheet already has typed-name signing | Small | New |
| 9 | Usage explained as three plain cards with icons (where the photos go, for how long, what it pays) before the detail | Usage | Redfin explains its fee in three short cards and one "I agree". This is the core of Embr's usage USP (Decision (Luke, 2026-11-30)) | Small | Fits the parked "What is usage?" explainer |
| 10 | Shoot day: put "Getting there" (map, address, Copy address, Get directions) at the top on the day, and "Need to make a change? Cancel before [date] for a full refund" lower down | Shoot day hub | Airbnb, Vrbo and GetYourGuide all lead with getting there on the day and show the refund deadline as a sentence with a date | Small | New |
| 11 | Talent rates editor: show blocked dates as "Upcoming unavailable dates" with Edit, and one line saying what happens ("Brands can't book you on these days") | Rates and availability | Fiverr's screen is two lines long and says the consequence in plain words | Small | New |
| 12 | Brand setup checklist on the brand's first visit: logo, company details, first brief, payment method, with a progress bar | Brand account | Nextdoor's business page and monday.com both use a short ticked checklist. Talent already have "Get ready to be booked"; brands have nothing like it | Small | New |
| 13 | Tips: number multi-step tips ("2 of 3") and add a "Show tips again" row in Account | First-time tips | My BMW and monday.com both do this. Embr's tips show once and can't be replayed | Small | Builds on PR 60 |
| 14 | Group checkout: sticky total bar ("£1,240 · 3 people · deposits now") while the brand adds people, not only at the end | Group booking | Fresha keeps the running total and count pinned at the bottom on every step | Small | New |
| 15 | Pay later at checkout: when Billie is live, show "Pay now" and "Pay on invoice (30 days)" as two cards with the extra charge on the card, plus a "How pay later works" sheet in three numbered steps | Checkout | PayPal explains pay later in three numbered steps; Faire shows the terms on each invoice. Not buildable until Billie replies | Medium | Blocked (D5, waiting on Billie) |

Items 2 and 7 need a decision from Luke before any build. Item 15 is blocked. Everything else could go into the next final UI round (Luke batches UI changes, see memory note 2026-11-25).

## Flow by flow

### 1. Welcome and choosing brand or professional

**Embr now.** Welcome screen with two cards: "I'm a brand" (Find and book talent) and "I'm a professional" (Let work find you). Invite-only note underneath.

**What top apps do.** Fiverr opens with the same two big cards, "Find a service" and "Selling services" ([Fiverr onboarding (seller)](https://mobbin.com/flows/094f00b5-ae19-46ee-9dcd-797244ad8110)).

**Recommendation.** Embr already matches. Keep it.

### 2. Sign-in by emailed code

**Embr now.** Email field, "Email me a code", then one text box for the code, "Use a different email" and "Send a new code" links.

**What top apps do.** Headway shows the email in the title, separate digit boxes with the number pad up, "Can't find the code? Check your Spam folder" and "Resend code in 0:59" ([Headway logging in](https://mobbin.com/flows/f83444ef-37f8-440f-b871-7a5e56e17549)). MUBI GO sends a link and a code in the same email so either works ([MUBI GO logging in](https://mobbin.com/flows/ebccdf1d-8295-45eb-880e-8d488dc70ac6)).

**Recommendation.** Improvement 5. Digit boxes, spam hint, resend countdown. Keep `autocomplete="one-time-code"` so iPhones still offer the code.

### 3. Brand account setup

**Embr now.** One short form: invite code, brand name, your name, city, then "Create brand account".

**What top apps do.** PayPal's business sign-up asks for the account type on cards, then one group of fields per screen, with a single "Agree and Create Account" button ([PayPal create a business account](https://mobbin.com/flows/fa29ae90-59f0-4491-8640-26ac950eaf2f)). Amazon Business shows a three-step progress bar: Account creation, Business details, Finish ([Amazon Business](https://mobbin.com/flows/79d2e6cc-6221-4667-a0fe-bbe491406eac)). Whatnot ends seller setup on a "Get ready to go live" checklist ([Whatnot seller setup](https://mobbin.com/flows/22a8ec47-0639-4015-b327-544c5c1d0da9)).

**Recommendation.** Keep the short form; it's shorter than all three. Add the follow-on checklist (improvement 12) rather than more fields up front.

### 4. Professional (talent) account and profile setup

**Embr now.** Short form (name, based in, date of birth, roles), then a "Get ready to be booked" checklist on Today with six steps and "x of 6".

**What top apps do.** Upwork starts with a screen of three promises and "It only takes 5-10 minutes and you can edit it later. We'll save as you go", then one topic per screen, and names the next step on the button ("Write an overview") ([Upwork creating a profile](https://mobbin.com/flows/6abfd825-cf44-4f09-a7ea-2644aed11cf7)). Airtasker keeps it to one form ([Airtasker onboarding](https://mobbin.com/flows/93cebe6f-786f-412f-99b1-ca941bd2119d)).

**Recommendation.** Embr's checklist already does the job. Small win: name the next step on each checklist button ("Set your day rate", "Verify your ID") instead of generic "Open profile", and add a time line like Upwork's once it's measured (unverified: needs measuring).

**Don't copy.** Upwork's intro line "Apply for open roles" and its Jobs tab. Talent on Embr can't apply.

### 5. ID check (Verified 18+)

**Embr now.** Checklist row "Verify your ID (18+)" opens Stripe Identity. Afterwards, if it's still processing, talent see "Finished the check with Stripe? Tap Check again."

**What top apps do.** Airbnb asks which ID, says "We'll use this to verify your identity and won't share it with other hosts or guests", and ends on "We'll let you know as soon as you're verified... within one hour" ([Airbnb verifying identity](https://mobbin.com/flows/fe96ff31-c7ec-4050-ba44-a11b342816eb)). Wise asks consent for the automatic selfie check in plain words ([Wise verifying identity](https://mobbin.com/flows/898f1907-18b8-4c5a-929a-e24227d5a193)). LinkedIn nudges with a profile banner and ends on "Verification successfully added to your profile" ([LinkedIn verifying identity](https://mobbin.com/flows/b524cd5c-a279-4b5b-a0af-66e92fee11ce)).

**Recommendation.** Improvement 6. A screen before Stripe that says who sees what, and a calm "We'll let you know" screen after, instead of asking talent to tap "Check again". Any time promise needs measuring on Stripe test data first (unverified: needs measuring).

### 6. Payouts setup (Stripe Connect)

**Embr now.** Checklist row opens Stripe. Profile shows "Payouts: Set up. Embr pays you through Stripe, straight to your bank" and "Open Stripe payouts".

**What top apps do.** Rover's "Receive payments" screen: "Your Rover account is connected to Stripe" with a tick, "Powered by Stripe", "Bank account added, ending in…", and a Payment History screen with upcoming and processing earnings and "Funds from past bookings begin processing 48 hours after they end" ([Rover receive payments](https://mobbin.com/flows/0c3ed1ef-72f3-4b6f-a3e2-e3124bd1b1b1)). Vinted keeps payouts under Settings > Payments > Add bank account ([Vinted payments](https://mobbin.com/flows/b96ceffa-7773-46ab-a71a-995ee6578d03), [Vinted add bank account](https://mobbin.com/flows/b9cd8709-3893-447a-8176-6e269f9e132e)).

**Recommendation.** Improvement 4. The "Paid on time" promise is part of Embr's pitch to talent, so showing money on the way matters. Bank details stay in Stripe.

### 7. Brand search and the board

**Embr now.** Find talent board with role pills, a filter sheet, photo-first cards (built in PRs 27 and 28, restyled in PR 62).

**What top apps do.** Behance "Hire Creatives": each card is a strip of four work images, avatar, location and "Responds quickly", with an availability dropdown at the top ([Behance browse services](https://mobbin.com/flows/0117a970-b6b4-4995-ae87-d9c90702c8e2)). Fresha puts "Show map" and a city pill above photo cards ([Fresha filtering location](https://mobbin.com/flows/9c39fe48-98ab-49b0-a243-1c6f75d259c6)). Airtasker shows "From $" on every card ([Airtasker searching listings](https://mobbin.com/flows/c1e2eca3-fec3-4434-96fe-1a112e7877d6)). Airbnb has a "Display total price, includes all fees" switch on results ([Airbnb booking a stay](https://mobbin.com/flows/d871944b-0d2f-4c69-a4cb-1302e47d0163)).

**Recommendation.** The board already follows these. Two small additions worth testing: a "Free on [shoot date]" filter once availability checks exist, and showing the day rate with Embr's 10% included as an option, like Airbnb's switch.

### 8. Check availability (brand asks, talent answers)

**Embr now.** Not built yet (D19). Brands go straight to an offer.

**What top apps do.** GetYourGuide pins "From £78 per person" and "Check availability" to the bottom of the listing ([GetYourGuide checking availability](https://mobbin.com/flows/b6556efc-628d-4a12-9590-ef0eb61d7899)). Rover pins "Contact this sitter", then after sending shows "Request sent to Rachel" and "Consider additional sitters: availability is limited, boost your chances by contacting more", with tick boxes and "Contact 1 sitter" ([Rover sending a request](https://mobbin.com/flows/7db7eed9-f485-4a6c-b3c8-3b0935549ac6)).

**Recommendation.** Improvement 1. Build D19 with the sticky bar, then Rover's "check more at once" step using Embr's ranked list. Talent still get an anonymised card with "I'm free" and "Not this time", never the brief (Decision (Luke, 2026-11-30)).

### 9. Offers (brand sends, talent accepts)

**Embr now.** Brand sends an offer from the talent sheet or a brief; the booking shows "Waiting for [name]" and "Withdraw offer". Talent see the offer in the shoot thread with pay beside Accept, and can ask for a change when the offer is under their rate (D22).

**What top apps do.** Vinted puts the offer inside the chat as a card: price, old price struck through, "Pending", then Accept, Decline and "Offer your price"; it turns into an "Accepted" card ([Vinted accepting an offer](https://mobbin.com/flows/d3d1048c-94f2-4441-b27c-71e105acec6f)). Depop's "Offer sent!" sheet says "The seller has 24 hours from now to accept or decline", with notifications on and "See my offers" ([Depop making an offer](https://mobbin.com/flows/680e5460-a90c-4ee5-af70-90c6de0934b7)). Vestiaire shows a banner "The seller has 1 day and 23 hours to respond" ([Vestiaire making an offer](https://mobbin.com/flows/7e7a9f2f-82ca-4472-a6ea-eeb5ef5cdb80)).

**Recommendation.** The talent side already matches Vinted. Improvement 2 for the brand side: an "Offer sent" sheet and a reply window. Whether offers should expire, and after how long, is Luke's call.

### 10. Solo and group bookings, one group deposit

**Embr now.** Group bookings (Shoot Roster) collect people under one date and place with a combined cost; deposits for everyone who has accepted are paid in one payment, and each person is settled on their own (PR 59).

**What top apps do.** Fresha's group appointment: add services with + buttons, pick a professional per guest ("Me", "Guest 2"), and a sticky bar with total, item count and Continue on every step; the review screen lists each person, then one total and the cancellation policy ([Fresha book for a group appointment](https://mobbin.com/flows/dd5aebba-e3ac-4d06-a0a7-dd890186699a)).

**Recommendation.** Embr's model already matches Fresha's one payment, people listed separately. Improvement 14: keep a running total bar visible while the brand builds the group, not only at checkout.

### 11. Checkout, the 10% brand fee and pay later

**Embr now.** Group checkout sheet: "Due now" per person, "One payment now", balances charged at each sign-off, a cancellation timeline, "What protects you", and a sticky foot with the total and "Pay £x". The offer card shows talent fee ("Paid in full, no commission taken") and the Embr fee line. Pay later isn't built (D5).

**What top apps do.** Airbnb's "Request to book": price details with the service fee as its own line, "Due now" against "Charge on [date]", "won't be confirmed until the Host accepts... You won't be charged until then", then a pending screen ([Airbnb booking a stay](https://mobbin.com/flows/d871944b-0d2f-4c69-a4cb-1302e47d0163)). PayPal explains pay later in three numbered steps ([PayPal Pay Later](https://mobbin.com/flows/504cd9f1-1770-4a6f-966a-ac70216e147c)). On web, Faire shows "This invoice is on autopay with pay on shipment, due when the order ships" ([Faire invoice detail](https://mobbin.com/flows/5f4cea08-2c2f-4c0b-830f-93ead5f93cb9)), and Google Workspace names the agreement on the button, "Agree and continue" ([Google Workspace checking out](https://mobbin.com/flows/f210ad79-c506-4f43-ab73-c437d5afd955)).

**Recommendation.** Embr's checkout is already close to Airbnb's, including the due now / later split. Improvement 15 waits on Billie. Pay later results on Mobbin are mostly consumer apps, so the B2B invoice pattern (Faire) is the closer guide.

### 12. Booking agreement review and sign

**Embr now.** "Review and sign" sheet, usage in plain English, "Type your full name to sign", "Sign and accept", a signed record and "Save a copy".

**What top apps do.** Docusign's details page shows sender and date, "View Document", and pins "Needs to Sign" with a Sign button; signing jumps field to field with Next, then Finish ([Docusign signing an envelope](https://mobbin.com/flows/77ec56cf-b142-4bb5-9277-c6de0af8092a)). Its home counts "Action required" and "Waiting for others" ([Docusign agreements](https://mobbin.com/flows/22b0fde8-3002-4616-bd24-1380c38ab146)). Redfin shows a "Please complete before your tour" checklist item that ticks off once agreed ([Redfin reviewing pre-tour documents](https://mobbin.com/flows/a3b49e7f-b683-4731-914e-1ea6b51718ae)).

**Recommendation.** Improvement 8. The signing itself already matches; pin the action and show what's still waiting.

### 13. Usage and buyout terms

**Embr now.** Usage chips (where the photos go, months) on offers and briefs, plain-English lines in the agreement, and a "How usage works" info sheet (PR 60).

**What top apps do.** Mobbin has no close match for image usage rights. The nearest: YouTube Studio's licence picker is a short bottom sheet with two radio options ([YouTube Studio choosing a license](https://mobbin.com/flows/7d77b2c9-5475-44be-b314-2bb3b9cf5b61)); GitHub puts a one-line explainer under each setting ("Explains how others can use your code") ([GitHub choosing a license](https://mobbin.com/flows/f131d41f-fe9a-4f0d-b9b6-4fa874d58b17)). Redfin explains a fee in three short cards with icons, then "I agree" ([Redfin reviewing pre-tour documents](https://mobbin.com/flows/a3b49e7f-b683-4731-914e-1ea6b51718ae)).

**Recommendation.** Improvement 9, built as the parked "What is usage?" explainer. The weak Mobbin match means Embr can stand out here, which fits Luke's USP note.

### 14. Shoot day hub

**Embr now.** Hub with confirmed roster, call times, map directions, group chat and a post-shoot tracker; deliverables and review show as "soon".

**What top apps do.** Airbnb's reservation: photo card with status pill, then "Getting there" with map, address, directions from the host, "Copy address" and "Get directions" ([Airbnb reservation details](https://mobbin.com/flows/d958f447-0c09-4e15-90ea-d58bd989216f)). Vrbo shows the arrival guide three days before ([Vrbo booking detail](https://mobbin.com/flows/657ba875-8dc2-4403-a965-95231aff76a2)). GetYourGuide puts "Meeting point" as a row on the booking card, "Paid on 8 Nov", and "Need to make a change? Cancel before 4:00 PM on November 28th for a full refund" ([GetYourGuide booking details](https://mobbin.com/flows/f20eb062-a662-4ca5-b39a-0fa6b546821c)).

**Recommendation.** Improvement 10. Reorder on the day so getting there comes first, add Copy address, and show the refund deadline as a sentence with a date.

### 15. Wrap, sign-off and payment release

**Embr now.** Talent mark it wrapped; the brand gets "Sign off and pay £x" or "Report a problem", with "Signs off automatically in [time] unless a problem is reported". 72-hour automatic sign-off.

**What top apps do.** Airtasker's "Release payment" sheet: avatar, "Are you satisfied that the task is done?", a "Payment secured" badge, the price, "Release payment", then separate star ratings with "Usama won't see your star rating" ([Airtasker releasing payment](https://mobbin.com/flows/5fa506cb-6266-4f20-8ca4-3eae48c9c825)). Fiverr: "Approve Delivery" and "I'm Not Ready Yet", with "You have until Jun 12 at 2:53 PM to approve this delivery... After this date, your order will be marked as complete" ([Fiverr completing an order](https://mobbin.com/flows/0b283a0f-6959-4533-8db9-4621981859fd)), then a review with prompts and a consent box for sharing work ([Fiverr rating an order](https://mobbin.com/flows/20ec649f-116c-4387-b4a7-957985708eca)).

**Recommendation.** Improvements 3 and 7. Leave out tipping: it doesn't fit the agreed fee and would need its own payment logic.

### 16. Talent rates and availability editor

**Embr now.** Rates and availability layer: packages (full and half day), blocked date ranges, a "How brands see it" preview.

**What top apps do.** Fiverr: "Set unavailable dates", then "Upcoming unavailable dates: Jul 11 – Jul 11 [Edit]" and one line on the effect ([Fiverr availability](https://mobbin.com/flows/f9230f7b-0ce5-4807-a125-a23b43ba594e)). Behance edits availability in a sheet with Cancel and Done and a price range ([Behance editing availability](https://mobbin.com/flows/96c088df-6ee3-484b-b3f1-f1e60c739f7f)). LinkedIn's service setup offers "Starting hourly rate" or "Contact for pricing" ([LinkedIn publishing a service](https://mobbin.com/flows/ec89ceef-4956-468c-86a2-92c5172526e2)).

**Recommendation.** Embr's preview is already ahead of these. Improvement 11 is a small copy and layout change.

**Don't copy.** Behance's "Looking for opportunities?" switch and LinkedIn's empty "Requests" tab. Both frame the profile as looking for work.

### 17. Brand account and logo

**Embr now.** Account tab with brand details and a logo (PR 59).

**What top apps do.** Nextdoor's business page: "Get set up for success", a segmented progress bar and a ticked checklist starting with "Upload a logo or profile photo" ([Nextdoor editing business profile](https://mobbin.com/flows/36decad0-cc2f-4dcb-bd9a-7628143f3585)). Craft shows the current logo as a thumbnail on a "Change Logo" row and crops it square ([Craft uploading a logo](https://mobbin.com/flows/a2f48f1d-e9df-4bd0-a08e-98eb760bac27)). Linktree previews the logo live above the edit sheet ([Linktree adding a logo](https://mobbin.com/flows/6f83516a-f19a-4509-a0e1-ab3e01ba228e)).

**Recommendation.** Improvement 12, plus a square crop on upload so logos look right on offer cards.

### 18. Briefs (brand side)

**Embr now.** Brands write a brief (roles, dates, usage, fee), see ranked matches with fit reasons, and send offers or options.

**What top apps do.** Fiverr's empty state "Start your first brief" with one button ([Fiverr generate a brief](https://mobbin.com/flows/966997e3-b000-4681-8d91-c463d7cff5aa)). LinkedIn's project page shows "Open", the details with "See all", "Waiting for proposals: you'll be notified" and a "Discover service providers" search ([LinkedIn project](https://mobbin.com/flows/a18f7692-2f4e-46a1-8d93-489ce3dc61c7)).

**Recommendation.** Embr is ahead here: it ranks people against the brief instead of waiting for proposals.

**Don't copy.** Fiverr's seller "Your Matches" briefs tab ([Fiverr briefs](https://mobbin.com/flows/51b96e80-c710-4499-a804-d4ecff51df41)). That's a job board for talent and breaks hard rule 2.

### 19. First-time tips

**Embr now.** Tips that show once per person, plus the usage "i" sheet (PR 60).

**What top apps do.** monday.com: a "Finish setting up" card with a percentage ring and struck-through done items, and tips on the real control marked "2 of 3" with Next ([monday.com browsing tutorial](https://mobbin.com/flows/d35a64a4-8d5e-41f8-8656-c881c7b0b923)). My BMW lists every tutorial with "Start" so people can replay them, and numbers tips "2 of 6" with Back and Next ([My BMW starting a tutorial](https://mobbin.com/flows/c329076f-a46e-4ec7-9078-eda8f57a4e82)).

**Recommendation.** Improvement 13.

## Searches that came back weak

- Pay later: Mobbin's results were consumer finance (PayPal, KOHO). The web search found B2B invoices (Faire, Stripe) instead.
- Usage rights for photos: no app on Mobbin does this; the licence pickers above are the closest structure.
- Group booking: only Fresha was a real match; Luma and Insight Timer were off target.
