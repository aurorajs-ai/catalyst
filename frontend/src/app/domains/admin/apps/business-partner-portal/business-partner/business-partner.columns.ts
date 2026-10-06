/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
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
      accessorFn: (row) => row.tenant?.name ?? '',
      id: 'tenant.name',
      size: 220,
      minSize: 140,
      relation: { association: 'tenant' },
      label: () =>
        translator?.translate('business-partner-portal.business-partner.Tenant') ?? 'Tenant',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: relationCell<BusinessPartnerPortalBusinessPartner, 'tenant'>('tenant'),
    },
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.RowId') ?? 'RowId',
      sortable: true,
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
        translator?.translate('business-partner-portal.business-partner.ExternalId') ??
        'ExternalId',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'type',
      id: 'type',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('business-partner-portal.business-partner.Type') ?? 'Type',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'tin',
      id: 'tin',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('business-partner-portal.business-partner.Tin') ?? 'Tin',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'tinKeys',
      id: 'tinKeys',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.TinKeys') ?? 'TinKeys',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.purchasesFiscalPosition?.name ?? '',
      id: 'purchasesFiscalPosition.name',
      size: 220,
      minSize: 140,
      relation: { association: 'purchasesFiscalPosition' },
      label: () =>
        translator?.translate(
          'business-partner-portal.business-partner.PurchasesFiscalPositionId',
        ) ?? 'Purchases fiscal position',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'email',
      id: 'email',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.Email') ?? 'Email',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'website',
      id: 'website',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.Website') ?? 'Website',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'phone',
      id: 'phone',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.Phone') ?? 'Phone',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'phoneCountryPrefix',
      id: 'phoneCountryPrefix',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.PhoneCountryPrefix') ??
        'PhoneCountryPrefix',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'phoneSanitized',
      id: 'phoneSanitized',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.business-partner.PhoneSanitized') ??
        'PhoneSanitized',
      sortable: true,
      searchable: true,
      filterable: true,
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
      size: 220,
      minSize: 140,
      relation: { association: 'legalEntities' },
      label: () =>
        translator?.translate('business-partner-portal.business-partner.LegalEntities') ??
        'LegalEntities',
      header: () =>
        translator?.translate('business-partner-portal.business-partner.LegalEntities') ??
        'LegalEntities',
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
