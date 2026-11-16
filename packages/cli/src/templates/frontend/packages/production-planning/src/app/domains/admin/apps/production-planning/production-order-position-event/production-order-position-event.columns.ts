/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import {
  DateCell,
  EnumCell,
  relationCell,
  StatusBadgeCell,
  type DataTableColumnDef,
} from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ProductionPlanningProductionOrderPositionEvent } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
// #region AI customizations — kg and HH:MM:SS cell labels shared with the lot list and the results block
import {
  formatKilosPerHour,
  formatSecondsAsHms,
  kilogramsLabel,
  PRODUCTION_EVENT_STATUS_COLORS,
} from '../shared';
// #endregion

// `relationCell` is applied only to `account` — the cross-BC relation (iam/account); the other
// relation columns on this module (productionOrderPosition, process, room, equipment, issueType)
// are same-BC, out of this task's scope (T-4.3).

export const getProductionOrderPositionEventStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningProductionOrderPositionEvent>[] => {
  const { translator = null } = properties ?? {};

  return [
    // AI customization (T-412): column order set by the product owner, not the YAML declaration
    // order — row id, status, lot, code, equipment, operator, weight, duration and kg/h first, then the rest
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('production-planning.production-order-position-event.RowId') ??
        'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position-event.Status') ??
        'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      // #region customizations — same colored badge as the event detail header and the lot/campaign lists
      cell: () =>
        flexRenderComponent(StatusBadgeCell, {
          inputs: {
            colors: PRODUCTION_EVENT_STATUS_COLORS,
            prefix: 'production-planning.production-order-position-event.Status',
          },
        }),
      // #endregion customizations
    },
    {
      // #region AI customizations — batch of the parent lot (T-412); the list query already selects it
      accessorFn: (row) => row.productionOrderPosition?.batch ?? '',
      id: 'productionOrderPosition.batch',
      size: 220,
      minSize: 140,
      relation: { association: 'productionOrderPosition' },
      label: () =>
        translator?.translate('production-planning.production-order-position-event.Batch') ??
        'Batch',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
      // #endregion
    },
    {
      accessorFn: (row) => row.productionOrderPosition?.code ?? '',
      id: 'productionOrderPosition.code',
      size: 220,
      minSize: 140,
      relation: { association: 'productionOrderPosition' },
      label: () =>
        translator?.translate(
          'production-planning.production-order-position-event.ProductionOrderPosition',
        ) ?? 'ProductionOrderPosition',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.equipment?.name ?? '',
      id: 'equipment.name',
      size: 220,
      minSize: 140,
      relation: { association: 'equipment' },
      label: () =>
        translator?.translate('production-planning.production-order-position-event.Equipment') ??
        'Equipment',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.account?.email ?? '',
      id: 'account.email',
      // #region AI customizations — rigid (no minSize), same reason as issueType.name below
      size: 220,
      // #endregion
      relation: { association: 'account' },
      label: () =>
        translator?.translate('production-planning.production-order-position-event.Account') ??
        'Account',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: relationCell<ProductionPlanningProductionOrderPositionEvent, 'account'>('account'),
    },
    {
      // #region AI customizations — grams rendered as the kg label in the accessor itself, so screen
      // and export agree on the unit (same pattern as the lot list); a text filter typed against the
      // kg label would never match the stored grams
      accessorFn: (row) => kilogramsLabel(row.totalWeight),
      id: 'totalWeight',
      size: 150,
      label: () =>
        translator?.translate('production-planning.production-order-position-event.TotalWeight') ??
        'TotalWeight',
      sortable: true,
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
        translator?.translate(
          'production-planning.production-order-position-event.TotalDuration',
        ) ?? 'TotalDuration',
      sortable: true,
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
      // #endregion
    },
    {
      // #region AI customizations — kg/h computed on the fly from the stored grams and seconds (T-412),
      // same ratio as the kg/h measure of the production reports cube (T-196). There is no such
      // column in the table, so the server can neither sort, filter nor search by it
      accessorFn: (row) => {
        const kilosPerHour = formatKilosPerHour(row.totalWeight, row.totalDuration);
        return kilosPerHour ? `${kilosPerHour} Kg/h` : '';
      },
      id: 'kilogramsPerHour',
      size: 150,
      label: () =>
        translator?.translate(
          'production-planning.production-order-position-event.KilogramsPerHour',
        ) ?? 'KilogramsPerHour',
      // non-sortable: applySortHeaders builds no header from `label`, so declare it explicitly
      header: () =>
        translator?.translate(
          'production-planning.production-order-position-event.KilogramsPerHour',
        ) ?? 'KilogramsPerHour',
      sortable: false,
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
      // #endregion
    },
    {
      accessorFn: (row) => row.process?.name ?? '',
      id: 'process.name',
      // #region AI customizations — rigid (no minSize), same reason as issueType.name below
      size: 220,
      // #endregion
      relation: { association: 'process' },
      label: () =>
        translator?.translate('production-planning.production-order-position-event.Process') ??
        'Process',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.room?.name ?? '',
      id: 'room.name',
      size: 220,
      minSize: 140,
      relation: { association: 'room' },
      label: () =>
        translator?.translate('production-planning.production-order-position-event.Room') ?? 'Room',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'startAt',
      id: 'startAt',
      size: 165,
      label: () =>
        translator?.translate('production-planning.production-order-position-event.StartAt') ??
        'StartAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'endAt',
      id: 'endAt',
      size: 165,
      label: () =>
        translator?.translate('production-planning.production-order-position-event.EndAt') ??
        'EndAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'typeStop',
      id: 'typeStop',
      size: 200,
      label: () =>
        translator?.translate('production-planning.production-order-position-event.TypeStop') ??
        'TypeStop',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'production-planning.production-order-position-event.TypeStop' },
        }),
    },
    {
      accessorFn: (row) => row.issueType?.name ?? '',
      id: 'issueType.name',
      // #region AI customizations — rigid (no minSize): an elastic column only gets min-width,
      // which the fixed table layout ignores, so it never grew past the shared elastic width
      size: 220,
      // #endregion
      relation: { association: 'issueType' },
      label: () =>
        translator?.translate('production-planning.production-order-position-event.IssueType') ??
        'IssueType',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'observations',
      id: 'observations',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('production-planning.production-order-position-event.Observations') ??
        'Observations',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

// #region AI customizations — embedded events dialog (T-244): the lot columns (code and batch, T-412)
// are redundant inside the dialog of a single lot, and dropping them also drops the
// `productionOrderPosition` relation from the query. `process` stays: the finish flow reads
// `process.isWeightRequired`.
export const getProductionOrderPositionEventEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningProductionOrderPositionEvent>[] =>
  getProductionOrderPositionEventStandaloneColumns(properties).filter(
    (c) => c.id !== 'productionOrderPosition.code' && c.id !== 'productionOrderPosition.batch',
  );
// #endregion
