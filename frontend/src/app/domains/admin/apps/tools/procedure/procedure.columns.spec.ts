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

describe('getProcedureStandaloneColumns — typed filters', () => {
  const columns = getProcedureStandaloneColumns();
  const filterOf = (id: string) => columns.find((column) => column.id === id)?.filter;

  it('declares the filter type each property type implies', () => {
    expect(filterOf('name')).toEqual({ type: 'text' });
    expect(filterOf('type')).toEqual({
      type: 'enum',
      options: ['FUNCTION', 'PROCEDURE', 'TRIGGER'],
      i18nPrefix: 'tools.procedure.Type',
    });
    expect(filterOf('version')).toEqual({ type: 'number' });
    expect(filterOf('rowId')).toEqual({ type: 'number' });
    expect(filterOf('isActive')).toEqual({ type: 'boolean' });
    expect(filterOf('isExecuted')).toEqual({ type: 'boolean' });
    expect(filterOf('isUpdated')).toEqual({ type: 'boolean' });
    expect(filterOf('executedAt')).toEqual({ type: 'dateTime' });
    expect(filterOf('checkedAt')).toEqual({ type: 'dateTime' });
  });

  it('gives every filterable column a filter', () => {
    const missing = columns.filter((column) => column.filterable && !column.filter);
    expect(missing.map((column) => column.id)).toEqual([]);
  });
});
