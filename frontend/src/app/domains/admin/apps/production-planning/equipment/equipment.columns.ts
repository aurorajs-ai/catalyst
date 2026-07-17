/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ProductionPlanningEquipment } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getEquipmentStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningEquipment>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('production-planning.equipment.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('production-planning.equipment.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    // #region AI customizations
    {
      accessorFn: (row) =>
        (row.processes ?? [])
          .map((process) => process?.name)
          .filter(Boolean)
          .join(', '),
      id: 'processes.name',
      size: 280,
      minSize: 160,
      relation: { association: 'processes' },
      label: () => translator?.translate('production-planning.equipment.Processes') ?? 'Processes',
      // not sortable (backend rejects to-many sorts), so applySortHeaders skips this column
      // and the header must be declared explicitly
      header: () =>
        translator?.translate('production-planning.equipment.Processes') ?? 'Processes',
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    // #endregion AI customizations
    {
      accessorKey: 'type',
      id: 'type',
      size: 120,
      label: () => translator?.translate('production-planning.equipment.Type') ?? 'Type',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'production-planning.equipment.Type' } }),
    },
    {
      accessorFn: (row) => row.productionCenter?.name ?? '',
      id: 'productionCenter.name',
      size: 220,
      minSize: 140,
      relation: { association: 'productionCenter' },
      label: () =>
        translator?.translate('production-planning.equipment.ProductionCenter') ??
        'ProductionCenter',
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
      label: () => translator?.translate('production-planning.equipment.Room') ?? 'Room',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
