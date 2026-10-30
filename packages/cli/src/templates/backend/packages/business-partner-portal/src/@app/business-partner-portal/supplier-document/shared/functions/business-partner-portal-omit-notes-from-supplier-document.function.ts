/**
 * Returns a supplier document without its internal `notes`. The YAML declares `notes` as internal
 * ("Not visible to supplier unless explicitly shared") and tenant reads are exposed to supplier
 * accounts, so both tenant handlers drop it from what they return. The Query DSL has no projection,
 * so the omission happens on the output. The document is copied, never mutated.
 */
export function businessPartnerPortalOmitNotesFromSupplierDocument<Row extends object>(
  supplierDocument: Row,
): Row {
  if (!('notes' in supplierDocument)) return supplierDocument;

  const { notes: _notes, ...rest } = supplierDocument as Row & { notes?: unknown };

  return rest as Row;
}
