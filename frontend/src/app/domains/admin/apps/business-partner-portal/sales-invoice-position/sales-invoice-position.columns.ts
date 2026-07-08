/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalSalesInvoicePosition } from '@src/src/app/aurora.types';

export const getSalesInvoicePositionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalSalesInvoicePosition>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.salesInvoiceHeader?.invoiceNumber ?? '',
      id: 'salesInvoiceHeader.invoiceNumber',
      size: 220,
      minSize: 140,
      relation: { association: 'salesInvoiceHeader' },
      label: () =>
        translator?.translate(
          'business-partner-portal.sales-invoice-position.SalesInvoiceHeader',
        ) ?? 'SalesInvoiceHeader',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'positionNumber',
      id: 'positionNumber',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.PositionNumber') ??
        'PositionNumber',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'description',
      id: 'description',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.Description') ??
        'Description',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'productCode',
      id: 'productCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.ProductCode') ??
        'ProductCode',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'quantity',
      id: 'quantity',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.Quantity') ??
        'Quantity',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'unitPrice',
      id: 'unitPrice',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.UnitPrice') ??
        'UnitPrice',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'discountPercent',
      id: 'discountPercent',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.DiscountPercent') ??
        'DiscountPercent',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'discountAmount',
      id: 'discountAmount',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.DiscountAmount') ??
        'DiscountAmount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'taxPercent',
      id: 'taxPercent',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.TaxPercent') ??
        'TaxPercent',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'taxAmount',
      id: 'taxAmount',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.TaxAmount') ??
        'TaxAmount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'subtotal',
      id: 'subtotal',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.Subtotal') ??
        'Subtotal',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'positionTotal',
      id: 'positionTotal',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.PositionTotal') ??
        'PositionTotal',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'notes',
      id: 'notes',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-position.Notes') ?? 'Notes',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
