/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { BooleanCell, relationCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalPartnerContact } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getPartnerContactStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalPartnerContact>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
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
        translator?.translate('business-partner-portal.partner-contact.Tenant') ?? 'Tenant',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'tenantId' },
      exportable: true,
      cell: relationCell<BusinessPartnerPortalPartnerContact, 'tenant'>('tenant'),
    },
    {
      accessorFn: (row) => row.businessPartner?.tin ?? '',
      id: 'businessPartner.tin',
      size: 220,
      minSize: 140,
      relation: { association: 'businessPartner' },
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.BusinessPartner') ??
        'BusinessPartner',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'businessPartnerId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'firstName',
      id: 'firstName',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.FirstName') ?? 'FirstName',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'lastName',
      id: 'lastName',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.LastName') ?? 'LastName',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'position',
      id: 'position',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.Position') ?? 'Position',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'department',
      id: 'department',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.Department') ?? 'Department',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'email',
      id: 'email',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.Email') ?? 'Email',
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
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.Phone') ?? 'Phone',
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
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.PhoneCountryPrefix') ??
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
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.PhoneSanitized') ??
        'PhoneSanitized',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'mobile',
      id: 'mobile',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.Mobile') ?? 'Mobile',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'mobileCountryPrefix',
      id: 'mobileCountryPrefix',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.MobileCountryPrefix') ??
        'MobileCountryPrefix',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'mobileSanitized',
      id: 'mobileSanitized',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.MobileSanitized') ??
        'MobileSanitized',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isPrincipal',
      id: 'isPrincipal',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.IsPrincipal') ??
        'IsPrincipal',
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
        translator?.translate('business-partner-portal.partner-contact.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'isUser',
      id: 'isUser',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.IsUser') ?? 'IsUser',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorFn: (row) => row.account?.email ?? '',
      id: 'account.email',
      size: 220,
      minSize: 140,
      relation: { association: 'account' },
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.Account') ?? 'Account',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'accountId' },
      exportable: true,
      cell: relationCell<BusinessPartnerPortalPartnerContact, 'account'>('account'),
    },
    {
      accessorKey: 'notes',
      id: 'notes',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.partner-contact.Notes') ?? 'Notes',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getPartnerContactEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalPartnerContact>[] =>
  getPartnerContactStandaloneColumns(properties).filter((c) => c.id !== 'tenant.name');
