/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BooleanCell, DateCell, EnumCell, relationCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalSupplierDocument } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getSupplierDocumentStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalSupplierDocument>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.tenant?.name ?? '',
      id: 'tenant.name',
      size: 220,
      minSize: 140,
      relation: { association: 'tenant' },
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.Tenant') ?? 'Tenant',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: relationCell<BusinessPartnerPortalSupplierDocument, 'tenant'>('tenant'),
    },
    {
      accessorFn: (row) => row.businessPartner?.tin ?? '',
      id: 'businessPartner.tin',
      size: 220,
      minSize: 140,
      relation: { association: 'businessPartner' },
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.BusinessPartner') ??
        'BusinessPartner',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: relationCell<BusinessPartnerPortalSupplierDocument, 'businessPartner'>(
        'businessPartner',
      ),
    },
    {
      accessorFn: (row) => row.legalEntity?.name ?? '',
      id: 'legalEntity.name',
      size: 220,
      minSize: 140,
      relation: { association: 'legalEntity' },
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.LegalEntity') ??
        'LegalEntity',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: relationCell<BusinessPartnerPortalSupplierDocument, 'legalEntity'>('legalEntity'),
    },
    {
      accessorKey: 'receptionChannel',
      id: 'receptionChannel',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ReceptionChannel') ??
        'ReceptionChannel',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.supplier-document.ReceptionChannel' },
        }),
    },
    {
      accessorKey: 'documentNumber',
      id: 'documentNumber',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.DocumentNumber') ??
        'DocumentNumber',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'documentType',
      id: 'documentType',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.DocumentType') ??
        'DocumentType',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.supplier-document.DocumentType' },
        }),
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.supplier-document.Status' },
        }),
    },
    {
      accessorKey: 'classification',
      id: 'classification',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.Classification') ??
        'Classification',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.supplier-document.Classification' },
        }),
    },
    {
      accessorKey: 'file',
      id: 'file',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.File') ?? 'File',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'fileHash',
      id: 'fileHash',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.FileHash') ?? 'FileHash',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierInvoiceNumber',
      id: 'supplierInvoiceNumber',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.SupplierInvoiceNumber') ??
        'SupplierInvoiceNumber',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierInvoiceDate',
      id: 'supplierInvoiceDate',
      size: 140,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.SupplierInvoiceDate') ??
        'SupplierInvoiceDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'supplierInvoiceAmount',
      id: 'supplierInvoiceAmount',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.SupplierInvoiceAmount') ??
        'SupplierInvoiceAmount',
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
        translator?.translate('business-partner-portal.supplier-document.CurrencyCode') ??
        'CurrencyCode',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalDocumentId',
      id: 'externalDocumentId',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ExternalDocumentId') ??
        'ExternalDocumentId',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalCompanyCode',
      id: 'externalCompanyCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ExternalCompanyCode') ??
        'ExternalCompanyCode',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalProcessingStatus',
      id: 'externalProcessingStatus',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate(
          'business-partner-portal.supplier-document.ExternalProcessingStatus',
        ) ?? 'ExternalProcessingStatus',
      sortable: true,
      searchable: true,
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
        translator?.translate('business-partner-portal.supplier-document.PurchaseInvoiceHeader') ??
        'PurchaseInvoiceHeader',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: relationCell<BusinessPartnerPortalSupplierDocument, 'purchaseInvoiceHeader'>(
        'purchaseInvoiceHeader',
      ),
    },
    {
      accessorKey: 'ocrConfidenceScore',
      id: 'ocrConfidenceScore',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.OcrConfidenceScore') ??
        'OcrConfidenceScore',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'ocrData',
      id: 'ocrData',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.OcrData') ?? 'OcrData',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'sentForProcessingAt',
      id: 'sentForProcessingAt',
      size: 165,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.SentForProcessingAt') ??
        'SentForProcessingAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'processedAt',
      id: 'processedAt',
      size: 165,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ProcessedAt') ??
        'ProcessedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'linkedAt',
      id: 'linkedAt',
      size: 165,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.LinkedAt') ?? 'LinkedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'errorCode',
      id: 'errorCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ErrorCode') ?? 'ErrorCode',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'errorMessage',
      id: 'errorMessage',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ErrorMessage') ??
        'ErrorMessage',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'retryCount',
      id: 'retryCount',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.RetryCount') ??
        'RetryCount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'lastRetryAt',
      id: 'lastRetryAt',
      size: 165,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.LastRetryAt') ??
        'LastRetryAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'notes',
      id: 'notes',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.Notes') ?? 'Notes',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierNotes',
      id: 'supplierNotes',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.SupplierNotes') ??
        'SupplierNotes',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'rejectionNotes',
      id: 'rejectionNotes',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.RejectionNotes') ??
        'RejectionNotes',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isArchived',
      id: 'isArchived',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.IsArchived') ??
        'IsArchived',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
