import '@angular/compiler';
import { isElasticColumn, type DataTableColumnDef } from '@aurora';
import { type BusinessPartnerPortalSupplierDocument } from '@src/src/app/aurora.types';
import { getSupplierDocumentStandaloneColumns } from '../supplier-document.columns';
import {
  getSupplierDocumentListColumns,
  SUPPLIER_DOCUMENT_LIST_COLUMN_IDS,
} from './supplier-document-list.columns';
import { SupplierDocumentStatusBadge } from './supplier-document-status-badge.component';

type Column = DataTableColumnDef<BusinessPartnerPortalSupplierDocument>;

const renderCell = (column: Column) =>
  (column.cell as (info: unknown) => { component?: unknown })({
    getValue: () => 'ERROR',
  });

describe('getSupplierDocumentListColumns', () => {
  const columns = getSupplierDocumentListColumns(getSupplierDocumentStandaloneColumns());

  it('keeps only the five columns of the inbox, in the declared order', () => {
    expect(columns.map((column) => column.id)).toEqual([
      'rowId',
      'status',
      'receptionChannel',
      'legalEntity.name',
      'documentType',
    ]);
    expect(SUPPLIER_DOCUMENT_LIST_COLUMN_IDS).toEqual(columns.map((column) => column.id));
  });

  it('keeps the legal entity relation so the list still requests it', () => {
    const legalEntity = columns.find((column) => column.id === 'legalEntity.name') as Column;

    expect(legalEntity.relation).toEqual({ association: 'legalEntity' });
  });

  it('replaces the generated status cell with the status badge', () => {
    const generated = getSupplierDocumentStandaloneColumns().find(
      (column) => column.id === 'status',
    ) as Column;
    const status = columns.find((column) => column.id === 'status') as Column;

    expect(renderCell(status).component).toBe(SupplierDocumentStatusBadge);
    expect(renderCell(generated).component).not.toBe(SupplierDocumentStatusBadge);
  });

  it('makes the legal entity the only elastic column, so it absorbs the spare table width', () => {
    for (const column of columns) {
      expect(isElasticColumn(column), column.id).toBe(column.id === 'legalEntity.name');
    }
  });
});
