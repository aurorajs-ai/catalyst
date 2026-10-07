/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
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
import { formatSecondsAsHms, kilogramsLabel } from '../shared';
// #endregion
import { PRODUCTION_EVENT_STATUS_COLORS } from '../shared/status-colors';

// `relationCell` is applied only to `account` — the cross-BC relation (iam/account); the other
// relation columns on this module (productionOrderPosition, process, room, equipment, issueType)
// are same-BC, out of this task's scope (T-4.3).

export const getProductionOrderPositionEventStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningProductionOrderPositionEvent>[] => {
  const { translator = null } = properties ?? {};

  return [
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
      accessorFn: (row) => row.account?.email ?? '',
      id: 'account.email',
      size: 220,
      minSize: 140,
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
      accessorFn: (row) => row.process?.name ?? '',
      id: 'process.name',
      size: 220,
      minSize: 140,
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
  ];
};

// #region AI customizations — embedded events dialog (T-244): the lot column is redundant inside
// the dialog of a single lot, and dropping it also drops the `productionOrderPosition` relation
// from the query. `process` stays: the finish flow reads `process.isWeightRequired`.
export const getProductionOrderPositionEventEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningProductionOrderPositionEvent>[] =>
  getProductionOrderPositionEventStandaloneColumns(properties).filter(
    (c) => c.id !== 'productionOrderPosition.code',
  );
// #endregion
