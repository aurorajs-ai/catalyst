/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { DateCell, StatusBadgeCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
// #region AI customizations — weight columns render in kilograms, reusing the single kg-label
// helper the results block and the `gramsToKg` pipe also consume (`@rule BR-PROD` domain unit
// convention)
import { formatSecondsAsHms, kilogramsLabel } from '../shared';
// #endregion
import { PRODUCTION_ORDER_STATUS_COLORS } from '../shared/status-colors';
// #region AI customizations — equipments column formatting (design.md D13)
import {
  formatPositionEquipmentsLabel,
  summarizePositionEvents,
  type PositionEquipments,
} from './data-access/production-order-position.derive';
// #endregion

export const getProductionOrderPositionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningProductionOrderPosition>[] => {
  const { translator = null } = properties ?? {};

  // Explicitly typed so the array literal keeps contextual typing (`info`/`row` parameter types)
  // once it flows through `.filter(...)` below — an inline `return [...].filter(...)` loses it.
  const columns: DataTableColumnDef<ProductionPlanningProductionOrderPosition>[] = [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('production-planning.production-order-position.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.productionOrderHeader?.code ?? '',
      id: 'productionOrderHeader.code',
      size: 220,
      minSize: 140,
      relation: { association: 'productionOrderHeader' },
      label: () =>
        translator?.translate(
          'production-planning.production-order-position.ProductionOrderHeader',
        ) ?? 'ProductionOrderHeader',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      // #region AI customizations — status badge, colored (mirrors production-order-header.columns.ts)
      cell: () =>
        flexRenderComponent(StatusBadgeCell, {
          inputs: {
            colors: PRODUCTION_ORDER_STATUS_COLORS,
            prefix: 'production-planning.production-order-position.Status',
          },
        }),
      // #endregion
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'batch',
      id: 'batch',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position.Batch') ?? 'Batch',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'roomIds',
      id: 'roomIds',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position.RoomIds') ?? 'RoomIds',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'equipments',
      id: 'equipments',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position.Equipments') ??
        'Equipments',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      // #region AI customizations — human-readable "equipo (formato)" text instead of the raw
      // jsonb array (design.md D13); the generated `${info.getValue()}` cell rendered
      // "[object Object]" for this column.
      cell: (info) => formatPositionEquipmentsLabel(info.getValue<PositionEquipments>()),
      // #endregion
    },
    {
      accessorKey: 'startDate',
      id: 'startDate',
      size: 165,
      label: () =>
        translator?.translate('production-planning.production-order-position.StartDate') ??
        'StartDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'endDate',
      id: 'endDate',
      size: 165,
      label: () =>
        translator?.translate('production-planning.production-order-position.EndDate') ?? 'EndDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      // #region AI customizations — the accessor itself resolves to the kg label (not the raw
      // grams) so screen and export (`TableExport`/`useTableExport` read `getValue()` on this
      // same id) always agree on the unit; the cell prints the accessor's value verbatim.
      accessorFn: (row) => kilogramsLabel(row.totalEstimatedWeight),
      id: 'totalEstimatedWeight',
      size: 170,
      label: () =>
        translator?.translate(
          'production-planning.production-order-position.TotalEstimatedWeight',
        ) ?? 'TotalEstimatedWeight',
      sortable: true,
      // unit mismatch: the backend column stores grams, this label displays kg — a text filter
      // typed against the kg label would never match the stored value
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
      // #endregion
    },
    {
      // #region AI customizations — see totalEstimatedWeight above
      accessorFn: (row) => kilogramsLabel(row.totalWeight),
      id: 'totalWeight',
      size: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position.TotalWeight') ??
        'TotalWeight',
      sortable: true,
      // unit mismatch: the backend column stores grams, this label displays kg — a text filter
      // typed against the kg label would never match the stored value
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
      // #endregion
    },
    {
      // #region AI customizations — see totalEstimatedWeight above
      accessorFn: (row) => kilogramsLabel(row.totalProcessedWeight),
      id: 'totalProcessedWeight',
      size: 180,
      label: () =>
        translator?.translate(
          'production-planning.production-order-position.TotalProcessedWeight',
        ) ?? 'TotalProcessedWeight',
      sortable: true,
      // unit mismatch: the backend column stores grams, this label displays kg — a text filter
      // typed against the kg label would never match the stored value
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
      // #endregion
    },
    {
      // #region AI customizations — seconds rendered as HH:MM:SS in the accessor itself, so screen and
      // export agree; empty while the duration is not computed yet
      accessorFn: (row) => (row.totalDuration == null ? '' : formatSecondsAsHms(row.totalDuration)),
      id: 'totalDuration',
      size: 150,
      label: () =>
        translator?.translate('production-planning.production-order-position.TotalDuration') ??
        'TotalDuration',
      sortable: true,
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
      // #endregion
    },
    {
      accessorFn: (row) =>
        (row.accounts ?? [])
          .map((account) => account?.email)
          .filter(Boolean)
          .join(', '),
      id: 'accounts.email',
      size: 220,
      minSize: 140,
      relation: { association: 'accounts' },
      label: () =>
        translator?.translate('production-planning.production-order-position.Accounts') ??
        'Accounts',
      header: () =>
        translator?.translate('production-planning.production-order-position.Accounts') ??
        'Accounts',
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];

  // #region AI customizations — hide dialog-only assignment fields from the listing: rooms,
  // equipment and operators are edited via the position dialog, not scanned in the list (keeps
  // the table focused on identity + progress columns). Only `accounts.email` carries a `relation`
  // declaration, so of the three exclusions only that one changes what `getRelationsNode` requests
  // for the list — `roomIds`/`equipments` are plain columns with no relation to drop.
  return columns.filter(
    (c) => c.id !== 'roomIds' && c.id !== 'equipments' && c.id !== 'accounts.email',
  );
  // #endregion
};

// #region AI customizations — events column (T-244): the embedded lots list shows how many events
// each lot has. The count comes from the eager-loaded `events` relation (declared via `relation`,
// so `getRelationsNode` requests it WITHOUT a limit and the count is exact). The cell component
// that opens the events dialog is attached by the list component, which owns that action.
export const getProductionOrderPositionEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningProductionOrderPosition>[] => {
  const eventsColumn: DataTableColumnDef<ProductionPlanningProductionOrderPosition> = {
    accessorFn: (row) => summarizePositionEvents(row.events).count,
    id: 'events',
    size: 90,
    relation: { association: 'events' },
    label: () =>
      properties?.translator?.translate('production-planning.production-order-position.Events') ??
      'Events',
    // to-many relation: the backend rejects sorting by it, and a text filter over a count is noise
    sortable: false,
    filterable: false,
    exportable: true,
  };

  return getProductionOrderPositionStandaloneColumns(properties)
    .filter((c) => c.id !== 'productionOrderHeader.code')
    .flatMap((c) => (c.id === 'status' ? [c, eventsColumn] : [c]));
};
// #endregion
