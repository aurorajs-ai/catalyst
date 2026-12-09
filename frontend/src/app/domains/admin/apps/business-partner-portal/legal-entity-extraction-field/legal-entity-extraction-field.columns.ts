/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalLegalEntityExtractionField } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getLegalEntityExtractionFieldStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalLegalEntityExtractionField>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity-extraction-field.RowId') ??
        'RowId',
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
        translator?.translate(
          'business-partner-portal.legal-entity-extraction-field.LegalEntity',
        ) ?? 'LegalEntity',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'legalEntityId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.extractionField?.code ?? '',
      id: 'extractionField.code',
      size: 220,
      minSize: 140,
      relation: { association: 'extractionField' },
      label: () =>
        translator?.translate(
          'business-partner-portal.legal-entity-extraction-field.ExtractionField',
        ) ?? 'ExtractionField',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'extractionFieldId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isRequired',
      id: 'isRequired',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity-extraction-field.IsRequired') ??
        'IsRequired',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'context',
      id: 'context',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('business-partner-portal.legal-entity-extraction-field.Context') ??
        'Context',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'admittedValues',
      id: 'admittedValues',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate(
          'business-partner-portal.legal-entity-extraction-field.AdmittedValues',
        ) ?? 'AdmittedValues',
      sortable: true,
      filterable: true,
      filter: { type: 'textArray' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getLegalEntityExtractionFieldEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalLegalEntityExtractionField>[] =>
  getLegalEntityExtractionFieldStandaloneColumns(properties).filter(
    (c) => c.id !== 'legalEntity.name',
  );
