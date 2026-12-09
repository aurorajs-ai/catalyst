/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BooleanCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalPartnerAddress } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getPartnerAddressStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalPartnerAddress>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.partner-address.RowId') ?? 'RowId',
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
        translator?.translate('business-partner-portal.partner-address.ExternalId') ?? 'ExternalId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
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
        translator?.translate('business-partner-portal.partner-address.Tenant') ?? 'Tenant',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'tenantId' },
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
        translator?.translate('business-partner-portal.partner-address.BusinessPartner') ??
        'BusinessPartner',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'businessPartnerId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'type',
      id: 'type',
      size: 120,
      label: () => translator?.translate('business-partner-portal.partner-address.Type') ?? 'Type',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['BILLING', 'SHIPPING', 'OFFICE', 'WAREHOUSE', 'HEADQUARTERS', 'OTHER'],
        i18nPrefix: 'business-partner-portal.partner-address.Type',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.partner-address.Type' },
        }),
    },
    {
      accessorKey: 'label',
      id: 'label',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-address.Label') ?? 'Label',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'addressLine1',
      id: 'addressLine1',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-address.AddressLine1') ??
        'AddressLine1',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'addressLine2',
      id: 'addressLine2',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-address.AddressLine2') ??
        'AddressLine2',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'city',
      id: 'city',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('business-partner-portal.partner-address.City') ?? 'City',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'postalCode',
      id: 'postalCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.partner-address.PostalCode') ?? 'PostalCode',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.country?.name ?? '',
      id: 'country.name',
      size: 220,
      minSize: 140,
      relation: { association: 'country' },
      label: () =>
        translator?.translate('business-partner-portal.partner-address.Country') ?? 'Country',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'countryId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.administrativeAreaLevel1?.name ?? '',
      id: 'administrativeAreaLevel1.name',
      size: 220,
      minSize: 140,
      relation: { association: 'administrativeAreaLevel1' },
      label: () =>
        translator?.translate('business-partner-portal.partner-address.AdministrativeAreaLevel1') ??
        'AdministrativeAreaLevel1',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'administrativeAreaLevel1Id' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.administrativeAreaLevel2?.name ?? '',
      id: 'administrativeAreaLevel2.name',
      size: 220,
      minSize: 140,
      relation: { association: 'administrativeAreaLevel2' },
      label: () =>
        translator?.translate('business-partner-portal.partner-address.AdministrativeAreaLevel2') ??
        'AdministrativeAreaLevel2',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'administrativeAreaLevel2Id' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.administrativeAreaLevel3?.name ?? '',
      id: 'administrativeAreaLevel3.name',
      size: 220,
      minSize: 140,
      relation: { association: 'administrativeAreaLevel3' },
      label: () =>
        translator?.translate('business-partner-portal.partner-address.AdministrativeAreaLevel3') ??
        'AdministrativeAreaLevel3',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'administrativeAreaLevel3Id' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'latitude',
      id: 'latitude',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.partner-address.Latitude') ?? 'Latitude',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'longitude',
      id: 'longitude',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.partner-address.Longitude') ?? 'Longitude',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isPrimary',
      id: 'isPrimary',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.partner-address.IsPrimary') ?? 'IsPrimary',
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
        translator?.translate('business-partner-portal.partner-address.IsActive') ?? 'IsActive',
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
        translator?.translate('business-partner-portal.partner-address.Notes') ?? 'Notes',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getPartnerAddressEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalPartnerAddress>[] =>
  getPartnerAddressStandaloneColumns(properties).filter((c) => c.id !== 'tenant.name');
