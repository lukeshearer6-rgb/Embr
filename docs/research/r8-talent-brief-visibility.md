# R8: Should talent see live briefs on Embr?

Researcher brief, 2026-11-30. Asked by Luke (thread "Decide whether talent can see live briefs", 2026-11-30): "without that ability the purpose of embr is a bit of a waiting game and also makes the talents user experience very minimal once their profile is set up." Luke chose "Research first". Nothing in the app has been changed.

Not legal advice. Every point marked **[specialist]** needs the employment-agency opinion that `docs/decisions.md` already calls for (BPP route, Decision, Luke, 2026-11-24).

## The answer in brief

1. **Showing briefs is not what decides whether Embr is an employment agency.** Embr's brand-side matching and money handling matter more. The Spotlight judgment cleared a platform that ran a job board for performers and emailed them job postings. It did so because Spotlight did not match, recommend, or handle money. Embr does all three for brands. See section 2.
2. **The legal hinge is whether talent pay.** If Embr is an agency, it cannot charge photographic and fashion models an upfront fee for finding work, and that includes a listing or website fee. Founding talent are free in the pilot (Decision, Luke, 2026-11-20 and 2026-11-23), so this does not bite yet. It bites when the paid subscription starts. See section 3.
3. **Recommendation: a "Demand view" hybrid, free to every talent.** Talent see anonymised live briefs that fit their roles and area. Each one shows why they fit and what would strengthen their profile. They get no apply button, no message button and no brand name. The only actions change their own profile, such as photos, rate or dates. Brands still make the first move. This fixes the waiting-game problem without crossing the decision that talent never apply. See section 5.
4. **Do not build a full job board.** Every UK casting site that has one (StarNow, Mandy, Backstage, Casting Networks, Spotlight) charges talent to apply. Embr would then combine apply with ranking, booking and payment, which is the mix that pushes it towards *Simply Learning*. It would also break Hard Rule 2 and the 2026-11-20 decision.

## 1. What the law says (checked 2026-11-30)

| Point | Source |
|---|---|
| An "employment agency" is a business "of providing services (whether by the provision of information or otherwise) for the purpose of finding persons employment with employers or of supplying employers with persons for employment by them". | [Employment Agencies Act 1973 s.13(2)](https://legislation.gov.uk/ukpga/1973/35/section/13/2023-12-26) |
| "Employment" includes "a professional engagement or otherwise under a contract for services", so self-employed models are covered. | [s.13(1)](https://legislation.gov.uk/ukpga/1973/35/section/13/2023-12-26) |
| A newspaper or other publication is excluded, "unless it is published wholly or mainly for the purpose mentioned in that subsection". A dedicated brief feed would be published mainly for that purpose, so it would not fall under this exclusion. | [s.13(4)(a)](https://legislation.gov.uk/ukpga/1973/35/section/13/2023-12-26) |
| "Work-seeker" means a person to whom an agency "provides or holds itself out as being capable of providing work-finding services". | [Conduct Regulations 2003 reg 2](https://legislation.gov.uk/uksi/2003/3319/body/2011-04-30/data.html) |
| An agency may not make work-finding "conditional upon" the work-seeker using other paid services. | [reg 5(1)](https://www.legislation.gov.uk/uksi/2003/3319/part/II/data.htm) |
| Fees to entertainment and modelling work-seekers come from their earnings for work found (reg 26(2)). The "inclusion in a publication" fee route in reg 26(5) is for a work-seeker "who is not a work-seeker seeking employment as a photographic or fashion model". | [reg 26](https://legislation.gov.uk/en/uksi/2003/3319/regulation/26/2011-04-30?view=plain) |
| GOV.UK: "You cannot charge any upfront fees for finding work for photographic and fashion models", including putting their information in a publication or website. | [GOV.UK, fees for fashion and photographic models](https://www.gov.uk/entertainment-and-modelling-agencies/fees-for-fashion-and-photographic-models) |

### The two cases

**Equity v Talent Systems Europe (Spotlight) [2025] EWHC 2254 (KB)**, HHJ Howells, handed down 3 September 2025 ([National Archives](https://caselaw.nationalarchives.gov.uk/ewhc/kb/2025/2254)). The claim failed: Spotlight is not an employment agency. These parts matter for this question:

- Para 41: "Spotlight does host a job board where industry professionals can advertise their casting requirements to agents or performers directly". Spotlight "does not get involved in any matching or obtaining work". Performers "can opt to receive emails or information connected with any job postings".
- Para 62: those job emails "were sent out automatically. There was no human input. It was not a service separate from the platform".
- Para 53: "the provision of the Directory is a number of steps away from a service for the purpose of finding persons employment". "There is no managing of money on behalf of the performer if employment is ultimately found (as there was in the Simply Learning case)." "Spotlight does not pass the performers' profiles on, or make recommendations."
- Para 35: Talent Scout uses "a limited messaging system enabling the casting director to message the performer, but not vice versa". This is the same one-way direction Embr already uses.
- Spotlight's own member page today lists a "Roles and jobs feed: Access thousands of castings each month" for paying members ([Spotlight Premiere](https://app.spotlight.com/join-us/premiere)).
- The judgment does not mention any appeal. Whether one was brought was not checked: **unverified: needs checking**.

**Simply Learning Tutor Agency v BEIS [2020] EWHC 2461 (Admin)** ([National Archives](https://caselaw.nationalarchives.gov.uk/ewhc/admin/2020/2461)). Online tutor-introduction platforms were held to be employment agencies. The Spotlight judge treated it "with some care" as "a different factual scenario" (Spotlight para 24) and pointed to the money handling there (para 53).

## 2. Where Embr sits, and why briefs are not the main lever

Spotlight won on the factors in its para 53: no matching, no recommendations, no money handling. Embr ranks talent against each brief, lets brands option and offer, closes the booking, and takes payment and pays talent through Stripe Connect (`docs/decisions.md`; `docs/dev/architecture.md`). On those factors Embr already sits nearer *Simply Learning* than Spotlight, before talent see a single brief. The earlier note `docs/dev/history/embr-legal-talent-subscription.md` (17 Nov 2026) reached the same view.

So hiding briefs from talent gives less legal protection than the 2026-11-25 call assumed (`docs/dev/talent-engagement.md` section 0). Showing briefs adds some risk at the margin. The size of that risk depends on two things:

- **whether talent can act on a brief** (apply, message, express interest). This is the step that turns information into a work-finding service for the talent.
- **whether talent pay** for the view. A paid view is the most likely route to a reg 26 breach if Embr is held to be an agency.

**[specialist]** The real question for the solicitor is: "Given brand-side ranking, booking and payment, is Embr an employment agency? If so, can talent be charged a subscription at all?" That question stands whichever option Luke picks.

## 3. What each option does legally

| Option | What talent get | Agency-status effect | Fee-rule effect if Embr is an agency |
|---|---|---|---|
| 1. Keep as is | Bookings, offers, wallet, Today stats (counts only) | Lowest talent-side exposure. Does not reduce the brand-side matching and money factors. | Talent subscription still at risk (reg 26, GOV.UK). |
| 2. Show demand, no apply | Anonymised live briefs, match reasons, profile tips | Adds "provision of information" to talent. With no route to act, it is close to Spotlight's job board, which para 41 found harmless. **[specialist]** | Low while free. If the view sits behind the subscription, it looks like paying for work-finding information. |
| Hybrid (recommended) | Option 2 for every talent, free, with actions limited to their own profile | Same as option 2. Making it free and keeping talent actions to their own profile keeps it "a step removed" (Spotlight para 50). **[specialist]** | Low. Keep it out of any paid tier for good, so the subscription stays tools-only (reg 5(1)). |
| 3. Full job board, browse and apply | Browse and apply to briefs | Highest. Apply, plus ranking, booking and money handling, is the *Simply Learning* pattern. Also breaks Hard Rule 2 and the 2026-11-20 decision. | Charging models to apply or to be listed is the upfront fee GOV.UK says is not allowed. |

## 4. How comparable platforms do it (checked 2026-11-30)

| Platform | Talent see briefs? | Talent apply? | What talent pay | Source |
|---|---|---|---|---|
| Spotlight (UK performers) | Yes, "Roles and jobs feed" | Yes, submissions (unrepresented actors cannot self-submit in the All Agents tier, per StageMilk) | Premiere £294 a year or £28.50 a month inc. VAT; membership is gated by credits, training or referral | [Spotlight Premiere](https://app.spotlight.com/join-us/premiere); [StageMilk, updated 25 Jan 2023](https://www.stagemilk.com/uk-casting-websites/) |
| StarNow (UK/NZ) | Yes, "Auditions & Jobs" tab | Yes. The trial allows "a very limited amount" of applications; paid plans allow unlimited | £7 a month (2023 figure); terms say no commission from talent | [StageMilk](https://www.stagemilk.com/uk-casting-websites/); [StarNow terms](https://www.starnow.com/terms-of-service/) |
| Mandy (UK) | A free account gets "Opportunities"; premium gets "all Jobs" | Premium only | Premium price not stated in source | [StageMilk](https://www.stagemilk.com/uk-casting-websites/) |
| Backstage | Yes | "Unlimited applications" for members | £84.99 a year, £49.99 for six months or £14.99 a month (2023 figures) | [StageMilk](https://www.stagemilk.com/uk-casting-websites/) |
| Casting Networks | Free basic tier | Paid tier needed to submit | £7.99 a month or £79.90 a year (2023 figures) | [StageMilk](https://www.stagemilk.com/uk-casting-websites/) |
| Upwork (freelancers) | Yes, open job posts | Yes, by proposal. Each proposal costs Connects at $0.15 each; Basic includes 10 a month | Service fee of 0% to 15% on standard contracts; Plus is $19.99 a month | [Upwork Connects](https://support.upwork.com/hc/en-us/articles/211062898); [Upwork pricing 2026](https://www.upwork.com/resources/is-upwork-free) |
| Fiverr Briefs (legacy) | Only briefs Fiverr matched to them, sent to "only a few freelancers" | Seller sends an offer within 72 hours, or taps "Not interested" | Not stated in source. The page says "Mira AI Headhunter has fully replaced the Briefs feature" | [Fiverr help](https://help.fiverr.com/hc/en-us/articles/4415608857745) |
| Swipecast (models, about 2015) | Not stated; "Vetted clients ... can browse candidates" | Not stated | 10% commission on the job fee | [Business of Fashion](https://www.businessoffashion.com/articles/technology/modelling-apps-swipecast-feels-instagram) |
| Ubooker (models, about 2018–19) | Not stated | Not stated | "10 percent from the model and 10 percent from the client" | [Business of Fashion](https://www.businessoffashion.com/articles/technology/modelling-apps-agencies-ubooker-linden-staub) |
| Zodel (US models) | Yes | "Apply to high-quality gigs" | "a simple 5% fee"; who pays is not stated | [App Store](https://apps.apple.com/us/app/zodel-book-models-find-jobs/id6475001604) |

What the pattern shows:

- The casting sites that let talent browse and apply all charge talent to do it. Embr's position is no commission and no paid access to work. That model works only without an apply step.
- The model-booking apps that are brand-led (Swipecast, Ubooker) take commission from models. Embr's "no fees on talent" is a real point of difference, so it is worth protecting.
- Fiverr Briefs is the closest match to the hybrid: briefs are pushed to a few matched sellers, not posted on an open board. Even so, Fiverr's sellers reply with an offer. Embr's version stops before that step.

## 5. The recommended hybrid: "Demand view"

**What talent see.** A "Live briefs that fit you" card stack on Today, free for every verified talent. (Working title only. The marketer agent owns the final words, and "jobs for you" is banned.) Each card shows:

- the role, shoot type (for example, e-commerce or lookbook), area (for example, "Greater Manchester") and month. It shows no brand name, no exact date, no address and no client detail.
- the day-rate range only if the brand allows it.
- "Why you fit": the matching factors Embr already uses (role, area, travel, rate range, availability).
- "What would make you a stronger fit": one profile tip tied to the brief, for example "add 3 full-length photos" or "your rate sits above this range". Tapping it opens their own profile editor.
- a status line from Embr's own data, for example "Brand is shortlisting" or "Closed". It never says whether this talent was viewed.

**What talent can do.** Only edit their own profile: photos, rate, travel, available dates. There is no apply, interested, message or "put me forward" button. The brand is not told that talent viewed a brief.

**Brand side.** A "Show anonymised to matching talent" switch on each brief, on by default. Brands can switch it off for confidential campaigns. Brand-facing copy must say this once. That line is public copy, so it needs Luke's OK.

**Guardrails.**
1. Never put this view behind the paid subscription (reg 5(1), reg 26).
2. Show only briefs that fit the talent's roles and area. This keeps it a personal demand view, not an open vacancy board (the Fiverr Briefs pattern in section 4, minus the offer step).
3. Keep "Let work find you" and "Brands make the first move" on the card, and keep both away from pricing (Hard Rule 2).
4. Anonymise enough that talent cannot find the brand on Instagram, so off-platform chasing stays hard.
5. Have the specialist review it before the paid subscription launches **[specialist]**.

**Possible later step, only after the specialist opinion: an "I'm free that day" signal.** It would mark the talent available for the brief's dates in their own calendar, which feeds ranking. It is close to "expressing interest", so do not build it until the solicitor has seen it.

## 6. Talent experience and engagement

- Luke's concern is that, once set up, the talent app is a waiting game. This matches the 2026-11-25 Today redesign brief (`docs/dev/talent-engagement.md`). The Mobbin study there found apps that hold sellers have "one number that moves before money does" and "one clear next step". The Demand view adds a second regular reason to open the app and makes every profile tip concrete.
- Effect on open rates or retention: **unverified: needs measuring.** No Embr data exists yet, and no source found gives a figure for this kind of feature.
- Suggested pilot measure (no predicted result): weekly talent opens of Today, and profile edits made from a brief tip, compared over the four weeks before and after launch.
- Risk to watch: talent see briefs they never get booked on. Mitigation: show status ("Closed" or "Filled") and keep the count small (fitting briefs only).

## 7. What would need to change if Luke picks the hybrid

Recorded for later. No code is changed now.

- `docs/decisions.md`: amend "Agency position" so talent may see anonymised briefs that fit them, free, with no route to act.
- Database: talent get no access to the briefs table. Add a security-definer function that returns only anonymised fields for briefs that fit the caller and are shared, plus a brief flag `share_with_talent`. Tests must prove talent still cannot read raw briefs or create offers (Coding standards).
- `docs/dev/talent-engagement.md` section 0 is superseded. Rework the Today layout under `DESIGN_RULES.md`.
- Add one question to the BPP pack (`docs/dev/bpp-enquiry-draft.md`): the Demand view, plus the brand-side matching question in section 2.

## Sources (all checked 2026-11-30)

- Employment Agencies Act 1973 s.13: https://legislation.gov.uk/ukpga/1973/35/section/13/2023-12-26
- Conduct Regulations 2003 reg 2: https://legislation.gov.uk/uksi/2003/3319/body/2011-04-30/data.html
- Conduct Regulations 2003 regs 5–6: https://www.legislation.gov.uk/uksi/2003/3319/part/II/data.htm
- Conduct Regulations 2003 reg 26: https://legislation.gov.uk/en/uksi/2003/3319/regulation/26/2011-04-30?view=plain
- GOV.UK fees for fashion and photographic models: https://www.gov.uk/entertainment-and-modelling-agencies/fees-for-fashion-and-photographic-models
- Equity v Talent Systems Europe [2025] EWHC 2254 (KB): https://caselaw.nationalarchives.gov.uk/ewhc/kb/2025/2254
- Simply Learning Tutor Agency v BEIS [2020] EWHC 2461 (Admin): https://caselaw.nationalarchives.gov.uk/ewhc/admin/2020/2461
- Spotlight Premiere: https://app.spotlight.com/join-us/premiere
- StageMilk, UK casting websites (updated 25 Jan 2023): https://www.stagemilk.com/uk-casting-websites/
- StarNow terms: https://www.starnow.com/terms-of-service/
- Upwork Connects: https://support.upwork.com/hc/en-us/articles/211062898
- Upwork pricing (2026): https://www.upwork.com/resources/is-upwork-free
- Fiverr Briefs: https://help.fiverr.com/hc/en-us/articles/4415608857745
- Business of Fashion on Swipecast: https://www.businessoffashion.com/articles/technology/modelling-apps-swipecast-feels-instagram
- Business of Fashion on Ubooker: https://www.businessoffashion.com/articles/technology/modelling-apps-agencies-ubooker-linden-staub
- Zodel App Store listing: https://apps.apple.com/us/app/zodel-book-models-find-jobs/id6475001604

Not read: StarNow member-benefits pages (the fetch failed). StarNow, Backstage and Casting Networks prices come from a 2023 third-party article, so they may be out of date.

## 8. Update, 2026-11-30: options that give talent a real action

Luke on the Demand view (2026-11-30): "I believe that will end up feeling like window shopping." So here are options where talent can act on a brief while the brand still decides and books.

**What the law turns on.** Any talent action on a brief, made through Embr, is talent using Embr to pursue a specific engagement. That moves Embr towards "providing services ... for the purpose of finding persons employment" ([s.13(2)](https://legislation.gov.uk/ukpga/1973/35/section/13/2023-12-26)), and it makes talent "work-seekers" ([reg 2](https://legislation.gov.uk/uksi/2003/3319/body/2011-04-30/data.html)). The Act regulates how an agency runs and what it may charge work-seekers. Its sharpest rule for Embr is no upfront fees to models ([GOV.UK](https://www.gov.uk/entertainment-and-modelling-agencies/fees-for-fashion-and-photographic-models); [reg 26](https://legislation.gov.uk/en/uksi/2003/3319/regulation/26/2011-04-30?view=plain)). So the real trade-off is a talent action against the paid talent subscription. Talent are free in the pilot, so for now the cost is compliance with the Conduct Regulations, not lost revenue. **[specialist]** confirm before any talent fee.

| Option | What talent do | Brand control | Legal risk |
|---|---|---|---|
| A. Brand-asked availability check | The brand taps "Check availability" on its top matches. Matched talent get an anonymised card and answer "I'm free" or "Not this time". | The brand starts every contact and still options and offers. | Lowest of the action options. It is the one-way pattern the Spotlight judgment accepted (para 35: casting director can message the performer "but not vice versa"). Upwork also charges nothing to reply to an invitation ([Upwork](https://support.upwork.com/hc/en-us/articles/211062898)). Still, Embr is part of the matching, which Spotlight was not (para 53). |
| B. "I'm available" on matched open briefs | One tap on a brief that fits them. The brand's ranked list shows an "Available" badge and moves them up. No note, no pitch, no messaging. | The brand still chooses, options and offers. | Medium to high. Talent start the step, and Embr ranks and handles money: the *Simply Learning* mix ([2020] EWHC 2461 (Admin)). Treat Embr as probably an agency. The paid talent subscription is then doubtful unless a specialist clears it. Also reverses the 2026-11-20 rule that talent cannot apply. |
| C. Full apply (note, photos, rate) | Browse every brief and submit a pitch. | The brand gets an inbox of applicants. | Highest. This is a job board plus agency-style matching and payment. It needs the same specialist check as B, and it breaks Hard Rule 2. Every casting site that does this charges talent to apply (section 4). Brands also have to sift applications, which works against the "Embr ranks for you" promise. |
| D. A plus B | Brands can ask, and talent can also flag themselves on matched briefs. | As B. | As B. |

Recommendation: **D (A plus B) for the pilot**, with talent free, B limited to briefs that fit them, and no free-text pitch. It gives talent a real move every week and keeps brands as the people who decide. Before any talent subscription is charged, the specialist must answer: "With talent availability signals, ranking and payment, is Embr an employment agency, and can it charge talent anything?" If the answer is no fees, drop the subscription or move to brand-only revenue. That is Luke's call.
