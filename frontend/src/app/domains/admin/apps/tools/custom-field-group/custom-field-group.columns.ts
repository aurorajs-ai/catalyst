/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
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
      accessorKey: 'labelI18N',
      id: 'labelI18N',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('tools.custom-field-group.LabelI18N') ?? 'LabelI18N',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'searchText',
      id: 'searchText',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.custom-field-group.SearchText') ?? 'SearchText',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'translatedLocales',
      id: 'translatedLocales',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('tools.custom-field-group.TranslatedLocales') ?? 'TranslatedLocales',
      sortable: true,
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
  ];
};
