/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsCustomFieldGroupEntity } from '@src/src/app/aurora.types';

export const getCustomFieldGroupEntityStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsCustomFieldGroupEntity>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.custom-field-group-entity.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.group?.code ?? '',
      id: 'group.code',
      size: 220,
      minSize: 140,
      relation: { association: 'group' },
      label: () =>
        translator?.translate('tools.custom-field-group-entity.CustomFieldGroup') ??
        'CustomFieldGroup',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'entityType',
      id: 'entityType',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('tools.custom-field-group-entity.EntityType') ?? 'EntityType',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
