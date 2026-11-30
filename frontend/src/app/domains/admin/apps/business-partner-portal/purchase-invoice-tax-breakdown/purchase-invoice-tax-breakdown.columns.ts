/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalPurchaseInvoiceTaxBreakdown } from '@src/src/app/aurora.types';

export const getPurchaseInvoiceTaxBreakdownStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-tax-breakdown.RowId') ??
        'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.purchaseInvoiceHeader?.invoiceNumber ?? '',
      id: 'purchaseInvoiceHeader.invoiceNumber',
      size: 220,
      minSize: 140,
      relation: { association: 'purchaseInvoiceHeader' },
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-tax-breakdown.PurchaseInvoiceHeader',
        ) ?? 'PurchaseInvoiceHeader',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'purchaseInvoiceHeaderId' },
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
        translator?.translate('business-partner-portal.purchase-invoice-tax-breakdown.Tax') ??
        'Tax',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'taxId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'label',
      id: 'label',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-tax-breakdown.Label') ??
        'Label',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'percentage',
      id: 'percentage',
      size: 100,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-tax-breakdown.Percentage',
        ) ?? 'Percentage',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'base',
      id: 'base',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-tax-breakdown.Base') ??
        'Base',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'amount',
      id: 'amount',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-tax-breakdown.Amount') ??
        'Amount',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
