/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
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
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.tenant?.name ?? '',
      id: 'tenant.name',
      size: 300,
      relation: { association: 'tenant' },
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.Tenant') ?? 'Tenant',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'tenantId' },
      exportable: true,
      cell: relationCell<BusinessPartnerPortalSupplierDocument, 'tenant'>('tenant'),
    },
    {
      accessorFn: (row) => row.businessPartner?.tin ?? '',
      id: 'businessPartner.tin',
      size: 140,
      relation: { association: 'businessPartner' },
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.BusinessPartner') ??
        'BusinessPartner',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'businessPartnerId' },
      exportable: true,
      cell: relationCell<BusinessPartnerPortalSupplierDocument, 'businessPartner'>(
        'businessPartner',
      ),
    },
    {
      accessorFn: (row) => row.legalEntity?.name ?? '',
      id: 'legalEntity.name',
      size: 300,
      relation: { association: 'legalEntity' },
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.LegalEntity') ??
        'LegalEntity',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'legalEntityId' },
      exportable: true,
      cell: relationCell<BusinessPartnerPortalSupplierDocument, 'legalEntity'>('legalEntity'),
    },
    {
      accessorKey: 'receptionChannel',
      id: 'receptionChannel',
      size: 170,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ReceptionChannel') ??
        'ReceptionChannel',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['EMAIL', 'MANUAL', 'PORTAL'],
        i18nPrefix: 'business-partner-portal.supplier-document.ReceptionChannel',
      },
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
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.DocumentNumber') ??
        'DocumentNumber',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'documentType',
      id: 'documentType',
      size: 170,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.DocumentType') ??
        'DocumentType',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['INVOICE', 'CREDIT_NOTE', 'DEBIT_NOTE', 'PROFORMA', 'OTHER'],
        i18nPrefix: 'business-partner-portal.supplier-document.DocumentType',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.supplier-document.DocumentType' },
        }),
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 150,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: [
          'PENDING_UPLOAD',
          'UPLOADED',
          'VALIDATED',
          'SENT_FOR_PROCESSING',
          'PROCESSING',
          'PROCESSED',
          'LINKED',
          'ERROR',
          'REJECTED',
          'DISCARDED',
        ],
        i18nPrefix: 'business-partner-portal.supplier-document.Status',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.supplier-document.Status' },
        }),
    },
    {
      accessorKey: 'classification',
      id: 'classification',
      size: 130,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.Classification') ??
        'Classification',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['INVOICE', 'DOUBTFUL', 'NOT_INVOICE'],
        i18nPrefix: 'business-partner-portal.supplier-document.Classification',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.supplier-document.Classification' },
        }),
    },
    {
      accessorKey: 'fileHash',
      id: 'fileHash',
      size: 160,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.FileHash') ?? 'FileHash',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierInvoiceNumber',
      id: 'supplierInvoiceNumber',
      size: 270,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.SupplierInvoiceNumber') ??
        'SupplierInvoiceNumber',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierInvoiceDate',
      id: 'supplierInvoiceDate',
      size: 270,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.SupplierInvoiceDate') ??
        'SupplierInvoiceDate',
      sortable: true,
      filterable: true,
      filter: { type: 'date' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'supplierInvoiceAmount',
      id: 'supplierInvoiceAmount',
      size: 280,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.SupplierInvoiceAmount') ??
        'SupplierInvoiceAmount',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'currencyCode',
      id: 'currencyCode',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.CurrencyCode') ??
        'CurrencyCode',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalDocumentId',
      id: 'externalDocumentId',
      size: 210,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ExternalDocumentId') ??
        'ExternalDocumentId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalCompanyCode',
      id: 'externalCompanyCode',
      size: 230,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ExternalCompanyCode') ??
        'ExternalCompanyCode',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalProcessingStatus',
      id: 'externalProcessingStatus',
      size: 270,
      label: () =>
        translator?.translate(
          'business-partner-portal.supplier-document.ExternalProcessingStatus',
        ) ?? 'ExternalProcessingStatus',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.purchaseInvoiceHeader?.invoiceNumber ?? '',
      id: 'purchaseInvoiceHeader.invoiceNumber',
      size: 170,
      relation: { association: 'purchaseInvoiceHeader' },
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.PurchaseInvoiceHeader') ??
        'PurchaseInvoiceHeader',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'purchaseInvoiceHeaderId' },
      exportable: true,
      cell: relationCell<BusinessPartnerPortalSupplierDocument, 'purchaseInvoiceHeader'>(
        'purchaseInvoiceHeader',
      ),
    },
    {
      accessorKey: 'sentForProcessingAt',
      id: 'sentForProcessingAt',
      size: 260,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.SentForProcessingAt') ??
        'SentForProcessingAt',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'processedAt',
      id: 'processedAt',
      size: 210,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ProcessedAt') ??
        'ProcessedAt',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'linkedAt',
      id: 'linkedAt',
      size: 190,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.LinkedAt') ?? 'LinkedAt',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'errorCode',
      id: 'errorCode',
      size: 150,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ErrorCode') ?? 'ErrorCode',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'errorMessage',
      id: 'errorMessage',
      size: 300,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.ErrorMessage') ??
        'ErrorMessage',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'retryCount',
      id: 'retryCount',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.RetryCount') ??
        'RetryCount',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'lastRetryAt',
      id: 'lastRetryAt',
      size: 150,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.LastRetryAt') ??
        'LastRetryAt',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'notes',
      id: 'notes',
      size: 300,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.Notes') ?? 'Notes',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierNotes',
      id: 'supplierNotes',
      size: 300,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.SupplierNotes') ??
        'SupplierNotes',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'rejectionNotes',
      id: 'rejectionNotes',
      size: 300,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.RejectionNotes') ??
        'RejectionNotes',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isArchived',
      id: 'isArchived',
      size: 110,
      label: () =>
        translator?.translate('business-partner-portal.supplier-document.IsArchived') ??
        'IsArchived',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
