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
          'business-partner-portal.purchase-invoice-trace.PurchaseInvoiceHeader',
        ) ?? 'PurchaseInvoiceHeader',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'purchaseInvoiceHeaderId' },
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
      filter: {
        type: 'enum',
        options: [
          'RULE_ACTION',
          'EXTRACTION_HANDLER_ERROR',
          'SUPPLIER_DATA_COPIED',
          'LEGAL_ENTITY_DATA_COPIED',
          'SUPPLIER_TIN_MISMATCH',
          'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
          'SUPPLIER_NAME_TIEBREAK',
          'TAX_UNMATCHED',
          'TAX_AMBIGUOUS',
          'TAX_AMOUNT_MISMATCH',
          'TOTAL_AMOUNT_MISMATCH',
          'LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED',
          'TAX_RATE_DEDUCED',
          'PDF_FORWARD_FAILED',
          'EXTRACTION_STEP_TWO_REQUESTED',
          'EXTRACTION_STEP_TWO_FIELDS_READ',
          'REQUIRED_EXTRACTION_FIELDS_MISSING',
          'SENT_TO_ERP',
          'SEND_FAILED',
          'ARCHIVED',
          'ARCHIVE_FAILED',
        ],
        i18nPrefix: 'business-partner-portal.purchase-invoice-trace.EventType',
      },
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
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
