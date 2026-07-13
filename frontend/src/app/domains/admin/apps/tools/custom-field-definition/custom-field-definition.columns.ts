/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsCustomFieldDefinition } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getCustomFieldDefinitionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsCustomFieldDefinition>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.custom-field-definition.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'key',
      id: 'key',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('tools.custom-field-definition.Key') ?? 'Key',
      sortable: true,
      searchable: true,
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
        translator?.translate('tools.custom-field-definition.CustomFieldGroup') ??
        'CustomFieldGroup',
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
      label: () => translator?.translate('tools.custom-field-definition.LabelI18N') ?? 'LabelI18N',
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
      label: () =>
        translator?.translate('tools.custom-field-definition.SearchText') ?? 'SearchText',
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
        translator?.translate('tools.custom-field-definition.TranslatedLocales') ??
        'TranslatedLocales',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'type',
      id: 'type',
      size: 120,
      label: () => translator?.translate('tools.custom-field-definition.Type') ?? 'Type',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'scale',
      id: 'scale',
      size: 100,
      label: () => translator?.translate('tools.custom-field-definition.Scale') ?? 'Scale',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'required',
      id: 'required',
      size: 100,
      label: () => translator?.translate('tools.custom-field-definition.Required') ?? 'Required',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'searchable',
      id: 'searchable',
      size: 100,
      label: () =>
        translator?.translate('tools.custom-field-definition.Searchable') ?? 'Searchable',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'filterable',
      id: 'filterable',
      size: 100,
      label: () =>
        translator?.translate('tools.custom-field-definition.Filterable') ?? 'Filterable',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
