/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { DateCell, StatusBadgeCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ProductionPlanningProductionOrderHeader } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
// #region AI customizations — kg and HH:MM:SS cell labels shared with the lot list and the results block
import { formatSecondsAsHms, kilogramsLabel } from '../shared';
// #endregion
import { PRODUCTION_ORDER_STATUS_COLORS } from '../shared/status-colors';

export const getProductionOrderHeaderStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningProductionOrderHeader>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('production-planning.production-order-header.RowId') ?? 'RowId',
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
        translator?.translate('production-planning.production-order-header.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(StatusBadgeCell, {
          inputs: {
            colors: PRODUCTION_ORDER_STATUS_COLORS,
            prefix: 'production-planning.production-order-header.Status',
          },
        }),
    },
    {
      accessorFn: (row) => row.productionCenter?.name ?? '',
      id: 'productionCenter.name',
      size: 450,
      minSize: 300,
      relation: { association: 'productionCenter' },
      label: () =>
        translator?.translate('production-planning.production-order-header.ProductionCenter') ??
        'ProductionCenter',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('production-planning.production-order-header.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.product?.name ?? '',
      id: 'product.name',
      size: 400,
      minSize: 300,
      relation: { association: 'product' },
      label: () =>
        translator?.translate('production-planning.production-order-header.Product') ?? 'Product',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'estimatedStartDate',
      id: 'estimatedStartDate',
      size: 200,
      label: () =>
        translator?.translate('production-planning.production-order-header.EstimatedStartDate') ??
        'EstimatedStartDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'estimatedEndDate',
      id: 'estimatedEndDate',
      size: 200,
      label: () =>
        translator?.translate('production-planning.production-order-header.EstimatedEndDate') ??
        'EstimatedEndDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'startDate',
      id: 'startDate',
      size: 200,
      label: () =>
        translator?.translate('production-planning.production-order-header.StartDate') ??
        'StartDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'endDate',
      id: 'endDate',
      size: 200,
      label: () =>
        translator?.translate('production-planning.production-order-header.EndDate') ?? 'EndDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      // #region AI customizations — grams rendered as the kg label in the accessor itself, so screen
      // and export agree on the unit (same pattern as the lot list); a text filter typed against the
      // kg label would never match the stored grams
      accessorFn: (row) => kilogramsLabel(row.totalEstimatedWeight),
      id: 'totalEstimatedWeight',
      size: 200,
      label: () =>
        translator?.translate('production-planning.production-order-header.TotalEstimatedWeight') ??
        'TotalEstimatedWeight',
      sortable: true,
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
      // #endregion
    },
    {
      // #region AI customizations — grams rendered as the kg label in the accessor itself, so screen
      // and export agree on the unit (same pattern as the lot list); a text filter typed against the
      // kg label would never match the stored grams
      accessorFn: (row) => kilogramsLabel(row.totalWeight),
      id: 'totalWeight',
      size: 200,
      label: () =>
        translator?.translate('production-planning.production-order-header.TotalWeight') ??
        'TotalWeight',
      sortable: true,
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
      // #endregion
    },
    {
      // #region AI customizations — grams rendered as the kg label in the accessor itself, so screen
      // and export agree on the unit (same pattern as the lot list); a text filter typed against the
      // kg label would never match the stored grams
      accessorFn: (row) => kilogramsLabel(row.totalProcessedWeight),
      id: 'totalProcessedWeight',
      size: 200,
      label: () =>
        translator?.translate('production-planning.production-order-header.TotalProcessedWeight') ??
        'TotalProcessedWeight',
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
        translator?.translate('production-planning.production-order-header.TotalDuration') ??
        'TotalDuration',
      sortable: true,
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
      // #endregion
    },
  ];
};
