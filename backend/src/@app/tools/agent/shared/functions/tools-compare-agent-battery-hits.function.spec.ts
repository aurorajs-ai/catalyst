import { toolsCompareAgentBatteryHits } from './tools-compare-agent-battery-hits.function.js';

const result = (
  versionId: string,
  agentCaseId: string,
  hits: Record<string, boolean> | null,
  error: string | null = null,
) => ({ versionId, agentCaseId, hits, error });

const compare = (results: ReturnType<typeof result>[], threshold = 0) =>
  toolsCompareAgentBatteryHits({
    results,
    candidateVersionId: 'candidate',
    activeVersionId: 'active',
    threshold,
  });

describe('toolsCompareAgentBatteryHits', () => {
  it('counts a field of a case once, by the majority of its repetitions, and marks it unstable', () => {
    const comparison = compare([
      result('candidate', 'c1', { total: true }),
      result('candidate', 'c1', { total: false }),
      result('candidate', 'c1', { total: true }),
      result('active', 'c1', { total: true }),
      result('active', 'c1', { total: true }),
      result('active', 'c1', { total: true }),
    ]);

    expect(comparison.fields).toEqual([
      { field: 'total', cases: 1, candidateHits: 1, activeHits: 1, isUnstable: true },
    ]);
    expect(comparison.worseFields).toEqual([]);
    expect(comparison.hasPassed).toBe(true);
  });

  it('names a field that lost more cases than the threshold, even when the total is better', () => {
    const results = [
      result('candidate', 'c1', { cif: false, date: true, total: true }),
      result('active', 'c1', { cif: true, date: false, total: false }),
    ];

    expect(compare(results).worseFields).toEqual(['cif']);
    expect(compare(results).hasPassed).toBe(false);
    expect(compare(results, 1).worseFields).toEqual([]);
    expect(compare(results, 1).hasPassed).toBe(true);
  });

  it('counts the net loss of a field over the cases', () => {
    const comparison = compare([
      result('candidate', 'c1', { total: false }),
      result('active', 'c1', { total: true }),
      result('candidate', 'c2', { total: true }),
      result('active', 'c2', { total: false }),
    ]);

    expect(comparison.worseFields).toEqual([]);
  });

  it('leaves a case with an error out of hits and misses, and does not pass', () => {
    const comparison = compare([
      result('candidate', 'c1', null, 'provider failed'),
      result('active', 'c1', { total: true }),
      result('candidate', 'c2', { total: true }),
      result('active', 'c2', { total: true }),
    ]);

    expect(comparison.fields).toEqual([
      { field: 'total', cases: 1, candidateHits: 1, activeHits: 1, isUnstable: false },
    ]);
    expect(comparison.errorCases).toBe(1);
    expect(comparison.comparedCases).toBe(1);
    expect(comparison.worseFields).toEqual([]);
    expect(comparison.hasPassed).toBe(false);
  });

  it('does not pass when nothing was compared', () => {
    expect(compare([]).comparedCases).toBe(0);
    expect(compare([]).hasPassed).toBe(false);
    expect(compare([result('candidate', 'c1', { total: true })]).hasPassed).toBe(false);
  });

  it('lists the cases where the versions differ, with their fields, and those with an error', () => {
    const comparison = compare([
      result('candidate', 'same', { total: true }),
      result('active', 'same', { total: true }),
      result('candidate', 'differs', { total: false, date: true }),
      result('active', 'differs', { total: true, date: true }),
      result('candidate', 'failed', null, 'Provider failed'),
      result('active', 'failed', { total: true }),
    ]);

    expect(comparison.differingCases).toEqual([{ agentCaseId: 'differs', fields: ['total'] }]);
    expect(comparison.errorCaseIds).toEqual(['failed']);
  });
});
