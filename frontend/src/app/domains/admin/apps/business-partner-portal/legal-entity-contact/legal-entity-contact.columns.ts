/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalLegalEntityContact } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getLegalEntityContactStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalLegalEntityContact>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity-contact.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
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
        translator?.translate('business-partner-portal.legal-entity-contact.LegalEntity') ??
        'LegalEntity',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'legalEntityId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity-contact.Name') ?? 'Name',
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
        translator?.translate('business-partner-portal.legal-entity-contact.Email') ?? 'Email',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.lang?.name ?? '',
      id: 'lang.name',
      size: 220,
      minSize: 140,
      relation: { association: 'lang' },
      label: () =>
        translator?.translate('business-partner-portal.legal-entity-contact.Lang') ?? 'Lang',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'langId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'notificationTypes',
      id: 'notificationTypes',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity-contact.NotificationTypes') ??
        'NotificationTypes',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enumArray',
        options: [
          'DUPLICATE_INVOICE',
          'BLOCKED_WITHOUT_SUPPLIER',
          'INVOICE_IN_REVIEW',
          'SAP_SEND_ERROR',
          'HOLD_RELEASED',
          'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
          'SUPPLIER_TIN_MISMATCH',
        ],
        i18nPrefix: 'business-partner-portal.legal-entity-contact.NotificationTypes',
      },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity-contact.IsActive') ??
        'IsActive',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};

export const getLegalEntityContactEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalLegalEntityContact>[] =>
  getLegalEntityContactStandaloneColumns(properties).filter((c) => c.id !== 'legalEntity.name');
