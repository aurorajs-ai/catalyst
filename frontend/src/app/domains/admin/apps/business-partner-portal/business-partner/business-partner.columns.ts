/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import { relationCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalBusinessPartner } from '@src/src/app/aurora.types';

export const getBusinessPartnerStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalBusinessPartner>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.tenant?.name ?? '',
      id: 'tenant.name',
      size: 440,
      relation: { association: 'tenant' },
      label: () =>
        translator?.translate('business-partner-portal.business-partner.Tenant') ?? 'Tenant',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'tenantId' },
      exportable: true,
      cell: relationCell<BusinessPartnerPortalBusinessPartner, 'tenant'>('tenant'),
    },
    {
      accessorKey: 'externalId',
      id: 'externalId',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.ExternalId') ??
        'ExternalId',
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
      size: 100,
      label: () => translator?.translate('business-partner-portal.business-partner.Type') ?? 'Type',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enumArray',
        options: ['CUSTOMER', 'SUPPLIER', 'VENDOR', 'AFFILIATE', 'PARTNER', 'OTHER'],
        i18nPrefix: 'business-partner-portal.business-partner.Type',
      },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'tin',
      id: 'tin',
      size: 110,
      label: () => translator?.translate('business-partner-portal.business-partner.Tin') ?? 'Tin',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.purchasesFiscalPosition?.name ?? '',
      id: 'purchasesFiscalPosition.name',
      size: 220,
      relation: { association: 'purchasesFiscalPosition' },
      label: () =>
        translator?.translate(
          'business-partner-portal.business-partner.PurchasesFiscalPositionId',
        ) ?? 'Purchases fiscal position',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'purchasesFiscalPositionId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'email',
      id: 'email',
      size: 260,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.Email') ?? 'Email',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'website',
      id: 'website',
      size: 220,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.Website') ?? 'Website',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'phone',
      id: 'phone',
      size: 140,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.Phone') ?? 'Phone',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'phoneCountryPrefix',
      id: 'phoneCountryPrefix',
      size: 160,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.PhoneCountryPrefix') ??
        'PhoneCountryPrefix',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'phoneSanitized',
      id: 'phoneSanitized',
      size: 190,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.PhoneSanitized') ??
        'PhoneSanitized',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.legalEntities ?? [])
          .map((legalEntity) => legalEntity?.name)
          .filter(Boolean)
          .join(', '),
      id: 'legalEntities.name',
      size: 300,
      relation: { association: 'legalEntities' },
      label: () =>
        translator?.translate('business-partner-portal.business-partner.LegalEntities') ??
        'LegalEntities',
      header: () =>
        translator?.translate('business-partner-portal.business-partner.LegalEntities') ??
        'LegalEntities',
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
