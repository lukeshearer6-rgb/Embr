# What to call the people on Embr (R10)
Question: What single word (or pattern) should Embr use for the people it lists, given ten roles including hair stylists, nail technicians and stylists, and what do UK platforms and brands call them?

Answer in short: No umbrella noun is used by all ten roles. Each role names itself by its craft ("makeup artist", "stylist", "nail technician"). "Professionals" is the only umbrella word that appears across beauty bodies and booking sites without being tied to one role; "talent" appears on casting and creator sites but never on the beauty pages checked. Brands in the casting posts found say "models" and sometimes "talent". The safest pattern is role name first, with "professionals" or "people" where one word is needed. Luke chooses.

Checked 2026-11-30 for every source below. Fetched with a page-reading tool, so quotes are what that tool returned; re-check on the live page before any quote goes into public copy.

## Findings

### Embr's own roles
- Ten roles: Model, UGC creator, Actor, Content creator, Photographer, Videographer, Make-up artist, Hair stylist, Nail technician, Stylist. `src/ui.js` (`CATS`), read 2026-11-30.
- "talent" is the current product word; the umbrella word is on hold (Decision (Luke, 2026-11-24 and 2026-11-30)); never "crew". `docs/decisions.md`, `marketing/positioning/positioning-pack.md`.

### What each role calls itself (professional bodies and platforms)
- Hair, nail, beauty: Habia names sectors ("Hairdressing", "Nail services", "Makeup") and does not label practitioners "stylists", "technicians" or "talent". [Habia](https://www.habia.org), checked 2026-11-30
- Hair, beauty, barbering: NHBF says "self-employed professional" ("hair and beauty professionals" appears only in image file names, not in the visible text); it does not use "stylist", "technician" or "nail". [NHBF](https://www.nhbf.co.uk), checked 2026-11-30
- Beauty therapies: BABTAC says "industry professionals" and "therapist"; it does not name nail technicians or makeup artists. [BABTAC](https://www.babtac.com), checked 2026-11-30
- Makeup: "independent makeup artists" and "independent beauty professionals". [bookingagency.io](https://bookingagency.io/hire/makeup-artists), checked 2026-11-30
- Hair and makeup: "Makeup Artist" and "Hair/Makeup Artists" as role labels. [shoots.video](https://www.shoots.video/production/london/hair-makeup), checked 2026-11-30
- Fashion stylist: "Fashion Stylist" as a role title, within "experienced beauty and fashion professionals". [Project Casting](https://projectcasting.com/job/hair-and-makeup-artist), checked 2026-11-30
- Models: "models". Same Project Casting page, and [Model Management listing](https://www.modelmanagement.com/casting/fashion-clothing-brand-needs-models-to-shoot-their-new-released-clothing), checked 2026-11-30
- UGC and content creators: "creators". [Billo](https://billo.app), checked 2026-11-30
- Photographers, videographers, actors: no usable evidence. The Guild of Photographers domain is parked, and Equity and the Association of Photographers blocked the fetch. Unverified: needs checking. Spotlight (actors) says "performers" ("Connecting performers with agents and casting professionals"), and it also uses "talent" for the people casters hire ("find talent abroad"). [Spotlight](https://www.spotlight.com), checked 2026-11-30

### How UK-facing platforms address them
- Treatwell: "salons" and "venues", partners. It does not address individual stylists or nail technicians as "talent". [Treatwell](https://www.treatwell.co.uk), checked 2026-11-30
- Fresha: "stylists and professionals" and "partner businesses". [Fresha](https://www.fresha.com), checked 2026-11-30
- Twine (freelance marketplace): "experts" and "freelancers", role labels such as "Stylist" and "Hair and Makeups", and "creatives" for others in the area. It also uses "talent" once, in its meta description. [Twine stylists](https://www.twine.net/find/stylists/gb), [Twine hair and makeup](https://www.twine.net/find/hair-and-makeups/uk/london), checked 2026-11-30
- Project Casting: role titles, "professionals", "crew", "models"; it does not use "talent" for hired hair, makeup or styling people. [Project Casting](https://projectcasting.com/job/hair-and-makeup-artist), checked 2026-11-30
- shoots.video: "freelancers", "crew", "professionals", "creatives", "talent" mixed together. [shoots.video](https://www.shoots.video/production/london/hair-makeup), checked 2026-11-30
- bookingagency.io: "makeup artists", "independent professionals"; "talent" appears once ("talent directory"). [bookingagency.io](https://bookingagency.io/hire/makeup-artists), checked 2026-11-30
- Billo (UGC): "creators" on both sides, "talent" occasionally. [Billo](https://billo.app), checked 2026-11-30
- StarNow, Model Mayhem: pages returned no text. Unverified: needs checking.

### What brands call who they book
- Streetwear brand casting: "models" in the title and "talent" in the body. [Project Casting listing](https://projectcasting.com/job/streetwear-brand-london-casting-call-for-models), checked 2026-11-30
- Fashion campaign casting: "individuals" and "creatives", and "Selected candidates". [Project Casting listing](https://projectcasting.com/jobfashion-campaign-london-casting-call-for-creative-types), checked 2026-11-30
- Clothing brand shoot: "models". [Model Management listing](https://www.modelmanagement.com/casting/fashion-clothing-brand-needs-models-to-shoot-their-new-released-clothing), checked 2026-11-30
- Three listings is a thin sample. Unverified: needs measuring in the brand interviews (R5).

## Candidate words
1. **"Talent" (keep).** For: already in the product, copy and decisions; used by casting listings for models; brand-facing. Against: not used by the beauty bodies or hair/nail platforms checked, which matches Luke's concern; no evidence stylists or nail technicians use it.
2. **"Professionals".** For: used by NHBF, BABTAC, bookingagency.io, Project Casting and Fresha across beauty, hair and fashion roles; fits "professional models and creatives" in the positioning pack. Against: generic; "creatives" was never confirmed for nail or hair people; "professional" could sound like a credential claim (check with CAP before public use).
3. **Role name first, no umbrella** ("models, stylists, nail technicians…"). For: every role names itself this way; the positioning pack already uses this as a workaround. Against: long in buttons and headings; needs a short fallback for "I'm…" sign-up.
- "Creatives": used by Twine, shoots.video and one casting post, but never by beauty bodies. Not recommended as the umbrella.
- "Experts" and "freelancers": freelancer wording leans towards job-seeking, which risks the agency position (CLAUDE.md rule 2). Avoid.

## What this means for Embr
- Sign-up could ask "What do you do?" and show role names, so nobody has to accept a label. Then "talent" can stay as internal and brand-side wording.
- Any umbrella word still needs the agency test (no "jobs", "apply", "find work").
- Flag: this touches the agency position only through wording. No legal conclusion drawn; keep the specialist advice step.

## Recommendation
Option 3 for talent-facing screens (role names, "What do you do?"), with "professionals" as the fallback where one word is needed, and "talent" kept for brand-facing and internal use. Luke makes the final choice. Test it in founding-talent conversations (Luke contacts them; no outreach made here).

## Unverified / to measure
- What stylists and nail technicians call themselves in their own words (bodies and platforms found are corporate). Needs the talent conversations.
- Photographer, videographer and actor self-description (Equity, AOP and others blocked or parked).
- StarNow and Model Mayhem wording.
- How Manchester independent brands refer to who they book (R5 interviews).

## Sources
- `/home/user/embr/docs/decisions.md`, `/home/user/embr/marketing/positioning/positioning-pack.md`, `/home/user/embr/src/ui.js`
- Habia https://www.habia.org; NHBF https://www.nhbf.co.uk; BABTAC https://www.babtac.com
- Treatwell https://www.treatwell.co.uk; Fresha https://www.fresha.com; Spotlight https://www.spotlight.com
- Twine https://www.twine.net/find/stylists/gb and https://www.twine.net/find/hair-and-makeups/uk/london
- Project Casting https://projectcasting.com/job/hair-and-makeup-artist, https://projectcasting.com/job/streetwear-brand-london-casting-call-for-models, https://projectcasting.com/jobfashion-campaign-london-casting-call-for-creative-types
- shoots.video https://www.shoots.video/production/london/hair-makeup; bookingagency.io https://bookingagency.io/hire/makeup-artists; Billo https://billo.app
- Model Management https://www.modelmanagement.com/casting/fashion-clothing-brand-needs-models-to-shoot-their-new-released-clothing

## Verification

Re-checked 2026-11-30 by a separate fetch of each main source:
- Confirmed: BABTAC "industry professionals" and "therapist"; bookingagency.io "Independent makeup artists" and "Independent beauty professionals"; Project Casting "Fashion Stylist", "beauty and fashion professionals" and "models"; Billo "vetted creators"; Fresha "stylists and professionals"; NHBF "self-employed professional".
- Corrected: NHBF's "hair and beauty professionals" is only in image file names. Spotlight does use "talent", so "talent" is a casting-side word for actors as well.
- Equity, AOP, BFC, StarNow and Model Mayhem are still unverified (blocked or empty).

