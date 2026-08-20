/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalSalesInvoiceHeader } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getSalesInvoiceHeaderStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalSalesInvoiceHeader>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'invoiceNumber',
      id: 'invoiceNumber',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.InvoiceNumber') ??
        'InvoiceNumber',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalId',
      id: 'externalId',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.ExternalId') ??
        'ExternalId',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalSystemCode',
      id: 'externalSystemCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.ExternalSystemCode') ??
        'ExternalSystemCode',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.businessPartner?.tin ?? '',
      id: 'businessPartner.tin',
      size: 220,
      minSize: 140,
      relation: { association: 'businessPartner' },
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.BusinessPartner') ??
        'BusinessPartner',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'invoiceDate',
      id: 'invoiceDate',
      size: 140,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.InvoiceDate') ??
        'InvoiceDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'dueDate',
      id: 'dueDate',
      size: 140,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.DueDate') ?? 'DueDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.sales-invoice-header.Status' },
        }),
    },
    {
      accessorKey: 'subtotal',
      id: 'subtotal',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.Subtotal') ??
        'Subtotal',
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
        translator?.translate('business-partner-portal.sales-invoice-header.TaxAmount') ??
        'TaxAmount',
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
        translator?.translate('business-partner-portal.sales-invoice-header.DiscountAmount') ??
        'DiscountAmount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'totalAmount',
      id: 'totalAmount',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.TotalAmount') ??
        'TotalAmount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'paidAmount',
      id: 'paidAmount',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.PaidAmount') ??
        'PaidAmount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'currencyCode',
      id: 'currencyCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.CurrencyCode') ??
        'CurrencyCode',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'paymentTermDays',
      id: 'paymentTermDays',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.PaymentTermDays') ??
        'PaymentTermDays',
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
        translator?.translate('business-partner-portal.sales-invoice-header.Notes') ?? 'Notes',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'customerNotes',
      id: 'customerNotes',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.sales-invoice-header.CustomerNotes') ??
        'CustomerNotes',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
