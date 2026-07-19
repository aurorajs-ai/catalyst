/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsCustomFieldGroup } from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';

export const getCustomFieldGroupStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsCustomFieldGroup>[] => {
  const { translator = null } = properties ?? {};

  const resolveLabel = (row: ToolsCustomFieldGroup): string => {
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
      accessorFn: (row) => resolveLabel(row),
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
      // filterable: false — the generic filter compiles to an ILIKE, which has
      // no operator for a Postgres varchar[] column; array-contains filtering
      // would need dedicated support, out of scope here.
      filterable: false,
      exportable: true,
      cell: (info) => (info.getValue<string[]>() ?? []).join(', '),
    },
  ];
};
