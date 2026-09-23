/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type FixtureCustomFieldChild } from '@src/src/app/aurora.types';

export const getCustomFieldChildStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<FixtureCustomFieldChild>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('fixture.custom-field-child.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.parent?.name ?? '',
      id: 'parent.name',
      size: 220,
      minSize: 140,
      relation: { association: 'parent' },
      label: () =>
        translator?.translate('fixture.custom-field-child.CustomFieldParent') ??
        'CustomFieldParent',
      // Not sortable/searchable/filterable: 'parent.name' is translated server-side
      // through the relation and has no column of its own on the target's table.
      // `header` is EXPLICIT because `applySortHeaders` only synthesizes a
      // header for `sortable` columns.
      header: () =>
        translator?.translate('fixture.custom-field-child.CustomFieldParent') ??
        'CustomFieldParent',
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('fixture.custom-field-child.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('fixture.custom-field-child.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getCustomFieldChildEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<FixtureCustomFieldChild>[] =>
  getCustomFieldChildStandaloneColumns(properties).filter((c) => c.id !== 'parent.name');
