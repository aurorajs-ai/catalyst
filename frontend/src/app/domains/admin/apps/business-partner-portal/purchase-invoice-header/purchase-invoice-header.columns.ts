/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { DateCell, resolveI18nValue, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
// #region customizations
import { PurchaseInvoiceHeaderStateBadge } from './features/purchase-invoice-header-state-badge.component';
// #endregion

export const getPurchaseInvoiceHeaderStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalPurchaseInvoiceHeader>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'invoiceNumber',
      id: 'invoiceNumber',
      size: 160,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.InvoiceNumber') ??
        'InvoiceNumber',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      // #region customizations
      // Name resolved in the active language; the column sorts by the state order (`sort`)
      // because a per-locale jsonb has no text order and the server cannot iLike it, so it is
      // declared non-searchable and non-filterable instead of filtering on the sort field.
      accessorFn: (row) =>
        resolveI18nValue(
          row.state?.nameI18n as Record<string, string> | undefined,
          translator?.getActiveLang(),
          row.state?.translatedLocales,
        ),
      id: 'state.sort',
      // #endregion
      size: 180,
      relation: { association: 'state' },
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.StateMachineState',
        ) ?? 'StateMachineState',
      sortable: true,
      searchable: false,
      filterable: false,
      exportable: true,
      // #region customizations
      // The state's own color, set in the machine configuration; exports keep the plain name.
      cell: (info) =>
        flexRenderComponent(PurchaseInvoiceHeaderStateBadge, {
          inputs: {
            nameI18n: info.row.original.state?.nameI18n,
            translatedLocales: info.row.original.state?.translatedLocales,
            color: info.row.original.state?.color,
          },
        }),
      // #endregion
    },
    {
      // #region customizations
      // Accounting state SAP reported, empty until its first report. Like `state`, it sorts by the
      // order of the state and is not searched or filtered as text.
      accessorFn: (row) =>
        resolveI18nValue(
          row.erpStatus?.nameI18n as Record<string, string> | undefined,
          translator?.getActiveLang(),
          row.erpStatus?.translatedLocales,
        ),
      id: 'erpStatus.sort',
      // #endregion
      size: 180,
      relation: { association: 'erpStatus' },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.ErpStatus') ??
        'ErpStatus',
      sortable: true,
      searchable: false,
      filterable: false,
      exportable: true,
      // #region customizations
      cell: (info) =>
        flexRenderComponent(PurchaseInvoiceHeaderStateBadge, {
          inputs: {
            nameI18n: info.row.original.erpStatus?.nameI18n,
            translatedLocales: info.row.original.erpStatus?.translatedLocales,
            color: info.row.original.erpStatus?.color,
          },
        }),
      // #endregion
    },
    {
      accessorKey: 'supplierInvoiceNumber',
      id: 'supplierInvoiceNumber',
      size: 250,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierInvoiceNumber',
        ) ?? 'SupplierInvoiceNumber',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'originalSupplierInvoiceNumber',
      id: 'originalSupplierInvoiceNumber',
      size: 230,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.OriginalSupplierInvoiceNumber',
        ) ?? 'OriginalSupplierInvoiceNumber',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalId',
      id: 'externalId',
      size: 160,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.ExternalId') ??
        'ExternalId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      // #region customizations
      // The business partner has no name column: its name lives on its IamTenant.
      accessorFn: (row) => row.businessPartner?.tenant?.name ?? '',
      id: 'businessPartner.tenant.name',
      size: 260,
      relation: { association: 'businessPartner', include: [{ association: 'tenant' }] },
      // The backend orders by a to-one dot-path of one relation hop at most; this one has two.
      sortable: false,
      // A non-sortable column gets no SortButton header, so TanStack would render its id.
      header: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.BusinessPartnerName',
        ) ?? 'BusinessPartnerName',
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.BusinessPartnerName',
        ) ?? 'BusinessPartnerName',
      // #endregion
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.legalEntity?.name ?? '',
      id: 'legalEntity.name',
      size: 300,
      relation: { association: 'legalEntity' },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.LegalEntity') ??
        'LegalEntity',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'legalEntityId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.fiscalPosition?.name ?? '',
      id: 'fiscalPosition.name',
      size: 180,
      relation: { association: 'fiscalPosition' },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.Position') ??
        'Position',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'fiscalPositionId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierLegalName',
      id: 'supplierLegalName',
      size: 260,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierLegalName',
        ) ?? 'SupplierLegalName',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierTin',
      id: 'supplierTin',
      size: 180,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.SupplierTin') ??
        'SupplierTin',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierAddressLine1',
      id: 'supplierAddressLine1',
      size: 260,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierAddressLine1',
        ) ?? 'SupplierAddressLine1',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierAddressLine2',
      id: 'supplierAddressLine2',
      size: 250,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierAddressLine2',
        ) ?? 'SupplierAddressLine2',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierCity',
      id: 'supplierCity',
      size: 180,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.SupplierCity') ??
        'SupplierCity',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierPostalCode',
      id: 'supplierPostalCode',
      size: 220,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierPostalCode',
        ) ?? 'SupplierPostalCode',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierProvince',
      id: 'supplierProvince',
      size: 190,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.SupplierProvince') ??
        'SupplierProvince',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierCountryCode',
      id: 'supplierCountryCode',
      size: 245,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierCountryCode',
        ) ?? 'SupplierCountryCode',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'legalEntityLegalName',
      id: 'legalEntityLegalName',
      size: 260,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.LegalEntityLegalName',
        ) ?? 'LegalEntityLegalName',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'legalEntityTin',
      id: 'legalEntityTin',
      size: 180,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.LegalEntityTin') ??
        'LegalEntityTin',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'invoiceDate',
      id: 'invoiceDate',
      size: 150,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.InvoiceDate') ??
        'InvoiceDate',
      sortable: true,
      filterable: true,
      filter: { type: 'date' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'registrationDate',
      id: 'registrationDate',
      size: 150,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.RegistrationDate') ??
        'RegistrationDate',
      sortable: true,
      filterable: true,
      filter: { type: 'date' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'receivedDate',
      id: 'receivedDate',
      size: 165,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.ReceivedDate') ??
        'ReceivedDate',
      sortable: true,
      filterable: true,
      filter: { type: 'date' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'dueDate',
      id: 'dueDate',
      size: 180,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.DueDate') ??
        'DueDate',
      sortable: true,
      filterable: true,
      filter: { type: 'date' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    // #region customizations
    // The category is the stable vocabulary the code reasons on: filtering by it groups the
    // client-defined states (all review states, everything sent or archived).
    {
      accessorFn: (row) => row.state?.category?.label ?? '',
      id: 'state.category.label',
      size: 170,
      relation: { association: 'state', include: [{ association: 'category' }] },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.StateCategory') ??
        'StateCategory',
      sortable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    // #endregion
    {
      accessorKey: 'issues',
      id: 'issues',
      size: 200,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.Issues') ?? 'Issues',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enumArray',
        options: [
          'SUPPLIER_TIN_MISMATCH',
          'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
          'SEVERAL_SUPPLIERS',
          'REQUIRED_FIELDS_MISSING',
          'TAX_ERROR',
          'DOUBTFUL_DOCUMENT',
          'EXTRACTION_FAILED',
          'EXTENDING_FAILED',
          'RULE_REVIEW',
          'WITHOUT_SUPPLIER',
          'DUPLICATED',
          'HELD',
          'ARCHIVE_FAILED',
          'TIMEOUT',
          'SEND_ERP_ERROR',
        ],
        i18nPrefix: 'business-partner-portal.purchase-invoice-header.Issues',
      },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'subtotal',
      id: 'subtotal',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.Subtotal') ??
        'Subtotal',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'taxAmount',
      id: 'taxAmount',
      size: 180,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.TaxAmount') ??
        'TaxAmount',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'totalAmount',
      id: 'totalAmount',
      size: 130,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.TotalAmount') ??
        'TotalAmount',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'paidAmount',
      id: 'paidAmount',
      size: 140,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.PaidAmount') ??
        'PaidAmount',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'currencyCode',
      id: 'currencyCode',
      size: 140,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.CurrencyCode') ??
        'CurrencyCode',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'paymentMethodLabel',
      id: 'paymentMethodLabel',
      size: 270,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.PaymentMethodLabel',
        ) ?? 'PaymentMethodLabel',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.paymentMethod?.name ?? '',
      id: 'paymentMethod.name',
      size: 180,
      relation: { association: 'paymentMethod' },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.PaymentMethod') ??
        'PaymentMethod',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'paymentMethodId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'paymentTermDays',
      id: 'paymentTermDays',
      size: 170,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.PaymentTermDays') ??
        'PaymentTermDays',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'notes',
      id: 'notes',
      size: 300,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.Notes') ?? 'Notes',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'approvalNotes',
      id: 'approvalNotes',
      size: 300,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.ApprovalNotes') ??
        'ApprovalNotes',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.supplierDocument?.documentNumber ?? '',
      id: 'supplierDocument.documentNumber',
      size: 160,
      relation: { association: 'supplierDocument' },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.SupplierDocument') ??
        'SupplierDocument',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
