/**
 * Pure pre-screen derive for the V1 triage inbox (design.md D3, tasks.md 3.1-3.3). Joins
 * `idea.ticker -> company (by ticker) -> latest study (by companyId, studyDate DESC)` from three
 * ALREADY-FETCHED, batched query results (no per-idea fetch — design.md "Opción A,
 * frontend-assembly"). A ticker with no matching company OR no backing study degrades to
 * `{ status: 'no-data' }`, rendered as the first-class "— sin dato" chip — NEVER a fabricated zero.
 *
 * The debt traffic-light classification delegates entirely to `deriveDebtTrafficLight` (imported
 * relatively, `workbench/ui/debt-traffic-light/debt.derive.ts`) — this module does not reimplement
 * the absolute/relative bands.
 */
import type { GapFinderInvestmentIdea } from '@src/src/app/aurora.types';
import { deriveDebtTrafficLight, type DebtTrafficLightView } from '../../ui/debt-traffic-light/debt.derive';

/** UI-only heuristic (NOT a business rule): average minutes an analyst spends triaging one idea.
 * Calibrated against the design mockup ("5 pendientes ~ 7 min", design.md D6) — not persisted. */
export const MINUTOS_POR_IDEA = 1.5;

export interface TriageCompanyInfo {
  readonly id: string;
  readonly ticker: string;
  readonly name: string | null;
  readonly reportingCurrency: string | null;
}

/** Scalar slice of `GapFinderStudy` the pre-screen needs — `studyDate` as an ISO/date string, the
 * three ratios the debt traffic-light and PER/FCF cells consume. */
export interface TriageStudySlice {
  readonly companyId: string;
  readonly studyDate: string;
  readonly peTtm: number | null;
  readonly fcfYield: number | null;
  readonly netDebtEbitda: number | null;
  readonly peerMedianNetDebtEbitda: number | null;
}

export interface TriagePrescreenBacked {
  readonly status: 'backed';
  readonly peTtm: number | null;
  readonly fcfYield: number | null;
  readonly debt: DebtTrafficLightView;
}

export interface TriagePrescreenNoData {
  readonly status: 'no-data';
}

export type TriagePrescreen = TriagePrescreenBacked | TriagePrescreenNoData;

export interface TriageRow {
  readonly idea: GapFinderInvestmentIdea;
  readonly company: TriageCompanyInfo | null;
  readonly prescreen: TriagePrescreen;
}

/** `company.ticker` is unique (BR-GAPFINDER-006) — a plain Map keyed by ticker is safe, no
 * collision handling needed. */
export function indexCompaniesByTicker(
  companies: readonly TriageCompanyInfo[],
): Map<string, TriageCompanyInfo> {
  const byTicker = new Map<string, TriageCompanyInfo>();
  for (const company of companies) {
    byTicker.set(company.ticker, company);
  }
  return byTicker;
}

/**
 * Reduces a (possibly unordered) batch of studies to the MOST RECENT one per `companyId`. Sorts
 * defensively by `studyDate` DESC first — mirrors `twoMostRecentStudies`'s own reasoning
 * (`study-comparator.derive.ts`): never trust the caller to have already ordered the page.
 */
export function selectLatestStudyPerCompany(
  studies: readonly TriageStudySlice[],
): Map<string, TriageStudySlice> {
  const newestFirst = [...studies].sort(
    (a, b) => Date.parse(b.studyDate) - Date.parse(a.studyDate),
  );
  const latestByCompanyId = new Map<string, TriageStudySlice>();
  for (const study of newestFirst) {
    if (!latestByCompanyId.has(study.companyId)) {
      latestByCompanyId.set(study.companyId, study);
    }
  }
  return latestByCompanyId;
}

/**
 * The join: for each idea, resolve its company (by ticker) and that company's latest study, then
 * derive the pre-screen. Missing company OR missing study -> `{ status: 'no-data' }` (design.md D3
 * "degradación honesta") — the row still carries `company` (if resolved) so the "Idea" column can
 * show the company name/currency even when there is no study yet.
 */
export function deriveTriagePrescreen(
  ideas: readonly GapFinderInvestmentIdea[],
  companiesByTicker: ReadonlyMap<string, TriageCompanyInfo>,
  latestStudyByCompanyId: ReadonlyMap<string, TriageStudySlice>,
): TriageRow[] {
  return ideas.map((idea) => {
    const company = companiesByTicker.get(idea.ticker) ?? null;
    if (!company) {
      return { idea, company: null, prescreen: { status: 'no-data' } };
    }

    const study = latestStudyByCompanyId.get(company.id);
    if (!study) {
      return { idea, company, prescreen: { status: 'no-data' } };
    }

    return {
      idea,
      company,
      prescreen: {
        status: 'backed',
        peTtm: study.peTtm,
        fcfYield: study.fcfYield,
        debt: deriveDebtTrafficLight(study.netDebtEbitda, study.peerMedianNetDebtEbitda),
      },
    };
  });
}

export interface TriageCounter {
  readonly pending: number;
  readonly minutes: number;
}

/** `N` pending ideas -> `X` estimated triage minutes (`X = round(N * MINUTOS_POR_IDEA)`). Pure —
 * the caller is responsible for counting `isStudied = false AND discardedAt = null` rows. */
export function deriveTriageCounter(pendingCount: number): TriageCounter {
  return { pending: pendingCount, minutes: Math.round(pendingCount * MINUTOS_POR_IDEA) };
}
