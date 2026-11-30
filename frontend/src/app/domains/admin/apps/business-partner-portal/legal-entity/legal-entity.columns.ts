/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalLegalEntity } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { legalEntityConfigurationIssues } from './legal-entity-configuration';

export const getLegalEntityStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalLegalEntity>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('business-partner-portal.legal-entity.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('business-partner-portal.legal-entity.Code') ?? 'Code',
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
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity.ExternalId') ?? 'ExternalId',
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
      label: () => translator?.translate('business-partner-portal.legal-entity.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'legalName',
      id: 'legalName',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity.LegalName') ?? 'LegalName',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'tin',
      id: 'tin',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('business-partner-portal.legal-entity.Tin') ?? 'Tin',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'registrationNumber',
      id: 'registrationNumber',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity.RegistrationNumber') ??
        'RegistrationNumber',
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
        translator?.translate('business-partner-portal.legal-entity.AddressLine1') ??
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
        translator?.translate('business-partner-portal.legal-entity.AddressLine2') ??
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
      label: () => translator?.translate('business-partner-portal.legal-entity.City') ?? 'City',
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
        translator?.translate('business-partner-portal.legal-entity.PostalCode') ?? 'PostalCode',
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
        translator?.translate('business-partner-portal.legal-entity.Country') ?? 'Country',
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
        translator?.translate('business-partner-portal.legal-entity.AdministrativeAreaLevel1') ??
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
        translator?.translate('business-partner-portal.legal-entity.AdministrativeAreaLevel2') ??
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
        translator?.translate('business-partner-portal.legal-entity.AdministrativeAreaLevel3') ??
        'AdministrativeAreaLevel3',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'administrativeAreaLevel3Id' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.mailbox?.name ?? '',
      id: 'mailbox.name',
      size: 220,
      minSize: 140,
      relation: { association: 'mailbox' },
      label: () =>
        translator?.translate('business-partner-portal.legal-entity.Mailbox') ?? 'Mailbox',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'mailboxId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.archiveFileStorage?.name ?? '',
      id: 'archiveFileStorage.name',
      size: 220,
      minSize: 140,
      relation: { association: 'archiveFileStorage' },
      label: () =>
        translator?.translate('business-partner-portal.legal-entity.FileStorage') ?? 'FileStorage',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'archiveFileStorageId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    /* #region customizations */
    {
      // Derived from externalId and the linked mailbox (the mailbox.name column above loads the
      // relation). Not a stored column, so the server can neither sort nor filter by it.
      accessorFn: (row) => legalEntityConfigurationIssues(row).length === 0,
      id: 'isConfigurationComplete',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity.IsConfigurationComplete') ??
        'IsConfigurationComplete',
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    /* #endregion customizations */
    {
      accessorKey: 'sendWithUnmatchedTaxes',
      id: 'sendWithUnmatchedTaxes',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity.SendWithUnmatchedTaxes') ??
        'SendWithUnmatchedTaxes',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'sendWithAmbiguousTaxes',
      id: 'sendWithAmbiguousTaxes',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity.SendWithAmbiguousTaxes') ??
        'SendWithAmbiguousTaxes',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'rowAmountTolerance',
      id: 'rowAmountTolerance',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity.RowAmountTolerance') ??
        'RowAmountTolerance',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'totalAmountTolerance',
      id: 'totalAmountTolerance',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity.TotalAmountTolerance') ??
        'TotalAmountTolerance',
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
        translator?.translate('business-partner-portal.legal-entity.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorFn: (row) =>
        (row.businessPartners ?? [])
          .map((businessPartner) => businessPartner?.tin)
          .filter(Boolean)
          .join(', '),
      id: 'businessPartners.tin',
      size: 220,
      minSize: 140,
      relation: { association: 'businessPartners' },
      label: () =>
        translator?.translate('business-partner-portal.legal-entity.BusinessPartners') ??
        'BusinessPartners',
      header: () =>
        translator?.translate('business-partner-portal.legal-entity.BusinessPartners') ??
        'BusinessPartners',
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
