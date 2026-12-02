# Atelier: premium redesign of the app and landing page

Requested by Luke on 2026-12-02: "I want a full redesign of both app and landing page. It currently does not give off the premium feel which I desire."

- **Preview** (private artifact, sample photos from Luke's seed folder, preview only): https://claude.ai/artifact/Cjz4qbsrm91QRtjCc9XMVE, file `/mnt/project-files/redesign/atelier-preview.html`.
- **Rules:** `DESIGN_RULES.md` section 6.
- **Status:** direction waiting on Luke's go. No app code changed yet.

## Why the current look doesn't read as premium

Read from `src/style.css` at `21921a5` and the live screenshots in `/mnt/project-files/board-redesign/` and `/mnt/project-files/brand-snags/`:

- Archivo at wide width for headings and letter-spaced capitals on every button: loud, like signage.
- Hard 1px black boxes and square 4px corners on chips, filters and inputs: reads as a form, not a product.
- A solid black header band on every screen, competing with the photos.
- Coloured blocks with numbers where talent photos are missing.
- Text-only tab bar in spaced capitals.

## What premium fashion and creative apps do (Mobbin, checked 2026-12-02)

| Finding | Screens |
|---|---|
| White and black interface, photos carry the colour | [ZARA home](https://mobbin.com/screens/b305776a-2021-4994-9f14-bb2bc856ec56), [Doji feed](https://mobbin.com/screens/31a0a4cf-7d56-4ceb-95af-89fa296fad26), [Alta](https://mobbin.com/screens/2c7fe668-af3c-4084-b176-65ee5f42e850) |
| Serif for names and headlines, sans for controls | [Places profile](https://mobbin.com/screens/7a19ab39-da6a-47e3-aa7e-8821841344ef), [Places membership](https://mobbin.com/screens/3801aae2-d857-4077-b531-33e5f28bbde9), [Ragged Edge roster](https://mobbin.com/sites/sections/48506d87-4d32-42f0-aa0a-ad334b3fbb86), [Freshman directors](https://mobbin.com/sites/sections/3641b988-b26c-471d-a177-c5fc2254b123) |
| Profile opens on a full-bleed portrait with the name over it | [Apple Music artist](https://mobbin.com/screens/1f46b507-9a0e-409c-93a9-d3dbea03d600), [Posh profile](https://mobbin.com/screens/f373571c-b1c8-401d-bbd7-7c29c3b1fa56) |
| Receipt-like booking review with one black rounded button | [Fresha](https://mobbin.com/screens/18644903-663c-467c-9d55-10afae6c79f4), [Marriott Bonvoy](https://mobbin.com/screens/62586c5b-c349-4b2c-bae7-faf05490acef), [Insight Timer](https://mobbin.com/screens/976d6abd-69ff-4fdd-bb78-471821a945cb), [CRED](https://mobbin.com/screens/c64dd8d1-e7be-4c92-9e1f-f18e08ede656) |
| Fashion sites: very large type and one strong image | [Superpower](https://mobbin.com/sites/sections/57a1e1f4-c526-4fcf-be1d-6ec3bbec1753), [Face Formula](https://mobbin.com/sites/sections/b266b4bd-2c02-4ac4-afb3-9b9efea2c39d), [FARFETCH about](https://mobbin.com/sites/sections/cdff4ac0-1d2a-46c6-b6ca-de21f268484c) |

## Decisions in the direction

- **Keep** the Embr name, logo and `#ff3b00` orange: nothing in the research argued for a change. Orange becomes rarer (dots, saved hearts, one landing word), which makes it read as a signature.
- **Keep** Archivo for UI at normal width, so the app keeps its voice and loads no extra UI font.
- **Add** Bodoni Moda (Google Fonts, no cost) for names, page titles, totals and landing headlines. A Didone is the typeface family of fashion editorial; it gives the editorial feel the serif-led apps above have.
- **Primary buttons black pills**, as in the booking references and existing rule 4.2.
- **No black header band**; white page, stone fills, hairlines.
- **Comp-card grid** for model measurements on profiles: the model industry's own format.

## Rollout plan (after Luke's go)

1. `src/style.css`: new tokens and component styles (buttons, chips, inputs, cards, tab bar, header, sheets), Bodoni Moda added to the font link in `index.html` and `admin.html`.
2. View markup where the look needs structure: board card, profile header and comp-card grid, booking review rows, empty photo tile.
3. Landing page (`marketing/landing/site/`, PR 61) rebuilt on the same tokens.
4. db and e2e tests stay green; e2e selectors are kept. CHANGELOG entry.
5. No migration. Deploy to the test site only on Luke's words.
