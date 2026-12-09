/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalExtractionField } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getExtractionFieldStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalExtractionField>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.extraction-field.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'scope',
      id: 'scope',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.extraction-field.Scope') ?? 'Scope',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['HEADER', 'LINE'],
        i18nPrefix: 'business-partner-portal.extraction-field.Scope',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.extraction-field.Scope' },
        }),
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('business-partner-portal.extraction-field.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'origin',
      id: 'origin',
      size: 120,
      label: () =>
        translator?.translate('business-partner-portal.extraction-field.Origin') ?? 'Origin',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['FIXED', 'CUSTOM'],
        i18nPrefix: 'business-partner-portal.extraction-field.Origin',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'business-partner-portal.extraction-field.Origin' },
        }),
    },
    {
      accessorKey: 'context',
      id: 'context',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.extraction-field.Context') ?? 'Context',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
