/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BooleanCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalPaymentMethod } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getPaymentMethodStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalPaymentMethod>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('business-partner-portal.payment-method.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'externalId',
      id: 'externalId',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.payment-method.ExternalId') ?? 'ExternalId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('business-partner-portal.payment-method.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('business-partner-portal.payment-method.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'description',
      id: 'description',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.payment-method.Description') ??
        'Description',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'type',
      id: 'type',
      size: 120,
      label: () => translator?.translate('business-partner-portal.payment-method.Type') ?? 'Type',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: [
          'ELECTRONIC',
          'CASH',
          'CHECK',
          'CARD',
          'WIRE',
          'DIRECT_DEBIT',
          'DIGITAL_WALLET',
          'OTHER',
        ],
        i18nPrefix: 'business-partner-portal.payment-method.Type',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.payment-method.Type' },
        }),
    },
    {
      accessorKey: 'direction',
      id: 'direction',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.payment-method.Direction') ?? 'Direction',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['INCOMING', 'OUTGOING'],
        i18nPrefix: 'business-partner-portal.payment-method.Direction',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.payment-method.Direction' },
        }),
    },
    {
      accessorKey: 'isAccountNumberRequired',
      id: 'isAccountNumberRequired',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.payment-method.IsAccountNumberRequired') ??
        'IsAccountNumberRequired',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'isRoutingInfoRequired',
      id: 'isRoutingInfoRequired',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.payment-method.IsRoutingInfoRequired') ??
        'IsRoutingInfoRequired',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'isRecurringSupported',
      id: 'isRecurringSupported',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.payment-method.IsRecurringSupported') ??
        'IsRecurringSupported',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'sort',
      id: 'sort',
      size: 100,
      label: () => translator?.translate('business-partner-portal.payment-method.Sort') ?? 'Sort',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.payment-method.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
