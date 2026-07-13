/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsCustomFieldOption } from '@src/src/app/aurora.types';

export const getCustomFieldOptionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsCustomFieldOption>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.custom-field-option.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.definition?.key ?? '',
      id: 'definition.key',
      size: 220,
      minSize: 140,
      relation: { association: 'definition' },
      label: () =>
        translator?.translate('tools.custom-field-option.CustomFieldDefinition') ??
        'CustomFieldDefinition',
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
      label: () => translator?.translate('tools.custom-field-option.Code') ?? 'Code',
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
      label: () => translator?.translate('tools.custom-field-option.LabelI18N') ?? 'LabelI18N',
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
      label: () => translator?.translate('tools.custom-field-option.SearchText') ?? 'SearchText',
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
        translator?.translate('tools.custom-field-option.TranslatedLocales') ?? 'TranslatedLocales',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
