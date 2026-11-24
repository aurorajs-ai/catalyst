/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalPurchaseInvoicePositionTax } from '@src/src/app/aurora.types';

export const getPurchaseInvoicePositionTaxStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalPurchaseInvoicePositionTax>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-position-tax.RowId') ??
        'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.purchaseInvoicePosition?.positionNumber ?? '',
      id: 'purchaseInvoicePosition.positionNumber',
      size: 220,
      minSize: 140,
      relation: { association: 'purchaseInvoicePosition' },
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-position-tax.PurchaseInvoicePosition',
        ) ?? 'PurchaseInvoicePosition',
      sortable: true,
      // NOT searchable/filterable: the search box and the filter UI default to 'iLike'
      // ('contains'), and this column's accessor is 'purchaseInvoicePosition.positionNumber', a 'smallint' column —
      // Postgres has no 'smallint ~~* text' operator, so either would abort the paginate query.
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.tax?.name ?? '',
      id: 'tax.name',
      size: 220,
      minSize: 140,
      relation: { association: 'tax' },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-position-tax.Tax') ?? 'Tax',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'label',
      id: 'label',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-position-tax.Label') ??
        'Label',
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
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-position-tax.Percentage') ??
        'Percentage',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'amount',
      id: 'amount',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-position-tax.Amount') ??
        'Amount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
