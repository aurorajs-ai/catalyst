/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { BooleanCell, EnumCell, resolveI18nValue, type DataTableColumnDef } from '@aurora';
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
      filter: { type: 'number' },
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
      filter: { type: 'text' },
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
      filter: { type: 'relation', field: 'groupId' },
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
      label: () => translator?.translate('tools.custom-field-definition.Label') ?? 'Label',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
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
      filter: {
        type: 'enum',
        options: ['TEXT', 'NUMBER', 'DATE', 'BOOLEAN', 'SELECT', 'MULTISELECT', 'ENCRYPTED'],
        i18nPrefix: 'tools.custom-field-definition.Type',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'tools.custom-field-definition.Type' } }),
    },
    {
      accessorKey: 'scale',
      id: 'scale',
      size: 100,
      label: () => translator?.translate('tools.custom-field-definition.Scale') ?? 'Scale',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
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
      filter: { type: 'boolean' },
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
      filter: { type: 'boolean' },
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
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'sort',
      id: 'sort',
      size: 100,
      label: () => translator?.translate('tools.custom-field-definition.Sort') ?? 'Sort',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'classes',
      id: 'classes',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.custom-field-definition.Classes') ?? 'Classes',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
