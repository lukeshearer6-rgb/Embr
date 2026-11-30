# Billie for book now, pay later (R7b)

Question: Luke chose to approach a pay-later partner such as Billie (Decision (Luke, 2026-11-29)). What are Billie's UK terms for a marketplace like Embr, can an unincorporated pilot sign up, who pays the fee, what are the regulatory points, and how does Billie compare with one or two UK alternatives?

Builds on [r7-book-now-pay-later.md](r7-book-now-pay-later.md) (2026-11-28). All sources below were read on 2026-11-29 or 2026-11-30 unless a date is given. This is research, not legal advice. Nothing has been sent and nobody has been contacted.

## Answer in short

- Billie is live for UK sellers and UK business buyers through Stripe, and it supports Stripe Connect platforms and marketplaces, which is what Embr already runs on. The seller is paid up front and Billie carries the buyer's credit and fraud risk.
- Through Stripe the published price is **3.5% + 25p per successful charge** (+2% if currency conversion is needed), and the terms are **"Pay in 30"** (30 days). Billie's own pages mention longer terms (up to 120 days) and an up-to-€100,000 buyer limit, but publish no direct price. So the enquiry should ask whether Embr can get longer terms or a different price by contracting with Billie directly.
- The Stripe route may not need a Billie contract at all: Stripe's docs say you turn on a `billie_payments` capability on the platform and connected accounts. Whether Stripe or Billie will approve it for Embr (talent booking category, unincorporated pilot) is unverified: needs Stripe or Billie to say.
- No source says whether an unincorporated business can be a Billie seller. Billie's contact form asks for a company name. Treat incorporation as a likely requirement until Billie answers.
- Regulation: lending to limited companies is outside FCA consumer-credit rules; lending to sole traders, partnerships under 4 partners or unincorporated associations probably is. Brands that are sole traders may therefore be declined or handled differently. Whether Embr itself needs any permission as the platform in the chain is unverified: needs specialist advice.
- Correction to R7: Hokodo has closed ("Hokodo has ceased trading"), so it should come off the shortlist.

## 1. Billie: what it offers in the UK

| Point | Finding | Source |
|---|---|---|
| UK availability | Stripe: Billie is "available to businesses in Germany, France, the Netherlands, Sweden, Norway, Finland, Austria, Spain, Denmark, Switzerland, and the UK". Customer locations include GB. Domestic only ("✗ Crossborder") | [Stripe docs: Billie](https://docs.stripe.com/payments/billie) |
| UK via Stripe since | Billie press release, 14 May 2025: merchants "can also offer Billie when selling to business customers in ... the United Kingdom" | [Billie press: Stripe general availability](https://www.billie.io/en/press/billie-stripe-b2b-general-availability) |
| Currency | GBP for GB Stripe accounts | Stripe docs (above) |
| Terms via Stripe | "Offer businesses 'Pay in 30' payment terms while getting paid instantly"; press release: "defer a payment for up to 30 days" | Stripe docs; Billie press |
| Terms on Billie's own pages | Buyer page: "flexible terms from 30 to 120 days"; Merchant Machine (updated 8 Jan 2026): terms "ranging from 14 to 120 days" | [Billie buyer page](https://www.billie.io/en/buyer); [Merchant Machine](https://merchantmachine.co.uk/bnpl/billie) |
| Limits | Stripe: maximum "25,000 EUR or 25,000 GBP" per transaction. Billie: buyer credit "up to 100,000 EUR" (a buyer limit, not per payment) | Stripe docs; Billie buyer page |
| Seller paid up front, risk | Stripe: "You are paid the full amount of the purchase up front ... losses from customer credit or customer fraud risk are covered." Billie: "default and fraud risk protection for merchants" | [Stripe: Billie](https://stripe.com/en-cn/payment-method/billie); Billie press |
| Marketplaces | Billie UK: "Offer instant payouts for sellers and flexible payment terms for buyers"; "without any risk for you or your vendors"; "natively embedded with leading PSPs" (Stripe, Adyen, Klarna, Mollie). No fees or requirements on the page; the call to action is "Book a demo" | [Billie UK marketplaces](https://www.billie.io/uk/marketplaces) |
| Platform revenue share | Billie partner page: "Add a new revenue stream by sharing the economics of our payment offering" | [Billie partner page](https://www.billie.io/en/partner) |
| Connect | "Set the billie_payments capability to active on your platform account, and on any connected accounts you want to enable Billie for." Separate charges and transfers is supported (descriptor from the platform) | Stripe docs |
| Buyer cost | "Paying with Billie comes with no fees, interest or lock-in contracts" | Billie buyer page |

## 2. Fees

- Stripe UK price for Billie: "3.5% + 25p per successful charge", "+ 2% if currency conversion is required". [Stripe UK local payment methods pricing](https://stripe.com/gb/pricing/local-payment-methods), read 2026-11-30 (also confirmed 2026-11-28 in R7). Stripe lists this as the merchant's price.
- Worked example using only that published rate: on a £500 balance, 3.5% is £17.50, plus 25p, so £17.75. On £2,000 it is £70.25. (Arithmetic on the cited rate, not an estimate of Embr's volumes.)
- Billie's direct price (outside Stripe): not published. Merchant Machine: "The company doesn't offer a detailed outline of their fees and prices on the website." unverified: needs Billie to quote.
- Embr's own brand fee and the pilot's typical booking value are not used here; see docs/decisions.md for the fee rules.

## 3. Who pays the fee: options for Luke

**Decided: option B.** Brands who choose pay later pay a pay-later charge to cover the Billie fee, so paying now stays cheaper. Decision (Luke, 2026-11-30). The charge's amount and wording are not set yet, and the surcharge-rule check and public-copy approval below still apply.

Billie charges the buyer nothing, so without a charge the fee would land on Embr.

| Option | How it works | For | Against |
|---|---|---|---|
| A. Embr absorbs it | Fee comes out of Embr's brand fee on pay-later bookings | Simplest for brands; strongest selling point; no extra line on the invoice | Cuts Embr's margin on every pay-later booking; at zero cash, Embr must make sure its fee always covers 3.5% + 25p |
| B. Brand pays a pay-later charge | Brands who choose pay later see a separate charge; card payers do not | Embr's margin stays the same; only brands who use it pay | Makes the headline feature cost extra; brands may compare it with paying by card. Whether a surcharge rule applies to a business buyer is unverified: needs checking before any public price |
| C. Built into the brand fee for everyone | One brand fee covers the cost whether or not a brand uses pay later | One clean price; pay later feels free | Card-paying brands carry part of the cost; harder to change later |
| D. Split | Embr and the brand share it, or Embr absorbs it during the pilot and reviews after | Lets the pilot test demand without a price decision | Two prices to explain; still needs a later decision |

Any price or "pay later" wording in public copy needs Luke's approval (CLAUDE.md approval gates) and the ASA delayed-payment guidance check noted in R7.

## 4. Can an unincorporated Embr sign up?

- Stripe's Billie docs require a GB Stripe account and a B2B business model. They say nothing about incorporation. Stripe docs (above).
- Billie's partner contact form has a "Firmenname" (company name) field. That suggests a company, but no page states a rule. Billie partner page (above).
- Stripe's Billie docs list "General Services" (MCC 1520) as a prohibited category (R7, Stripe docs). Which category Embr falls under is unverified: needs Stripe to say.
- Decision (Luke, 2026-11-26): Embr stays a pilot until Luke pays for incorporation. So the enquiry should say plainly that Embr is pre-incorporation and ask what Billie needs.

## 5. Regulation

- GOV.UK: "You do not need to be authorised if you only offer credit to another business, unless your customer is: a sole trader; a partnership with fewer than 4 partners; an unincorporated association. If you offer credit to these customers, you probably need to be authorised." [GOV.UK: Offering credit to consumers](https://www.gov.uk/offering-credit-consumers-law) (updated 2026-11-18).
- Legislation: a business-purpose credit agreement is exempt where credit exceeds £25,000 and is "wholly or predominantly" for business (art 60C(3)), or is £25,000 or less and "wholly" for business (art 60C(4)). [SI 2001/544 art 60C](https://legislation.gov.uk/uksi/2001/544/article/60C/2022-07-30/data.html) (2022-07-30 version; later amendments not checked).
- FCA BNPL rules: the FCA "started regulating Deferred Payment Credit (DPC) ... on 15 July 2026". The page is framed around consumers and does not say it covers B2B. It also says "Broking of DPC agreements is exempt from regulation." [FCA: Regulating BNPL](https://www.fca.org.uk/firms/regulating-buy-now-pay-later/printable/print) (updated 15 July 2026).
- What this means (not a legal conclusion): the lender is Billie, not Embr. Billie's handling of sole-trader brands, and Billie's own UK regulatory status, are unverified: ask Billie. Embr's own position as the platform: unverified: needs specialist advice (could be added to the BPP enquiry, Luke's call).

## 6. Brief comparison with UK alternatives

| | Billie (via Stripe) | Mondu | Two |
|---|---|---|---|
| UK | Yes, since at least 14 May 2025 | UK launch 31 Mar 2023 ([Mondu blog](https://www.mondu.ai/blog/mondu-expands-into-uk/)); registered with the FCA ([Finextra](https://finextra.com/newsarticle/43154/b2b-bnpl-player-mondu-registers-with-fca-and-goes-live-in-uk), undated) | Says it serves UK SMB and enterprise ([Two guide](https://www.two.inc/resources/two-cents-blog/the-ultimate-2026-guide-to-b2b-buy-now-pay-later-providers-in-the-uk-enterprise-smb), 21 Jul 2026, Two's own marketing) |
| Terms | Pay in 30 (Stripe) | 30, 45, 60 or 90 days, or 3, 6, 12 monthly instalments (Mondu blog) | "usually on 30/60/90-day net terms or in installments" (Two guide) |
| Seller fee | 3.5% + 25p (Stripe UK) | Not published: "Exact costs are currently unclear" ([Finder](https://www.finder.com/uk/mondu), commission-earning site) | Not published |
| Paid up front / risk | Yes / provider (Stripe) | Paid up front, default protection (Finder) | "fully non-recourse on every order" (Two guide) |
| Seller eligibility | Not stated | "supports all types of businesses, including sole proprietors" (Finder) | Not stated |
| Marketplaces | Yes, Connect supported | "enables B2B merchants and marketplaces" (Finder); Stripe route is invite-only early access (R7) | Has a marketplaces page, no detail |
| Fit with Embr's code | Best: already on Stripe Connect | Stripe early access only | Separate integration |

Hokodo: "Hokodo has ceased trading" and "In late 2025, we made the decision to wind down." [FinTech Futures](https://www.fintechfutures.com/b2b-b2c-payments/uk-fintech-hokodo-closes-down-founders-launch-new-venture-liquidity-lab) (article undated). Remove from the R7 shortlist.

## 7. Design points that carry over to D5 (from R7)

- Billie does not support off-session payments, so the current saved-card charge at auto sign-off cannot be reused. The brand would pick pay later at booking or at the balance step while present. Manual capture is supported.
- Disputes: Stripe "immediately withholds the disputed amount from your balance" and the merchant has 35 days to respond. If talent are already paid, Embr carries that gap. Who absorbs it is still Luke's call (R7 decision 3).
- A Stripe test-mode trial of Billie is allowed under the approval gates and would settle whether the capability can be turned on for Embr's test account.

## Questions for Billie (used in the enquiry draft)

1. Can a pre-incorporation pilot apply, and what do you need from us now and at incorporation?
2. Do you offer longer terms (60 or 90 days) or a different price if we contract with you directly instead of through Stripe?
3. Is a talent booking marketplace an accepted category, and does the platform-revenue share apply?
4. Do you accept sole-trader and partnership buyers in the UK, and under what limits?
5. How do disputes and refunds work once we have already paid the creative?
6. What is your UK regulatory status for B2B lending?

## Unverified / to measure

- Billie's direct (non-Stripe) price and whether longer UK terms are available.
- Whether an unincorporated business can be a Billie seller.
- Embr's merchant category with Stripe and Billie.
- Billie's UK regulatory status and handling of sole-trader buyers.
- Mondu's and Two's fees and UK eligibility.
- Whether a surcharge rule applies to a pay-later charge for business buyers (option B).

## Verification

Each finding was read on the live page by a separate fetch on 2026-11-29/30 and quoted verbatim. The Stripe UK Billie fee row was checked in the verbatim page text (an automated summary of the page missed it, as in R7). Conflict noted: 30-day terms (Stripe, press) versus 30 to 120 days (Billie's buyer page), resolved by treating 30 days as the Stripe-route term and asking Billie about longer terms.
