# Phase 0 — Approved Content and Governance Checklist

**Status:** Draft / awaiting authorised Foundation sign-off

Phase 0 does not authorise any facts for public launch until each applicable item in this checklist is marked **Approved** by an authorised Foundation representative.

## Source records reviewed

- `MUTANDA_FOUNDATION_HOMEPAGE_AND_ABOUT_US_CONTENT.pdf`
- `MUTANDA_FOUNDATION_WEBSITE_DEVELOPER_BRIEF.pdf`
- `spec.md`
- `context.md`
- `build_phases.md`
- `IMG-20261121-WA0000(1).jpg`

The supplied logo is stored at `assets/logo/mutanda-logo.png`.

## Identity and brand

| Item | Prepared record | Verification status | Action required before launch |
|---|---|---|---|
| Official name | MUTANDA FOUNDATION – UGANDA | Source-confirmed across all supplied materials | Written Foundation approval |
| Motto | Empowered Youth, Prosperous Communities, A Greater Uganda. | Source-confirmed | Written Foundation approval |
| Primary colours | Navy blue `#0B1F44`; gold `#D4AF37` | Spec-confirmed | Foundation approval |
| Logo | Official circular EST. 2021 logo | Supplied asset converted to PNG without resizing from 1080 × 1080 | Verify against the original approved master |
| Constitution adoption date | 21 January 2021 | Referenced in supplied brief only | Confirm against authenticated Constitution records |
| Establishment year | EST. 2021 | Visible on supplied logo and brief | Confirm consistency with constitution |

## Homepage and About Us copy

The approved-drafting text below is in `MUTANDA_FOUNDATION_HOMEPAGE_AND_ABOUT_US_CONTENT.pdf`.

| Content | Status | Required approval |
|---|---|---|
| Welcome introduction | Drafted in source brief | Constitution and authorised representative |
| Vision | Drafted in source brief | Constitution and authorised representative |
| Mission | Drafted in source brief | Constitution and authorised representative |
| Six programme areas | Drafted in source brief | Constitution and authorised representative |
| Join Us call to action | Drafted in source brief | Authorised representative |
| Background and establishment rationale | Drafted in source brief | Constitution and authorised representative |
| Objectives 1–10 | Drafted in source brief | Constitution and authorised representative |
| Eight core values | Drafted in source brief | Constitution and authorised representative |
| Approach and commitment | Drafted in source brief | Constitution and authorised representative |

The homepage and About Us copy must not be published until the source wording is checked against the Constitution and approved by an authorised representative.

## Records that remain placeholders

| Record | Placeholder/position |
|---|---|
| Founder personal inspiration and founding story | **Do not publish.** “To be added after the Founder supplies and confirms the story.” |
| Founder profile photo | **Missing — do not use an invented or unrelated photograph.** |
| Board of Directors names, titles and photos | **Missing — publish only confirmed appointments.** |
| Executive and governance names, titles and photos | **Missing — publish only confirmed appointments.** |
| Partner and donor names, descriptions and logos | **Missing / unconfirmed — do not display.** |
| Exact office address | **To be confirmed — do not publish as fact.** |
| Official social media URLs | **Missing — do not infer or link guessed accounts.** |
| Constitution and legal/registration details | **Missing — do not publish registration or legal claims.** |
| Projects, beneficiary counts, achievements and financial figures | **Missing — do not invent or publish unverified claims.** |

## Contact and domain information

| Item | Prepared record | Status | Launch action |
|---|---|---|---|
| Telephone | `0709458391` | Supplied; unconfirmed | Reconfirm by the Foundation |
| Public email | `info@mutandafoundation.org` | Proposed and explicitly inactive until activated | Set up domain/email and test delivery |
| Domain | `mutandafoundation.org` | Proposed; not verified as owned | Confirm ownership and purchase/activate DNS |
| Office location | Exact address not supplied | Placeholder | Obtain approved address |
| Social links | URLs not supplied | Placeholder | Obtain approved official account URLs |

## Staff administration

| Decision | Status | Required information |
|---|---|---|
| Primary admin | Pending | Supabase Auth email and authorised name |
| Editor accounts | Pending | Approved staff email addresses to promote after signup |
| Public sign-up | Required | Enable Supabase Auth email/password signup and email confirmation; new accounts receive only the `user` role |
| Initial admin role assignment | Pending | Bootstrap the primary admin in Supabase Auth and insert the matching `admin` profile; the admin can promote later accounts from the website |

No staff account details have been supplied or fabricated in this repository.

## Contact form delivery

The repository must not go live with an untested form delivery path.

| Option | Status | Decision |
|---|---|---|
| Supabase `contact_inquiries` table | Specified in the source requirements | Pending implementation and RLS verification |
| Email notification | No provider or credentials supplied | Select EmailJS, Web3Forms, Resend Edge Function, or other approved service |

The selected delivery method and privacy requirements must be signed off before public launch.

## Public launch blockers

- [ ] Constitution compared with Homepage and About Us copy
- [ ] Written approval obtained from an authorised representative
- [ ] Office address confirmed
- [ ] Telephone reconfirmed
- [ ] Proposed domain ownership/DNS and email activation confirmed
- [ ] Approved social media URLs supplied
- [ ] Founder story and profile photo supplied and approved
- [ ] Board, Executive and Governance names/titles/photos supplied and approved
- [ ] Partners/donors confirmed or intentionally omitted
- [ ] Primary admin and editor accounts confirmed
- [ ] Contact form delivery provider approved and tested
- [ ] Logo master formally approved

## Approval record

| Role | Name | Signature/approval | Date |
|---|---|---|---|
| Authorised Foundation representative | __________________ | __________________ | __________ |
| Domain/communications contact | __________________ | __________________ | __________ |
| Website project approver | __________________ | __________________ | __________ |

**Phase 0 exit criterion:** The approved content checklist has written approval and every launch blocker is resolved or intentionally retained as a clearly marked placeholder. A signed checklist is required before the public site copy is considered launch-ready.
