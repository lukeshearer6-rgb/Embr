# Brand invite links

Luke (2026-12-02): "allow brands to also send links, similar to talent/professionals, to someone they may have seen on Instagram who is not yet a member of Embr but they wish to add to their brief/booking that is already on Embr."

## How it works

1. **Brand makes a link** from a brief role ("Invite someone by link") or a sent solo or group booking ("Add someone not on Embr yet"). It sets the offer the same way as any offer: day rate (a brief role's days and usage fee come from the role; on a booking the brand picks the role, the days inside the shoot and the usage fee), sees the total with the Embr fee, and ticks the booking agreement. An optional "Who it's for" note is private to the brand.
2. **Brand shares it itself**: link box with Copy, a ready-written message, and Share (the phone's share sheet, for an Instagram DM). Embr sends nothing to the person.
3. **The person opens /i/CODE**: who invited them, the offer (job, role, dates, place, day rate, photo use, paid to you), four numbered steps, and "Join Embr to answer" (or "I already have an account").
4. **They join as a professional** with no invite code. The role they were invited for is already picked. Their account is made with the offer already waiting (`create_profile` calls `_invite_offer`), and the app opens it.
5. **Before accepting** they see "Before you can accept": Verify ID, Set up payouts, then read and sign. The database still refuses an accept without the 18+ check and payouts (`respond_offer`).
6. **The brand** is notified ("Nia joined Embr from your invite link (@name)") and sees the link as Joined with See offer.

## Rules and why

- Talent can't browse, apply or flag interest: a link carries one brand's offer to one person. The brief text and the brand's note are never on the public page.
- The brand books and pays through Embr: the offer is made with `_new_booking` and `fee_for` (flat 10%, none on a founding brand's first booking).
- One link, one person: the first account to use it gets the offer. A link closes when it's used, withdrawn, its brief closes, or the shoot date passes. A joined link can't be withdrawn; the brand withdraws the offer instead.
- Someone who isn't free on the dates (blocked out or already booked) can't take it.
- Brand accounts can't claim a link. A talent who already has an account can add the offer from the page (`claim_invite`).
- Codes are `J-` plus 10 characters from the same 32-character set as other Embr codes.
- Check availability (removed in PR 66) is not used.

## Mobbin references (iOS, checked 2026-12-02)

Brand share sheet:
- [[untitled] invite link sheet](https://mobbin.com/screens/76867252-bc74-47fa-82ad-0157e182bd96): link in a box, Copy and Share pills, uses left, Deactivate.
- [Linktree subscribe link](https://mobbin.com/screens/ec3d13cf-aba0-4467-9305-3f34704a7f08): one link box with Copy beside it.
- [Instacart invite](https://mobbin.com/screens/2919abdd-4dfd-4eed-9f27-55baf10e8469): Share and Copy link, "Link copied" toast.
- [Ultrahuman invite](https://mobbin.com/screens/e0180626-384c-4b42-9314-1dcfa6639f44): what sharing means written under the link.

Invite page:
- [Luma "invited you"](https://mobbin.com/screens/9d434fbd-38f6-4f9c-ac2c-09cb0d4e3b25): who invited you first, one strong button.
- [Instacart "Sam invited you"](https://mobbin.com/screens/2fdd6985-24d8-4f0d-ab20-a29c0de0c6bc): inviter in the heading, primary button, terms under it.
- [Finch invite](https://mobbin.com/screens/6fd8cf44-4d27-47df-8b43-2f7ab077d7b7): "From" the inviter, a card of what you're invited to, expiry under the buttons.
- [Aave invite steps](https://mobbin.com/screens/18693944-da3e-4c34-89f7-8fa736d29389): numbered steps including "verify their identity". Used for "What happens next" and the "Before you can accept" list.

DESIGN_RULES: sheets with a grabber (3), black primary pills and 48px targets (2.2, 6.4), stone link box and panels (6.2), money as a receipt with the total in Bodoni (6.7), no "free" in copy.

## Screenshots

`/mnt/project-files/invite-links/`: invite-make-phone.png, invite-share-phone.png, invite-landing-phone.png (and landing-full.png), invite-offer-steps-phone.png.

## Not built

- A plain solo booking sent straight from the board (no group booking behind it) has no invite button; invite from a brief or a group booking.
- No limit on how many open links a brand makes. Each still works once.
