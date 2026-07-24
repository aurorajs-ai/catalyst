/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { resolveI18nValue, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsCustomFieldGroup } from '@src/src/app/aurora.types';

export const getCustomFieldGroupStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsCustomFieldGroup>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.custom-field-group.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('tools.custom-field-group.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        resolveI18nValue(
          row.labelI18n as Record<string, string> | undefined,
          translator?.getActiveLang(),
          row.translatedLocales,
        ),
      id: 'labelI18nSearchText',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.custom-field-group.Label') ?? 'Label',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'sort',
      id: 'sort',
      size: 100,
      label: () => translator?.translate('tools.custom-field-group.Sort') ?? 'Sort',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'icon',
      id: 'icon',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('tools.custom-field-group.Icon') ?? 'Icon',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'entityTypes',
      id: 'entityTypes',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('tools.custom-field-group.EntityTypes') ?? 'EntityTypes',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
