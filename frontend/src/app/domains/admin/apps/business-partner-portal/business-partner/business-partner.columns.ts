/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalBusinessPartner } from '@src/src/app/aurora.types';
import { type CellContext } from '@tanstack/angular-table';

/**
 * Renders '—' only when the relation object itself is missing; a resolved relation with a
 * legitimately empty field still renders empty. Module-local: `@aurora/components/data-table/cells/`
 * hosts Angular flexRender components with stories (BooleanCell, DateCell, EnumCell), not plain cell
 * functions, so a shared extraction does not fit that directory's established shape (T-4.3).
 */
const relationCell =
  <K extends keyof BusinessPartnerPortalBusinessPartner>(relation: K) =>
  (info: CellContext<BusinessPartnerPortalBusinessPartner, unknown>) =>
    info.row.original[relation] == null ? '—' : (info.getValue<string>() ?? '');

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
      cell: relationCell('tenant'),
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
  ];
};
