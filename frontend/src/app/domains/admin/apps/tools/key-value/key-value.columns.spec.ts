/**
 * TDD spec for SECRET masking in the key-value value column.
 *
 * Tests the `cell` function of the `value` column directly — no Angular TestBed
 * needed because the masking logic is a pure function of row.original.type and
 * the cell value.
 *
 * Covers:
 *   - Hardening item: SECRET rows render a fixed mask, not the ciphertext
 *   - Non-SECRET rows render the raw value as-is
 *   - Null/undefined values render as empty string for non-SECRET rows
 */
import { ToolsKeyValueTypeEnum } from '@src/src/app/aurora.types';
import { getKeyValueStandaloneColumns } from './key-value.columns';

const SECRET_MASK = '••••••••';

/** Minimal CellContext mock sufficient for the value column cell function. */
const makeInfo = (value: string | null | undefined, type: ToolsKeyValueTypeEnum) => ({
  getValue: <T = unknown>() => value as T,
  row: {
    original: {
      type,
      value,
      // other required fields — not used by the cell function
    },
  },
});

describe('getKeyValueStandaloneColumns — value column cell (SECRET masking)', () => {
  const columns = getKeyValueStandaloneColumns();
  const valueColumn = columns.find((c) => c.id === 'value');

  it('value column exists in the column definitions', () => {
    expect(valueColumn).toBeDefined();
  });

  // ── SECRET rows → masked ────────────────────────────────────────────────────

  it('renders the mask for a SECRET row regardless of cell value', () => {
    const cellFn = valueColumn!.cell as (info: ReturnType<typeof makeInfo>) => string;
    const result = cellFn(makeInfo('encryptedCiphertext', ToolsKeyValueTypeEnum.SECRET));
    expect(result).toBe(SECRET_MASK);
  });

  it('renders the mask even when the SECRET value is empty', () => {
    const cellFn = valueColumn!.cell as (info: ReturnType<typeof makeInfo>) => string;
    const result = cellFn(makeInfo('', ToolsKeyValueTypeEnum.SECRET));
    expect(result).toBe(SECRET_MASK);
  });

  it('renders the mask even when the SECRET value is null', () => {
    const cellFn = valueColumn!.cell as (info: ReturnType<typeof makeInfo>) => string;
    const result = cellFn(makeInfo(null, ToolsKeyValueTypeEnum.SECRET));
    expect(result).toBe(SECRET_MASK);
  });

  // ── Non-SECRET rows → raw value passthrough ─────────────────────────────────

  it('renders the raw value for STRING type', () => {
    const cellFn = valueColumn!.cell as (info: ReturnType<typeof makeInfo>) => string;
    const result = cellFn(makeInfo('hello', ToolsKeyValueTypeEnum.STRING));
    expect(result).toBe('hello');
  });

  it('renders the raw value for NUMBER type', () => {
    const cellFn = valueColumn!.cell as (info: ReturnType<typeof makeInfo>) => string;
    const result = cellFn(makeInfo('42', ToolsKeyValueTypeEnum.NUMBER));
    expect(result).toBe('42');
  });

  it('renders the raw value for BOOLEAN type', () => {
    const cellFn = valueColumn!.cell as (info: ReturnType<typeof makeInfo>) => string;
    const result = cellFn(makeInfo('true', ToolsKeyValueTypeEnum.BOOLEAN));
    expect(result).toBe('true');
  });

  it('renders the raw value for OBJECT type', () => {
    const cellFn = valueColumn!.cell as (info: ReturnType<typeof makeInfo>) => string;
    const result = cellFn(makeInfo('{"a":1}', ToolsKeyValueTypeEnum.OBJECT));
    expect(result).toBe('{"a":1}');
  });

  it('renders the raw value for ARRAY type', () => {
    const cellFn = valueColumn!.cell as (info: ReturnType<typeof makeInfo>) => string;
    const result = cellFn(makeInfo('[1,2]', ToolsKeyValueTypeEnum.ARRAY));
    expect(result).toBe('[1,2]');
  });

  it('renders empty string when value is null for non-SECRET type', () => {
    const cellFn = valueColumn!.cell as (info: ReturnType<typeof makeInfo>) => string;
    const result = cellFn(makeInfo(null, ToolsKeyValueTypeEnum.STRING));
    expect(result).toBe('');
  });

  // ── Column flags: value must NOT be searchable, exportable, or sortable ─────

  it('value column is NOT searchable', () => {
    expect(valueColumn!.searchable).toBeFalsy();
  });

  it('value column is NOT exportable', () => {
    expect(valueColumn!.exportable).toBeFalsy();
  });

  it('value column is NOT sortable', () => {
    expect(valueColumn!.sortable).toBeFalsy();
  });

  it('value column remains visible (filterable stays true)', () => {
    expect(valueColumn!.filterable).toBe(true);
  });
});
