/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { BooleanCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type FiscalTax } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getTaxStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<FiscalTax>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('fiscal.tax.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalId',
      id: 'externalId',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('fiscal.tax.ExternalId') ?? 'ExternalId',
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
      label: () => translator?.translate('fiscal.tax.Code') ?? 'Code',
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
      label: () => translator?.translate('fiscal.tax.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'percentage',
      id: 'percentage',
      size: 100,
      label: () => translator?.translate('fiscal.tax.Percentage') ?? 'Percentage',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.taxGroup?.name ?? '',
      id: 'taxGroup.name',
      size: 220,
      minSize: 140,
      relation: { association: 'taxGroup' },
      label: () => translator?.translate('fiscal.tax.TaxGroup') ?? 'TaxGroup',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'category',
      id: 'category',
      size: 120,
      label: () => translator?.translate('fiscal.tax.Category') ?? 'Category',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'fiscal.tax.Category' } }),
    },
    {
      accessorKey: 'scope',
      id: 'scope',
      size: 120,
      label: () => translator?.translate('fiscal.tax.Scope') ?? 'Scope',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(EnumCell, { inputs: { prefix: 'fiscal.tax.Scope' } }),
    },
    {
      accessorFn: (row) => row.country?.name ?? '',
      id: 'country.name',
      size: 220,
      minSize: 140,
      relation: { association: 'country' },
      label: () => translator?.translate('fiscal.tax.Country') ?? 'Country',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.administrativeAreaLevel1?.name ?? '',
      id: 'administrativeAreaLevel1.name',
      size: 220,
      minSize: 140,
      relation: { association: 'administrativeAreaLevel1' },
      label: () =>
        translator?.translate('fiscal.tax.AdministrativeAreaLevel1') ?? 'AdministrativeAreaLevel1',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.positions ?? [])
          .map((position) => position?.name)
          .filter(Boolean)
          .join(', '),
      id: 'positions.name',
      size: 220,
      minSize: 140,
      relation: { association: 'positions' },
      label: () => translator?.translate('fiscal.tax.Positions') ?? 'Positions',
      header: () => translator?.translate('fiscal.tax.Positions') ?? 'Positions',
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () => translator?.translate('fiscal.tax.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
