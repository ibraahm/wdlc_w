# World Direct Link - Brand & Communications Guide

For anyone writing for the website, press releases, social media, agent signs or partner and bank materials.

## Position

**Licensed since 1999, in person, in your neighborhood.**

Big apps compete on price and speed. We compete on trust: a licensed money transmitter with a long record, and authorized agents customers can visit in person.

## Brand line

**Sending money home since 1999.**

This is the only brand line. Use it on the website, agent signs, press releases and social profiles, and don't make up variations.

## Proof points

Use only these facts, worded the same way. Each one can be checked.

| Fact | Wording |
|---|---|
| License | Licensed money transmitter |
| Registration | FinCEN-registered Money Services Business |
| NMLS | NMLS #1119263 (link to the NMLS Consumer Access record) |
| Coverage | Licensed in [N] U.S. jurisdictions - the website counts these from the license list |
| History | Founded November 2, 1999, in Georgia. Formerly North American Money Transfer, Inc. (renamed 2018) |
| Headquarters | Stone Mountain, Georgia |

On the website, the proof bar (`ProofBar` in `apps/web/src/components/ui.tsx`) shows these facts on key pages. Change the facts in `apps/web/src/lib/site.ts` and the proof bar, press kit and footer all update together.

## Name

- On first mention, write "World Direct Link, Corp.". After that, write "World Direct Link".
- Don't shorten the name to "WDL" in published copy.

## Tone

Calm, institutional and family-first. Write so that a customer, a bank and a regulator would all be comfortable with it.

## Wording rules

| Do | Don't |
|---|---|
| Say "customers" and "families" | Describe customers by nationality, immigration status or background ("immigrant", "refugee", "diaspora", "migrants", "people working in the U.S.") |
| Name destination countries ("send money to Somalia") | Say "the Somali community", "Kenyans abroad" and similar |
| State facts that can be checked | Make unverifiable claims ("fastest", "cheapest", "best rates") |
| Say "typically" or "usually" for timing | Use percentages or guarantees for speed or reliability |
| Write " - " (spaced hyphen) | Use em dashes |
| Point to the licenses page for regulatory detail | Promise outcomes, or describe compliance in marketing copy |

Published statistics about remittances (World Bank, IFAD, central banks) are fine when the source and year are shown next to them. Never present them as World Direct Link figures.

## Approved company description

> World Direct Link, Corp. is a state-licensed money transmitter and FinCEN-registered Money Services Business (NMLS ID 1119263), headquartered in Stone Mountain, Georgia. Founded in 1999, the company helps customers in the United States send money to their families in Somalia, Kenya and other countries through authorized agent locations and established payout partners. Learn more at worlddirectlink.com.

One line:

> World Direct Link, Corp. is a licensed U.S. money transmitter (NMLS 1119263) that has helped customers send money to their families since 1999.

The live versions are on the press kit page (`/press-kit`). There, the destination countries come from the network map.

## Colours

| Name | Hex | Use |
|---|---|---|
| Navy | `#0B1F3A` | Primary - headers, dark sections, text on light backgrounds |
| Gold | `#C8960C` | Accent - brand line, highlights, calls to action on navy |
| Ivory | `#FAFAF7` | Page background |

## Where things live

- **Trust & Safety hub:** `/trust`. It links licenses, compliance, fraud, complaints and privacy.
- **Press kit:** `/press-kit`
- **Newsroom:** `/news`, and `/news?type=press` for press releases.
- **Social profiles:** Admin → Settings → Website → Social profiles. They are shown in the footer and in search-engine data.

## PR calendar

Do one post and one social graphic for each:

- **June 16:** International Day of Family Remittances
- Ramadan and Eid
- **Back-to-school:** school-fee season
- Year-end holidays
- Kenya and Somalia national days
- **November 2:** company anniversary
