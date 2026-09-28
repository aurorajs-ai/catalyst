/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BooleanCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalTax } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getTaxStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalTax>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('business-partner-portal.tax.RowId') ?? 'RowId',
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
      label: () => translator?.translate('business-partner-portal.tax.ExternalId') ?? 'ExternalId',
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
      label: () => translator?.translate('business-partner-portal.tax.Code') ?? 'Code',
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
      label: () => translator?.translate('business-partner-portal.tax.Name') ?? 'Name',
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
      label: () => translator?.translate('business-partner-portal.tax.Percentage') ?? 'Percentage',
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
      label: () => translator?.translate('business-partner-portal.tax.TaxGroup') ?? 'TaxGroup',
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
      label: () => translator?.translate('business-partner-portal.tax.Category') ?? 'Category',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.tax.Category' },
        }),
    },
    {
      accessorKey: 'scope',
      id: 'scope',
      size: 120,
      label: () => translator?.translate('business-partner-portal.tax.Scope') ?? 'Scope',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'business-partner-portal.tax.Scope' } }),
    },
    {
      accessorFn: (row) => row.country?.name ?? '',
      id: 'country.name',
      size: 220,
      minSize: 140,
      relation: { association: 'country' },
      label: () => translator?.translate('business-partner-portal.tax.Country') ?? 'Country',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.fiscalPositions ?? [])
          .map((fiscalPosition) => fiscalPosition?.name)
          .filter(Boolean)
          .join(', '),
      id: 'fiscalPositions.name',
      size: 220,
      minSize: 140,
      relation: { association: 'fiscalPositions' },
      label: () =>
        translator?.translate('business-partner-portal.tax.FiscalPositions') ?? 'FiscalPositions',
      header: () =>
        translator?.translate('business-partner-portal.tax.FiscalPositions') ?? 'FiscalPositions',
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () => translator?.translate('business-partner-portal.tax.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
