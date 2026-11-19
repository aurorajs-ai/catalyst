import { type DataTableColumnDef } from '@aurora';
import { type BusinessPartnerPortalSupplierDocument } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { SupplierDocumentStatusBadge } from './supplier-document-status-badge.component';

type SupplierDocumentColumn = DataTableColumnDef<BusinessPartnerPortalSupplierDocument>;

/**
 * The only columns the inbox shows, in display order. The generated columns file stays intact
 * (it defines ~30); the list picks from it so a regeneration does not undo this.
 */
export const SUPPLIER_DOCUMENT_LIST_COLUMN_IDS = [
  'rowId',
  'status',
  'receptionChannel',
  'legalEntity.name',
  'documentType',
] as const;

/**
 * Per-column adjustments over the generated definitions. The legal entity is the only elastic
 * column (`minSize` below its `size`): it absorbs the spare width so the five columns fill the
 * table, while the other four keep their generated, rigid width.
 */
const SUPPLIER_DOCUMENT_LIST_COLUMN_OVERRIDES: Partial<
  Record<(typeof SUPPLIER_DOCUMENT_LIST_COLUMN_IDS)[number], Partial<SupplierDocumentColumn>>
> = {
  status: {
    cell: (info) =>
      flexRenderComponent(SupplierDocumentStatusBadge, {
        inputs: { status: info.getValue<string>() },
      }),
  },
  'legalEntity.name': { minSize: 200 },
};

/** Picks the inbox columns from the generated ones and applies the per-column adjustments. */
export function getSupplierDocumentListColumns(
  baseColumns: SupplierDocumentColumn[],
): SupplierDocumentColumn[] {
  return SUPPLIER_DOCUMENT_LIST_COLUMN_IDS.map((id) => {
    const column = baseColumns.find((candidate) => candidate.id === id);
    if (!column) {
      throw new Error(`Supplier document column "${id}" is missing from the generated columns`);
    }

    return { ...column, ...SUPPLIER_DOCUMENT_LIST_COLUMN_OVERRIDES[id] } as SupplierDocumentColumn;
  });
}
