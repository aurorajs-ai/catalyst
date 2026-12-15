import { DateCell, type DataTableColumnDef } from '@aurora';
import { type TranslocoService } from '@jsverse/transloco';
import { type AutomationRulesEngineDecision } from '@src/src/app/aurora.types';
import { getRulesEngineDecisionStandaloneColumns } from './rules-engine-decision.columns';

type Column = DataTableColumnDef<AutomationRulesEngineDecision>;
type Accessor = { accessorFn: (row: unknown) => string };

const columns = getRulesEngineDecisionStandaloneColumns({
  translator: { translate: (key: string) => key } as unknown as TranslocoService,
});

const columnOf = (id: string): Column => columns.find((c) => c.id === id)!;

describe('rules-engine-decision.columns', () => {
  it('Date: createdAt, sortable, never filtered, rendered as a date and time', () => {
    const column = columnOf('createdAt') as Column & {
      cell: () => { component: unknown; inputs: unknown };
    };

    expect(column.sortable).toBe(true);
    expect(column.filterable).toBeFalsy();
    expect(column.cell()).toMatchObject({
      component: DateCell,
      inputs: { kind: 'dateTime' },
    });
  });

  it('Item: itemId, filtered as text, not sortable', () => {
    const column = columnOf('itemId');

    expect(column.sortable).toBeFalsy();
    expect(column.filterable).toBe(true);
    expect(column.filter).toEqual({ type: 'text' });
    expect(column.searchable).toBeFalsy();
  });

  it('Account: shows the email through the account relation, not sortable or filterable', () => {
    const column = columnOf('account.email');

    expect(column.relation).toEqual({ association: 'account' });
    expect(column.sortable).toBeFalsy();
    expect(column.filterable).toBeFalsy();
    expect(
      (column as unknown as Accessor).accessorFn({ account: { email: 'ana@example.com' } }),
    ).toBe('ana@example.com');
  });

  it('Account: a decision recorded with no account shows an empty cell', () => {
    const column = columnOf('account.email') as unknown as Accessor;

    expect(column.accessorFn({ account: null })).toBe('');
  });

  it('Matched rules: the matched names in recorded order, not sortable or filterable', () => {
    const column = columnOf('matchedRules');
    const rules = [
      { ruleName: 'R1', isMatched: true },
      { ruleName: 'R2', isMatched: false },
      { ruleName: 'R3', isMatched: true },
    ];

    expect(column.sortable).toBeFalsy();
    expect(column.filterable).toBeFalsy();
    expect((column as unknown as Accessor).accessorFn({ rules })).toBe('R1, R3');
  });

  it('Matched rules: no rule matched shows nothing', () => {
    const column = columnOf('matchedRules') as unknown as Accessor;

    expect(column.accessorFn({ rules: [{ ruleName: 'R1', isMatched: false }] })).toBe('');
  });

  it('Entity: still filters by the entity foreign key', () => {
    const column = columnOf('entity.label');

    expect(column.filter).toEqual({ type: 'relation', field: 'entityId' });
    expect(column.relation).toEqual({ association: 'entity' });
  });

  it('shows no column for the JSON blobs or the content hash', () => {
    const ids = columns.map((c) => c.id);

    expect(ids).not.toContain('facts');
    expect(ids).not.toContain('rules');
    expect(ids).not.toContain('contentHash');
  });
});
