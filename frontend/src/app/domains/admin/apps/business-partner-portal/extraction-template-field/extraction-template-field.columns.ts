/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalExtractionTemplateField } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getExtractionTemplateFieldStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<BusinessPartnerPortalExtractionTemplateField>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('business-partner-portal.extraction-template-field.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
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
          'business-partner-portal.extraction-template-field.ExtractionField',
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
        translator?.translate('business-partner-portal.extraction-template-field.IsRequired') ??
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
        translator?.translate('business-partner-portal.extraction-template-field.Context') ??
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
        translator?.translate('business-partner-portal.extraction-template-field.AdmittedValues') ??
        'AdmittedValues',
      sortable: true,
      filterable: true,
      filter: { type: 'textArray' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
