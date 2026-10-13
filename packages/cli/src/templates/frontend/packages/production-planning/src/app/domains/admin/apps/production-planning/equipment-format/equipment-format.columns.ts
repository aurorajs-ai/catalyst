/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ProductionPlanningEquipmentFormat } from '@src/src/app/aurora.types';

export const getEquipmentFormatStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningEquipmentFormat>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('production-planning.equipment-format.RowId') ?? 'RowId',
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
      label: () => translator?.translate('production-planning.equipment-format.Name') ?? 'Name',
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
        translator?.translate('production-planning.equipment-format.Equipment') ?? 'Equipment',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getEquipmentFormatEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningEquipmentFormat>[] =>
  getEquipmentFormatStandaloneColumns(properties).filter((c) => c.id !== 'equipment.name');
