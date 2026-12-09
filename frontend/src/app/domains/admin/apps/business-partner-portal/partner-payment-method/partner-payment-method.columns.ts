/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BooleanCell, DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalPartnerPaymentMethod } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getPartnerPaymentMethodStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalPartnerPaymentMethod>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.partner-payment-method.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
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
        translator?.translate('business-partner-portal.partner-payment-method.BusinessPartner') ??
        'BusinessPartner',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'businessPartnerId' },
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
        translator?.translate('business-partner-portal.partner-payment-method.PaymentMethod') ??
        'PaymentMethod',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'paymentMethodId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'label',
      id: 'label',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-payment-method.Label') ?? 'Label',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'accountHolderName',
      id: 'accountHolderName',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-payment-method.AccountHolderName') ??
        'AccountHolderName',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'bankName',
      id: 'bankName',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-payment-method.BankName') ??
        'BankName',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'currencyCode',
      id: 'currencyCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.partner-payment-method.CurrencyCode') ??
        'CurrencyCode',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'expirationDate',
      id: 'expirationDate',
      size: 140,
      label: () =>
        translator?.translate('business-partner-portal.partner-payment-method.ExpirationDate') ??
        'ExpirationDate',
      sortable: true,
      filterable: true,
      filter: { type: 'date' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'isPrimary',
      id: 'isPrimary',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.partner-payment-method.IsPrimary') ??
        'IsPrimary',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.partner-payment-method.IsActive') ??
        'IsActive',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'notes',
      id: 'notes',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-payment-method.Notes') ?? 'Notes',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'lastUsedAt',
      id: 'lastUsedAt',
      size: 165,
      label: () =>
        translator?.translate('business-partner-portal.partner-payment-method.LastUsedAt') ??
        'LastUsedAt',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
  ];
};
