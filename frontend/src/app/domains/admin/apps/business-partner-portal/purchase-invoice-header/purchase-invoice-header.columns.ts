/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { DateCell, type DataTableColumnDef } from '@aurora';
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
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'invoiceNumber',
      id: 'invoiceNumber',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.InvoiceNumber') ??
        'InvoiceNumber',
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
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierInvoiceNumber',
        ) ?? 'SupplierInvoiceNumber',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'originalSupplierInvoiceNumber',
      id: 'originalSupplierInvoiceNumber',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.OriginalSupplierInvoiceNumber',
        ) ?? 'OriginalSupplierInvoiceNumber',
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
        translator?.translate('business-partner-portal.purchase-invoice-header.ExternalId') ??
        'ExternalId',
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
        translator?.translate('business-partner-portal.purchase-invoice-header.BusinessPartner') ??
        'BusinessPartner',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.legalEntity?.name ?? '',
      id: 'legalEntity.name',
      size: 220,
      minSize: 140,
      relation: { association: 'legalEntity' },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.LegalEntity') ??
        'LegalEntity',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.fiscalPosition?.name ?? '',
      id: 'fiscalPosition.name',
      size: 220,
      minSize: 140,
      relation: { association: 'fiscalPosition' },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.Position') ??
        'Position',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierLegalName',
      id: 'supplierLegalName',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierLegalName',
        ) ?? 'SupplierLegalName',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierTin',
      id: 'supplierTin',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.SupplierTin') ??
        'SupplierTin',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierAddressLine1',
      id: 'supplierAddressLine1',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierAddressLine1',
        ) ?? 'SupplierAddressLine1',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierAddressLine2',
      id: 'supplierAddressLine2',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierAddressLine2',
        ) ?? 'SupplierAddressLine2',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierCity',
      id: 'supplierCity',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.SupplierCity') ??
        'SupplierCity',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierPostalCode',
      id: 'supplierPostalCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierPostalCode',
        ) ?? 'SupplierPostalCode',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierProvince',
      id: 'supplierProvince',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.SupplierProvince') ??
        'SupplierProvince',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'supplierCountryCode',
      id: 'supplierCountryCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.SupplierCountryCode',
        ) ?? 'SupplierCountryCode',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'legalEntityLegalName',
      id: 'legalEntityLegalName',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.LegalEntityLegalName',
        ) ?? 'LegalEntityLegalName',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'legalEntityTin',
      id: 'legalEntityTin',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.LegalEntityTin') ??
        'LegalEntityTin',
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
        translator?.translate('business-partner-portal.purchase-invoice-header.InvoiceDate') ??
        'InvoiceDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'registrationDate',
      id: 'registrationDate',
      size: 140,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.RegistrationDate') ??
        'RegistrationDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'receivedDate',
      id: 'receivedDate',
      size: 140,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.ReceivedDate') ??
        'ReceivedDate',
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
        translator?.translate('business-partner-portal.purchase-invoice-header.DueDate') ??
        'DueDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorFn: (row) => row.state?.name ?? '',
      id: 'state.name',
      size: 220,
      minSize: 140,
      relation: { association: 'state' },
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.StateMachineState',
        ) ?? 'StateMachineState',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      // #region customizations
      // The state's own color, set in the machine configuration; exports keep the plain name.
      cell: (info) =>
        flexRenderComponent(PurchaseInvoiceHeaderStateBadge, {
          inputs: {
            name: info.row.original.state?.name,
            color: info.row.original.state?.color,
          },
        }),
    },
    // The category is the stable vocabulary the code reasons on: filtering by it groups the
    // client-defined states (all review states, everything sent or archived).
    {
      accessorFn: (row) => row.state?.category?.label ?? '',
      id: 'state.category.label',
      size: 180,
      minSize: 120,
      relation: { association: 'state', include: [{ association: 'category' }] },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.StateCategory') ??
        'StateCategory',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
      // #endregion
    },
    {
      accessorKey: 'issues',
      id: 'issues',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.Issues') ?? 'Issues',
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
        translator?.translate('business-partner-portal.purchase-invoice-header.Subtotal') ??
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
        translator?.translate('business-partner-portal.purchase-invoice-header.TaxAmount') ??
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
        translator?.translate('business-partner-portal.purchase-invoice-header.DiscountAmount') ??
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
        translator?.translate('business-partner-portal.purchase-invoice-header.TotalAmount') ??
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
        translator?.translate('business-partner-portal.purchase-invoice-header.PaidAmount') ??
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
        translator?.translate('business-partner-portal.purchase-invoice-header.CurrencyCode') ??
        'CurrencyCode',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'paymentMethodLabel',
      id: 'paymentMethodLabel',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate(
          'business-partner-portal.purchase-invoice-header.PaymentMethodLabel',
        ) ?? 'PaymentMethodLabel',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.paymentMethod?.name ?? '',
      id: 'paymentMethod.name',
      size: 220,
      minSize: 140,
      relation: { association: 'paymentMethod' },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.PaymentMethod') ??
        'PaymentMethod',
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
        translator?.translate('business-partner-portal.purchase-invoice-header.PaymentTermDays') ??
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
        translator?.translate('business-partner-portal.purchase-invoice-header.Notes') ?? 'Notes',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'approvalNotes',
      id: 'approvalNotes',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.ApprovalNotes') ??
        'ApprovalNotes',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.supplierDocument?.documentNumber ?? '',
      id: 'supplierDocument.documentNumber',
      size: 220,
      minSize: 140,
      relation: { association: 'supplierDocument' },
      label: () =>
        translator?.translate('business-partner-portal.purchase-invoice-header.SupplierDocument') ??
        'SupplierDocument',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
