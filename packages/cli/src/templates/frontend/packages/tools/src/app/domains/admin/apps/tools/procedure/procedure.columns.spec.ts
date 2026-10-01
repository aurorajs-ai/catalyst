/**
 * TDD spec for procedure status badge columns.
 *
 * Covers (5.3):
 *   - isActive column renders a green badge when true, secondary when false
 *   - isExecuted column renders a blue badge when true, secondary when false
 *   - isUpdated column renders a destructive badge when true (drift), secondary when false (clean)
 *   - Badge cells return HTML strings (rendered via [innerHTML]) — no edit affordance
 *
 * Pure unit tests — no Angular TestBed needed; cell functions are plain functions.
 */
import { getProcedureStandaloneColumns } from './procedure.columns';

const makeInfo = (value: unknown) => ({
  getValue: <T = unknown>() => value as T,
  row: { original: {} },
});

describe('getProcedureStandaloneColumns — status badge cells (TDD 5.3)', () => {
  const columns = getProcedureStandaloneColumns();

  const col = (id: string) => {
    const found = columns.find((c) => c.id === id);
    if (!found) throw new Error(`Column "${id}" not found`);
    return found;
  };

  // ── isActive ──────────────────────────────────────────────────────────────

  it('isActive column exists', () => {
    expect(col('isActive')).toBeDefined();
  });

  it('isActive true → cell contains green indicator classes', () => {
    const cell = col('isActive').cell as (info: ReturnType<typeof makeInfo>) => string;
    const html = cell(makeInfo(true));
    expect(html).toContain('bg-green');
  });

  it('isActive false → cell does NOT contain green indicator classes (secondary style)', () => {
    const cell = col('isActive').cell as (info: ReturnType<typeof makeInfo>) => string;
    const html = cell(makeInfo(false));
    expect(html).not.toContain('bg-green');
  });

  it('isActive cell returns an HTML string, not a component (no textarea/input edit affordance)', () => {
    const cell = col('isActive').cell as (info: ReturnType<typeof makeInfo>) => string;
    expect(typeof cell(makeInfo(true))).toBe('string');
  });

  // ── isExecuted ────────────────────────────────────────────────────────────

  it('isExecuted column exists', () => {
    expect(col('isExecuted')).toBeDefined();
  });

  it('isExecuted true → cell contains blue indicator classes', () => {
    const cell = col('isExecuted').cell as (info: ReturnType<typeof makeInfo>) => string;
    const html = cell(makeInfo(true));
    expect(html).toContain('bg-blue');
  });

  it('isExecuted false → cell does NOT contain blue indicator classes', () => {
    const cell = col('isExecuted').cell as (info: ReturnType<typeof makeInfo>) => string;
    const html = cell(makeInfo(false));
    expect(html).not.toContain('bg-blue');
  });

  // ── isUpdated (drift) ─────────────────────────────────────────────────────

  it('isUpdated column exists', () => {
    expect(col('isUpdated')).toBeDefined();
  });

  it('isUpdated true (drift) → cell contains red/destructive indicator classes', () => {
    const cell = col('isUpdated').cell as (info: ReturnType<typeof makeInfo>) => string;
    const html = cell(makeInfo(true));
    expect(html).toContain('bg-red');
  });

  it('isUpdated false (clean) → cell does NOT contain red/destructive indicator classes', () => {
    const cell = col('isUpdated').cell as (info: ReturnType<typeof makeInfo>) => string;
    const html = cell(makeInfo(false));
    expect(html).not.toContain('bg-red');
  });

  it('isUpdated true includes a "Drift" label fallback', () => {
    const cell = col('isUpdated').cell as (info: ReturnType<typeof makeInfo>) => string;
    const html = cell(makeInfo(true));
    expect(html).toContain('Drift');
  });

  it('isUpdated false includes a "Clean" label fallback', () => {
    const cell = col('isUpdated').cell as (info: ReturnType<typeof makeInfo>) => string;
    const html = cell(makeInfo(false));
    expect(html).toContain('Clean');
  });

  // ── column flags ──────────────────────────────────────────────────────────

  it('isActive is sortable', () => {
    expect(col('isActive').sortable).toBe(true);
  });

  it('isExecuted is sortable', () => {
    expect(col('isExecuted').sortable).toBe(true);
  });

  it('isUpdated is sortable', () => {
    expect(col('isUpdated').sortable).toBe(true);
  });
});
