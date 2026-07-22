/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { BooleanCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsCustomFieldDefinition } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { environment } from 'environments/environment';

export const getCustomFieldDefinitionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsCustomFieldDefinition>[] => {
  const { translator = null } = properties ?? {};

  const resolveLabel = (row: ToolsCustomFieldDefinition): string => {
    const labelMap = (row.labelI18n ?? {}) as Record<string, string>;
    const activeLang = translator?.getActiveLang() ?? environment.lang.base;
    const fallbackLocale = row.translatedLocales?.[0];
    return (
      labelMap[activeLang] ??
      labelMap[environment.lang.base] ??
      (fallbackLocale ? labelMap[fallbackLocale] : undefined) ??
      ''
    );
  };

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
      accessorFn: (row) => resolveLabel(row),
      id: 'labelI18nSearchText',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.custom-field-definition.Label') ?? 'Label',
      sortable: true,
      searchable: true,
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
