/**
 * TDD spec for the triage pre-screen derive (design.md D3, tasks.md 3.1/3.3) — written FIRST
 * (red), before `triage.derive.ts` exists. Covers: the idea -> company (by ticker) -> latest study
 * (by companyId) join, degradation to `{ status: 'no-data' }` when the ticker has no company or no
 * backing study (never a fabricated zero), that the debt cell delegates to `deriveDebtTrafficLight`
 * rather than reimplementing it, and the pending-count -> minutes counter.
 */
import '@angular/compiler';
import type { GapFinderInvestmentIdea } from '@src/src/app/aurora.types';
import {
  deriveTriageCounter,
  deriveTriagePrescreen,
  indexCompaniesByTicker,
  selectLatestStudyPerCompany,
  type TriageCompanyInfo,
  type TriageStudySlice,
} from './triage.derive';

function makeIdea(overrides: Partial<GapFinderInvestmentIdea> = {}): GapFinderInvestmentIdea {
  return {
    id: 'idea-1',
    rowId: 1,
    ticker: 'AAPL',
    source: 'dataroma',
    investor: 'Seth Klarman',
    action: 'NEW_BUY',
    capturedAt: '2026-06-01T00:00:00.000Z',
    raw: null,
    isStudied: false,
    discardCategory: null,
    discardComment: null,
    discardedAt: null,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    ...overrides,
  } as GapFinderInvestmentIdea;
}

function makeCompany(overrides: Partial<TriageCompanyInfo> = {}): TriageCompanyInfo {
  return { id: 'company-1', ticker: 'AAPL', name: 'Apple Inc.', reportingCurrency: 'USD', ...overrides };
}

function makeStudy(overrides: Partial<TriageStudySlice> = {}): TriageStudySlice {
  return {
    companyId: 'company-1',
    studyDate: '2026-05-01',
    peTtm: 28.4,
    fcfYield: 3.1,
    netDebtEbitda: 1.2,
    peerMedianNetDebtEbitda: 2.0,
    ...overrides,
  };
}

describe('deriveTriagePrescreen — backed ticker (company + study resolved)', () => {
  it('resolves peTtm/fcfYield/debt from the latest study when the ticker has a company and a study', () => {
    const ideas = [makeIdea()];
    const companies = indexCompaniesByTicker([makeCompany()]);
    const studies = selectLatestStudyPerCompany([makeStudy()]);

    const [row] = deriveTriagePrescreen(ideas, companies, studies);

    expect(row.company).toEqual(makeCompany());
    expect(row.prescreen).toEqual({
      status: 'backed',
      peTtm: 28.4,
      fcfYield: 3.1,
      debt: { level: 'low', relative: 'inline' },
    });
  });

  it('delegates the debt classification to deriveDebtTrafficLight, not a reimplementation', () => {
    // netDebtEbitda=6 (absolute "high"), peerMedian=1 (more than 1 turn above -> "above").
    const ideas = [makeIdea()];
    const companies = indexCompaniesByTicker([makeCompany()]);
    const studies = selectLatestStudyPerCompany([
      makeStudy({ netDebtEbitda: 6, peerMedianNetDebtEbitda: 1 }),
    ]);

    const [row] = deriveTriagePrescreen(ideas, companies, studies);

    expect(row.prescreen).toMatchObject({ debt: { level: 'high', relative: 'above' } });
  });
});

describe('deriveTriagePrescreen — no-data degradation (never a fabricated zero)', () => {
  it('is "no-data" when the ticker resolves to no company', () => {
    const ideas = [makeIdea({ ticker: 'GHOST' })];
    const companies = indexCompaniesByTicker([makeCompany()]); // only AAPL
    const studies = selectLatestStudyPerCompany([makeStudy()]);

    const [row] = deriveTriagePrescreen(ideas, companies, studies);

    expect(row.company).toBeNull();
    expect(row.prescreen).toEqual({ status: 'no-data' });
  });

  it('is "no-data" when the company exists but has no study on record', () => {
    const ideas = [makeIdea()];
    const companies = indexCompaniesByTicker([makeCompany()]);
    const studies = selectLatestStudyPerCompany([]); // no studies at all

    const [row] = deriveTriagePrescreen(ideas, companies, studies);

    expect(row.company).not.toBeNull();
    expect(row.prescreen).toEqual({ status: 'no-data' });
  });
});

describe('selectLatestStudyPerCompany — picks the MOST RECENT study per companyId', () => {
  it('keeps only the newest studyDate per companyId, regardless of input order', () => {
    const older = makeStudy({ studyDate: '2025-01-01', peTtm: 10 });
    const newer = makeStudy({ studyDate: '2026-05-01', peTtm: 20 });

    const byOldFirst = selectLatestStudyPerCompany([older, newer]);
    const byNewFirst = selectLatestStudyPerCompany([newer, older]);

    expect(byOldFirst.get('company-1')?.peTtm).toBe(20);
    expect(byNewFirst.get('company-1')?.peTtm).toBe(20);
  });

  it('keeps studies of different companies independently', () => {
    const a = makeStudy({ companyId: 'company-a', studyDate: '2026-01-01' });
    const b = makeStudy({ companyId: 'company-b', studyDate: '2026-02-01' });

    const result = selectLatestStudyPerCompany([a, b]);

    expect(result.size).toBe(2);
    expect(result.get('company-a')?.companyId).toBe('company-a');
    expect(result.get('company-b')?.companyId).toBe('company-b');
  });
});

describe('indexCompaniesByTicker', () => {
  it('indexes companies by their (unique) ticker', () => {
    const result = indexCompaniesByTicker([
      makeCompany({ ticker: 'AAPL' }),
      makeCompany({ id: 'company-2', ticker: 'MSFT', name: 'Microsoft' }),
    ]);

    expect(result.get('AAPL')?.name).toBe('Apple Inc.');
    expect(result.get('MSFT')?.name).toBe('Microsoft');
  });
});

describe('deriveTriageCounter — pending count -> estimated minutes', () => {
  it('scales linearly from the pending count via the documented MINUTOS_POR_IDEA constant', () => {
    expect(deriveTriageCounter(0)).toEqual({ pending: 0, minutes: 0 });
    // design.md D6 calibrates MINUTOS_POR_IDEA ~= 1.5 against "5 pendientes ~ 7 min"; 5*1.5=7.5
    // rounds (Math.round, half-up) to 8 — close enough to the "~7" approximation in the mockup.
    expect(deriveTriageCounter(5)).toEqual({ pending: 5, minutes: 8 });
  });

  it('rounds to the nearest whole minute', () => {
    // 3 * 1.5 = 4.5 -> rounds to 5 (round-half-up, Math.round semantics).
    expect(deriveTriageCounter(3)).toEqual({ pending: 3, minutes: 5 });
  });
});
