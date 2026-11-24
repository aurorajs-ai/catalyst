/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalPurchaseInvoiceTrace } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getPurchaseInvoiceTraceStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalPurchaseInvoiceTrace>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-trace.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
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
          'business-partner-portal.purchase-invoice-trace.PurchaseInvoiceHeader',
        ) ?? 'PurchaseInvoiceHeader',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'eventType',
      id: 'eventType',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-trace.EventType') ??
        'EventType',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.purchase-invoice-trace.EventType' },
        }),
    },
    {
      accessorKey: 'detail',
      id: 'detail',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-trace.Detail') ?? 'Detail',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
