/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type FixtureRelationHostView } from '@src/src/app/aurora.types';

export const getRelationHostViewStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<FixtureRelationHostView>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('fixture.relation-host-view.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('fixture.relation-host-view.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.selectItem?.code ?? '',
      id: 'selectItem.code',
      size: 220,
      minSize: 140,
      relation: { association: 'selectItem' },
      label: () =>
        translator?.translate('fixture.relation-host-view.SmallCatalogItem') ?? 'SmallCatalogItem',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'selectItemId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.searchItem?.code ?? '',
      id: 'searchItem.code',
      size: 220,
      minSize: 140,
      relation: { association: 'searchItem' },
      label: () =>
        translator?.translate('fixture.relation-host-view.LargeCatalogItem') ?? 'LargeCatalogItem',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'searchItemId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.asyncItem?.code ?? '',
      id: 'asyncItem.code',
      size: 220,
      minSize: 140,
      relation: { association: 'asyncItem' },
      label: () =>
        translator?.translate('fixture.relation-host-view.LargeCatalogItem') ?? 'LargeCatalogItem',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'asyncItemId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.gridItem?.code ?? '',
      id: 'gridItem.code',
      size: 220,
      minSize: 140,
      relation: { association: 'gridItem' },
      label: () =>
        translator?.translate('fixture.relation-host-view.LargeCatalogItem') ?? 'LargeCatalogItem',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'gridItemId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.multipleSelectItems ?? [])
          .map((multipleSelectItem) => multipleSelectItem?.code)
          .filter(Boolean)
          .join(', '),
      id: 'multipleSelectItems.code',
      size: 220,
      minSize: 140,
      relation: { association: 'multipleSelectItems' },
      label: () =>
        translator?.translate('fixture.relation-host-view.MultipleSelectItems') ??
        'MultipleSelectItems',
      header: () =>
        translator?.translate('fixture.relation-host-view.MultipleSelectItems') ??
        'MultipleSelectItems',
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.multipleSearchItems ?? [])
          .map((multipleSearchItem) => multipleSearchItem?.code)
          .filter(Boolean)
          .join(', '),
      id: 'multipleSearchItems.code',
      size: 220,
      minSize: 140,
      relation: { association: 'multipleSearchItems' },
      label: () =>
        translator?.translate('fixture.relation-host-view.MultipleSearchItems') ??
        'MultipleSearchItems',
      header: () =>
        translator?.translate('fixture.relation-host-view.MultipleSearchItems') ??
        'MultipleSearchItems',
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.asyncMultipleItems ?? [])
          .map((asyncMultipleItem) => asyncMultipleItem?.code)
          .filter(Boolean)
          .join(', '),
      id: 'asyncMultipleItems.code',
      size: 220,
      minSize: 140,
      relation: { association: 'asyncMultipleItems' },
      label: () =>
        translator?.translate('fixture.relation-host-view.AsyncMultipleItems') ??
        'AsyncMultipleItems',
      header: () =>
        translator?.translate('fixture.relation-host-view.AsyncMultipleItems') ??
        'AsyncMultipleItems',
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.gridMultipleItems ?? [])
          .map((gridMultipleItem) => gridMultipleItem?.code)
          .filter(Boolean)
          .join(', '),
      id: 'gridMultipleItems.code',
      size: 220,
      minSize: 140,
      relation: { association: 'gridMultipleItems' },
      label: () =>
        translator?.translate('fixture.relation-host-view.GridMultipleItems') ??
        'GridMultipleItems',
      header: () =>
        translator?.translate('fixture.relation-host-view.GridMultipleItems') ??
        'GridMultipleItems',
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
