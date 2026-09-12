/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalPartnerContact } from '@src/src/app/aurora.types';
import { flexRenderComponent, type CellContext } from '@tanstack/angular-table';

/**
 * Renders '—' only when the relation object itself is missing; a resolved relation with a
 * legitimately empty field still renders empty. Module-local: `@aurora/components/data-table/cells/`
 * hosts Angular flexRender components with stories (BooleanCell, DateCell, EnumCell), not plain cell
 * functions, so a shared extraction does not fit that directory's established shape (T-4.3).
 */
const relationCell =
  <K extends keyof BusinessPartnerPortalPartnerContact>(relation: K) =>
  (info: CellContext<BusinessPartnerPortalPartnerContact, unknown>) =>
    info.row.original[relation] == null ? '—' : (info.getValue<string>() ?? '');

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
      exportable: true,
      cell: relationCell('tenant'),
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
      exportable: true,
      cell: relationCell('account'),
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
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getPartnerContactEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalPartnerContact>[] =>
  getPartnerContactStandaloneColumns(properties).filter((c) => c.id !== 'tenant.name');
