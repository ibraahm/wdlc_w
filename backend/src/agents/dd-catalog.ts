import { enumOf } from '../common/enum-of';

/**
 * Agent Due Diligence document catalog - the canonical 19-item checklist,
 * transcribed from the company's "Agent Due Diligence File Checklist"
 * (BSA/AML & MSB Compliance Program v6.40, board-approved 2025-10-10).
 *
 * Each agent DD file is seeded with exactly these rows. Files live in Dropbox;
 * this catalog drives the in-app register that tracks presence, expiry, status,
 * notes, and a Dropbox reference per document.
 *
 * `hasExpiry: false` mirrors the source form, where the Signed Application,
 * EIN/Taxpayer ID, and Anticipated Volume Form have no expiry column.
 * `businessOnly: true` items are not required for INDIVIDUAL agents.
 */
export type DDSection = 'DOCUMENTATION' | 'COMPLIANCE' | 'ONGOING';

// How the date stored against a document is interpreted:
//   EXPIRY   - the document's own expiration date (e.g. a government ID,
//              business license). The status counts down to that date.
//   RECEIVED - the date the document/screening was obtained. There is no
//              expiry; instead a recheck is due `recheckMonths` after receipt
//              (per compliance policy). If `recheckMonths` is omitted it is a
//              one-time record (received date kept, never flagged).
//   NONE     - no date applies; present = complete (e.g. signed application).
export type DDDateBasis = 'EXPIRY' | 'RECEIVED' | 'NONE';

interface DDCatalogItem {
  code: string; // stable row key r0..r18
  section: DDSection;
  label: string;
  dateBasis: DDDateBasis;
  // Recheck cadence in months for RECEIVED items that recur (policy-driven):
  // the next recheck is due this many months after the date received.
  recheckMonths?: number;
  businessOnly?: boolean;
  // Risk-based cadence: when true, the recheck interval is driven by the file's
  // risk rating (see RISK_RECHECK_MONTHS) instead of the fixed recheckMonths,
  // so higher-risk agents are re-reviewed sooner - per the checklist legend
  // ("risk-based; high/medium every 3-6 months").
  riskBased?: boolean;
  // Operating-critical: a document whose absence or lapse means the agent
  // should not be actively transacting (license, contract, ID, sanctions
  // screening, AML/BSA training). Drives the "critical issues" escalation so a
  // lapsed critical item stands out from an administrative one.
  critical?: boolean;
}

export const DD_CATALOG: DDCatalogItem[] = [
  // 1. DOCUMENTATION
  { code: 'r0', section: 'DOCUMENTATION', label: 'Signed application', dateBasis: 'NONE' },
  { code: 'r1', section: 'DOCUMENTATION', label: 'Business license & permit (if applicable)', dateBasis: 'EXPIRY', businessOnly: true, critical: true },
  { code: 'r2', section: 'DOCUMENTATION', label: 'Signed agent agreement (state-specific sections highlighted)', dateBasis: 'RECEIVED', critical: true },
  { code: 'r3', section: 'DOCUMENTATION', label: 'EIN / Taxpayer ID', dateBasis: 'NONE' },
  { code: 'r4', section: 'DOCUMENTATION', label: 'Proof of physical premises (in authorized delegate / business name)', dateBasis: 'RECEIVED' },
  { code: 'r5', section: 'DOCUMENTATION', label: 'Valid government ID (per principal)', dateBasis: 'EXPIRY', critical: true },

  // 2. COMPLIANCE DOCUMENTATION — INITIAL onboarding screening. The date is the
  // date received; these are one-time records (no recheck here). The recurring
  // re-screens/renewals live in the Ongoing due diligence section below.
  { code: 'r6', section: 'COMPLIANCE', label: 'OFAC screening - all employees with transaction access', dateBasis: 'RECEIVED', critical: true },
  { code: 'r7', section: 'COMPLIANCE', label: 'Adverse media screening (per principal)', dateBasis: 'RECEIVED' },
  { code: 'r8', section: 'COMPLIANCE', label: 'Background check and credit report (per principal)', dateBasis: 'RECEIVED' },
  { code: 'r9', section: 'COMPLIANCE', label: 'BSA training (initial)', dateBasis: 'RECEIVED' },
  { code: 'r10', section: 'COMPLIANCE', label: 'AML acknowledgement form', dateBasis: 'RECEIVED', critical: true },
  { code: 'r11', section: 'COMPLIANCE', label: 'Anticipated volume form', dateBasis: 'NONE' },

  // 3. ONGOING DUE DILIGENCE (date = last completed; recheck per cadence)
  { code: 'r12', section: 'ONGOING', label: 'BSA training (periodic - annual)', dateBasis: 'RECEIVED', recheckMonths: 12, critical: true },
  { code: 'r13', section: 'ONGOING', label: 'AML acknowledgement renewal (annual)', dateBasis: 'RECEIVED', recheckMonths: 12 },
  { code: 'r14', section: 'ONGOING', label: 'OFAC re-screen (annual)', dateBasis: 'RECEIVED', recheckMonths: 12, critical: true },
  { code: 'r15', section: 'ONGOING', label: 'Location verification (Google Maps)', dateBasis: 'RECEIVED', recheckMonths: 12 },
  { code: 'r16', section: 'ONGOING', label: 'Agent visit & onsite review report (risk-based; high/medium every 3–6 months)', dateBasis: 'RECEIVED', recheckMonths: 6, riskBased: true },
  { code: 'r17', section: 'ONGOING', label: 'Credit / financial review (annual)', dateBasis: 'RECEIVED', recheckMonths: 12 },
  { code: 'r18', section: 'ONGOING', label: 'Annual review summary', dateBasis: 'RECEIVED', recheckMonths: 12 },
];

// Risk-based recheck cadence (months) for items flagged `riskBased`. Derived
// from the checklist legend ("risk-based; high/medium every 3-6 months"); LOW
// defaults to annual. Adjustable by compliance without touching status logic.
export const RISK_RECHECK_MONTHS: Record<RiskRating, number> = { HIGH: 3, MEDIUM: 6, LOW: 12 };

/**
 * Effective recheck cadence for an item given the file's risk rating. Risk-based
 * items resolve their interval from the rating; everything else uses the fixed
 * catalog cadence. Falls back to the fixed cadence when the file is unrated.
 */
export function recheckMonthsFor(
  item: Pick<DDCatalogItem, 'riskBased' | 'recheckMonths'> | undefined,
  riskRating?: string | null,
): number | undefined {
  if (!item) return undefined;
  if (item.riskBased && riskRating && riskRating in RISK_RECHECK_MONTHS) {
    return RISK_RECHECK_MONTHS[riskRating as RiskRating];
  }
  return item.recheckMonths;
}

const CATALOG_BY_CODE = new Map(DD_CATALOG.map((item) => [item.code, item]));

/**
 * How a document's date is read: what the stored date means and how often it
 * must be renewed under the file's risk rating. A code that is no longer in
 * the catalog is treated as a plain expiry-dated document.
 */
export function docPolicy(code: string, riskRating?: string | null) {
  const item = CATALOG_BY_CODE.get(code);
  return {
    item,
    dateBasis: item?.dateBasis ?? ('EXPIRY' as DDDateBasis),
    recheckMonths: recheckMonthsFor(item, riskRating),
  };
}

/** Lifecycle stages for an agent DD file (application → ongoing → offboarding). */
export const DD_STAGES = [
  'APPLICATION', // lead received, not yet in review
  'UNDER_REVIEW', // application being assessed
  'DD_IN_PROGRESS', // approved-to-onboard; collecting DD documents
  'ACTIVE', // fully onboarded, in good standing
  'SUSPENDED', // temporarily halted (e.g. expired critical docs)
  'TERMINATED', // offboarded
  'REJECTED', // application/onboarding declined
] as const;
export type DDStage = (typeof DD_STAGES)[number];
export const DD_STAGE = enumOf(DD_STAGES);

// Valid stage transitions. Drives both server validation and the guided
// next-step actions in the UI. ACTIVE additionally requires activation blockers
// to be cleared (enforced separately).
export const STAGE_TRANSITIONS: Record<DDStage, DDStage[]> = {
  APPLICATION: ['UNDER_REVIEW', 'REJECTED'],
  UNDER_REVIEW: ['DD_IN_PROGRESS', 'APPLICATION', 'REJECTED'],
  DD_IN_PROGRESS: ['ACTIVE', 'UNDER_REVIEW', 'SUSPENDED', 'REJECTED'],
  ACTIVE: ['SUSPENDED', 'TERMINATED'],
  SUSPENDED: ['ACTIVE', 'DD_IN_PROGRESS', 'TERMINATED'],
  TERMINATED: [],
  REJECTED: ['UNDER_REVIEW'],
};

export function allowedNextStages(from: string): DDStage[] {
  return STAGE_TRANSITIONS[from as DDStage] ?? [];
}

export const RISK_RATINGS = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type RiskRating = (typeof RISK_RATINGS)[number];

/** Per the checklist legend. */
export const DD_DOC_STATUSES = ['OK', 'EXPIRING', 'EXPIRED', 'MISSING', 'NA'] as const;
export type DDDocStatus = (typeof DD_DOC_STATUSES)[number];
export const DD_DOC_STATUS = enumOf(DD_DOC_STATUSES);
