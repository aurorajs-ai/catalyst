/**
 * T-4.3: the `account.email` relation column follows the same missing-relation marker as
 * `supplier-document.columns.ts` (T-17) — '—' only when the relation object itself is missing,
 * never when it resolved but the displayed field is legitimately empty. The other relation columns
 * on this module (productionOrderPosition, process, room, equipment, issueType) are same-BC
 * relations, out of this task's scope (only cross-BC relations are covered).
 */
import { StatusBadgeCell } from '@aurora';
import { type TranslocoService } from '@jsverse/transloco';
import { PRODUCTION_EVENT_STATUS_COLORS } from '../shared';
import {
  getProductionOrderPositionEventEmbedColumns,
  getProductionOrderPositionEventStandaloneColumns,
} from './production-order-position-event.columns';

const makeInfo = (value: string | undefined, original: Record<string, unknown>) => ({
  getValue: () => value,
  row: { original },
});

describe('getProductionOrderPositionEventStandaloneColumns — account column cell', () => {
  const columns = getProductionOrderPositionEventStandaloneColumns();
  const column = columns.find((c) => c.id === 'account.email')!;
  const cellFn = () => column.cell as (info: ReturnType<typeof makeInfo>) => string;

  it('column exists in the column definitions', () => {
    expect(column).toBeDefined();
  });

  it('renders the placeholder when the relation itself is missing', () => {
    expect(cellFn()(makeInfo('irrelevant', { account: null }))).toBe('—');
    expect(cellFn()(makeInfo(undefined, {}))).toBe('—');
  });

  it('renders the real value when the relation resolved with a value', () => {
    expect(cellFn()(makeInfo('jdoe@example.com', { account: { id: 'a-1' } }))).toBe(
      'jdoe@example.com',
    );
  });

  it('renders empty (NOT the placeholder) when the relation resolved but the field is empty', () => {
    expect(cellFn()(makeInfo('', { account: { id: 'a-1' } }))).toBe('');
  });
});

describe('getProductionOrderPositionEventStandaloneColumns — column order (T-412)', () => {
  it('leads with row id, status, lot, code, equipment, operator, weight, duration and kg/h', () => {
    expect(getProductionOrderPositionEventStandaloneColumns().map((c) => c.id)).toEqual([
      'rowId',
      'status',
      'productionOrderPosition.batch',
      'productionOrderPosition.code',
      'equipment.name',
      'account.email',
      'totalWeight',
      'totalDuration',
      'kilogramsPerHour',
      'process.name',
      'room.name',
      'startAt',
      'endAt',
      'typeStop',
      'issueType.name',
      'observations',
    ]);
  });

  it('labels the batch and kg/h columns with their own translation keys', () => {
    const translator = { translate: (key: string) => key } as unknown as TranslocoService;
    const columns = getProductionOrderPositionEventStandaloneColumns({ translator });
    const labelOf = (id: string) => (columns.find((c) => c.id === id)!.label as () => string)();

    expect(labelOf('productionOrderPosition.batch')).toBe(
      'production-planning.production-order-position-event.Batch',
    );
    expect(labelOf('kilogramsPerHour')).toBe(
      'production-planning.production-order-position-event.KilogramsPerHour',
    );
  });

  // applySortHeaders only builds a header from `label` for sortable columns; without an explicit
  // `header`, TanStack falls back to rendering the column id ("kilogramsPerHour")
  it('renders the translated kg/h label as the header of the non-sortable kg/h column', () => {
    const translator = { translate: (key: string) => key } as unknown as TranslocoService;
    const column = getProductionOrderPositionEventStandaloneColumns({ translator }).find(
      (c) => c.id === 'kilogramsPerHour',
    )!;

    expect(typeof column.header).toBe('function');
    expect((column.header as () => string)()).toBe(
      'production-planning.production-order-position-event.KilogramsPerHour',
    );
  });
});

describe('getProductionOrderPositionEventStandaloneColumns — batch column (T-412)', () => {
  const column = getProductionOrderPositionEventStandaloneColumns().find(
    (c) => c.id === 'productionOrderPosition.batch',
  )! as unknown as {
    accessorFn: (row: Record<string, unknown>) => string;
    relation?: { association: string };
  };

  it('reads the batch of the parent lot through the lot relation', () => {
    expect(column.accessorFn({ productionOrderPosition: { batch: 'L-2026-07' } })).toBe(
      'L-2026-07',
    );
    expect(column.relation?.association).toBe('productionOrderPosition');
  });

  it('renders empty when the lot has no batch yet', () => {
    expect(column.accessorFn({ productionOrderPosition: { batch: null } })).toBe('');
    expect(column.accessorFn({})).toBe('');
  });
});

describe('getProductionOrderPositionEventEmbedColumns', () => {
  const lotColumnIds = ['productionOrderPosition.code', 'productionOrderPosition.batch'];
  const standaloneIds = getProductionOrderPositionEventStandaloneColumns().map((c) => c.id);
  const embedIds = getProductionOrderPositionEventEmbedColumns().map((c) => c.id);

  it('drops the lot columns (the parent lot is already fixed by the dialog)', () => {
    for (const id of lotColumnIds) {
      expect(standaloneIds).toContain(id);
      expect(embedIds).not.toContain(id);
    }
  });

  it('keeps every other standalone column, in order', () => {
    expect(embedIds).toEqual(standaloneIds.filter((id) => !lotColumnIds.includes(id!)));
  });

  it('does not request the lot relation, but keeps the process relation (isWeightRequired)', () => {
    const associations = getProductionOrderPositionEventEmbedColumns()
      .map((c) => c.relation?.association)
      .filter(Boolean);

    expect(associations).not.toContain('productionOrderPosition');
    expect(associations).toContain('process');
  });
});

describe.each([
  ['standalone', getProductionOrderPositionEventStandaloneColumns],
  ['embed', getProductionOrderPositionEventEmbedColumns],
])('%s columns — status cell', (_, getColumns) => {
  it('renders the event status as a colored badge, like the lot and campaign lists', () => {
    const column = getColumns().find((c) => c.id === 'status')!;
    const rendered = (column.cell as () => { component: unknown; inputs: unknown })();

    expect(rendered.component).toBe(StatusBadgeCell);
    expect(rendered.inputs).toEqual({
      colors: PRODUCTION_EVENT_STATUS_COLORS,
      prefix: 'production-planning.production-order-position-event.Status',
    });
  });
});

describe.each([
  ['standalone', getProductionOrderPositionEventStandaloneColumns],
  ['embed', getProductionOrderPositionEventEmbedColumns],
])('%s columns — weight and duration cells', (_, getColumns) => {
  const valueOf = (id: string, row: Record<string, unknown>) => {
    const column = getColumns().find((c) => c.id === id)! as unknown as {
      accessorFn: (row: Record<string, unknown>) => string;
    };
    return column.accessorFn(row);
  };

  it('renders the stored grams as kilograms with the Kg suffix', () => {
    expect(valueOf('totalWeight', { totalWeight: 40000 })).toBe('40 Kg');
  });

  it('renders the stored seconds as HH:MM:SS', () => {
    expect(valueOf('totalDuration', { totalDuration: 3725 })).toBe('01:02:05');
  });

  it('renders empty cells when the event has no weight or duration yet', () => {
    expect(valueOf('totalWeight', { totalWeight: null })).toBe('');
    expect(valueOf('totalDuration', { totalDuration: null })).toBe('');
  });

  // T-412: same ratio as the kg/h measure of the production reports cube (T-196)
  it('renders kilograms per hour computed from the stored grams and seconds', () => {
    // 40 kg in 1 h 30 min → 26.666… kg/h
    expect(valueOf('kilogramsPerHour', { totalWeight: 40000, totalDuration: 5400 })).toBe(
      '26,67 Kg/h',
    );
    expect(valueOf('kilogramsPerHour', { totalWeight: 120000, totalDuration: 3600 })).toBe(
      '120 Kg/h',
    );
  });

  it('renders an empty kg/h cell when the weight or the duration is missing, or the duration is zero', () => {
    expect(valueOf('kilogramsPerHour', { totalWeight: null, totalDuration: 3600 })).toBe('');
    expect(valueOf('kilogramsPerHour', { totalWeight: 40000, totalDuration: null })).toBe('');
    expect(valueOf('kilogramsPerHour', { totalWeight: 40000, totalDuration: 0 })).toBe('');
  });

  it('never asks the server to sort, filter or search by kg/h (no such column in the table)', () => {
    const column = getColumns().find((c) => c.id === 'kilogramsPerHour')!;
    expect(column.sortable).toBe(false);
    expect(column.filterable).toBe(false);
    expect(column.searchable ?? false).toBe(false);
    expect(column.exportable).toBe(true);
  });
});
