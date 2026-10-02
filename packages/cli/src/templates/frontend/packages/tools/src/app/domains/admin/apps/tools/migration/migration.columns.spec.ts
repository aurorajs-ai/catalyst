/**
 * TDD spec for migration status badge columns.
 *
 * Covers (5.3):
 *   - isActive column renders a green badge when true, secondary when false
 *   - isExecuted column renders a blue badge when true, secondary when false
 *   - NO isUpdated/drift column (migration ≠ procedure — D1)
 *   - Badge cells return HTML strings (rendered via [innerHTML]) — no edit affordance
 *
 * Pure unit tests — no Angular TestBed needed; cell functions are plain functions.
 */
import { getMigrationStandaloneColumns } from './migration.columns';

const makeInfo = (value: unknown) => ({
  getValue: <T = unknown>() => value as T,
  row: { original: {} },
});

describe('getMigrationStandaloneColumns — status badge cells (TDD 5.3)', () => {
  const columns = getMigrationStandaloneColumns();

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

  it('isActive cell returns an HTML string (no edit affordance)', () => {
    const cell = col('isActive').cell as (info: ReturnType<typeof makeInfo>) => string;
    expect(typeof cell(makeInfo(true))).toBe('string');
  });

  it('isActive is sortable', () => {
    expect(col('isActive').sortable).toBe(true);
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

  it('isExecuted is sortable', () => {
    expect(col('isExecuted').sortable).toBe(true);
  });

  // ── NO drift/isUpdated column (D1 — migration ≠ procedure) ───────────────

  it('does NOT have an isUpdated column (no drift badge)', () => {
    const isUpdatedCol = columns.find((c) => c.id === 'isUpdated');
    expect(isUpdatedCol).toBeUndefined();
  });

  // ── name column ──────────────────────────────────────────────────────────

  it('name column exists and is searchable', () => {
    expect(col('name').searchable).toBe(true);
  });

  // ── executionOrder column ────────────────────────────────────────────────

  it('executionOrder column exists', () => {
    expect(col('executionOrder')).toBeDefined();
  });

  it('executionOrder is sortable', () => {
    expect(col('executionOrder').sortable).toBe(true);
  });
});
