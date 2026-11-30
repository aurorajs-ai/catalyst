/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { resolveI18nValue, type DataTableColumnDef } from '@aurora';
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
      filter: { type: 'number' },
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
      filter: { type: 'relation', field: 'definitionId' },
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
      filter: { type: 'text' },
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
      label: () => translator?.translate('tools.custom-field-option.Label') ?? 'Label',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
