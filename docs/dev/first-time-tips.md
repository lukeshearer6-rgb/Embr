# First-time tips and info sheets (D24)

Request (Luke, 2026-12-01): "the entire site/app has over explanation everywhere... These could be there as popups on the first time a user is on the app/experiencing that feature and then once they have seen it there is no need for it to be there."

## What changed

- **Tip card** (`tip(key, title, body)` in `src/tips.js`): a black card with a bold title, one or two short lines and "Got it". It shows the first time someone meets a feature. After "Got it" it never shows again for that person.
- **Remembered across devices with no migration**: seen tips are saved in `localStorage` (`embr-tips:<user id>`) and on the sign-in itself (Supabase auth user metadata, `tips_seen`), via `sb.auth.updateUser`. A new phone reads them back from the session.
- **Info sheet** (`infoBtn('usage')`): an "i" button next to every usage heading opens "How usage works" as a bottom sheet. Usage is a core USP (Luke, 2026-11-30), so this guidance is never dismissed for good.
- **Kept inline on purpose**: the booking agreement and signing text, fees and totals at checkout, deposit, refund and cancellation wording, the agency-status declaration, the 18+ ID check and data lines, phone-number privacy, "Nothing outside this can be asked on the day", "Use work you have the rights to", the pilot draft notes. These carry legal, payment or consent weight.
- "Free" removed from copy touched here ("free brand account", "Free for founding professionals", "free cancellation"). Decision (Luke, 2026-11-30).

## Tips (key: where)

| Key | Who | Where | Replaces |
|---|---|---|---|
| `brand-briefs` | brand | Bookings > Briefs | intro paragraph |
| `brand-options` | brand | a brief's Best fit, and the offer form for an option | two option explanations |
| `brand-group-booking` | brand | "Add to a group booking" sheet | group booking paragraph |
| `messages` | talent | Messages tab | intro paragraph |
| `talent-packages` | talent | Rates editor | packages paragraph |
| `talent-blocked-dates` | talent | Rates editor | blocked dates paragraph |
| `talent-work` | talent | Profile > Your work | sections paragraph (rights line kept) |
| `talent-links` | talent | Booking links | the enquiry paragraph (fee line kept) |

Cut outright (repeated or obvious from the screen): Today's "you see how many brands" and "anonymised totals" lines, the brief form's "add a role" line, roster "same brief" line, "Only you can change the offer", the shoot day "deliverables" note, empty-chat prompts, filter-sheet subtitles, and long field hints shortened to a few words.

## Mobbin evidence (iOS, checked 2026-12-01)

Show-once tip cards with a single "Got it":
- Medium, dark card with "Okay, got it": https://mobbin.com/screens/3bfec63d-d5bf-4bac-936c-c9d8feed8fe5
- Headspace, dark card with X and step count: https://mobbin.com/screens/ac582969-f8bf-4e48-b0f2-1004ab899907
- Mesh, card with title, one line and Skip: https://mobbin.com/screens/eddbcaf5-e84e-49c2-9a17-ea528204eb81
- Binance, "Got it" card: https://mobbin.com/screens/ddd560de-6ad4-4c59-b6ad-0cb12e12153a

Repeatable guidance behind an info button, in a bottom sheet:
- Deliveroo "How Rewards works" from a ? button: https://mobbin.com/screens/5093e2c2-6223-446e-9956-9bb1888e9e69
- Trainline "Conductor's Tips" with "Okay, got it": https://mobbin.com/screens/728f9476-cc64-4fe4-81aa-8acac0e61e74
- Noom "About scanning your meal", short Q and A: https://mobbin.com/screens/e9345666-4b42-482a-a301-0c6852b1ce72

Embr uses an inline card rather than a floating pointer bubble: the screens re-render on every route, so a card in the page flow can't drift off its target, and it reads the same on phone and desktop.

## Tests

e2e: the Booking links tip shows, "Got it" hides it, it stays hidden after a reload and on a second signed-in device; the usage "i" opens "How usage works". The local stand-in (`scripts/dev-server.mjs`) now keeps user metadata like Supabase does.
