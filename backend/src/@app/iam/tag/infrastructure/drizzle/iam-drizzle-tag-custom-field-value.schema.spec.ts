// Task 5.8/5.9 (design.md D1/D2, spec "La tabla de valores tiene una FK real al agregado padre").
//
// Structural, DB-free verification (this codebase has no live-Postgres test infra — see
// `catalyst-backend-testing`'s Step 0 gate): asserts the ACTUAL constraints Postgres will enforce
// by inspecting the Drizzle table config directly, rather than exercising a real INSERT/DELETE.
//
//  - `tagId` carries a REAL foreign key to `iamTagTable.id` (intra-BC hard FK) — a value row
//    referencing a non-existent tag fails at the DB level (23503), never silently orphans.
//  - `definitionId` carries NO foreign key (design.md D1 — cross-BC soft reference, resolved only
//    through the `ICustomFieldDefinitionReader` port, never a physical FK into `tools`).
//  - No `onDelete: 'cascade'` is configured on the tag FK: Postgres defaults to `NO ACTION`, so a
//    hard-delete of a tag that still has custom-field values is REJECTED by the FK itself — the
//    "no orphaned values reachable" outcome the spec calls for, enforced by referential integrity
//    rather than a soft-delete flag (this aggregate's generated `deleteById` performs a real
//    Postgres DELETE, not a soft-delete — see task report for the caveat).
import { iamTagCustomFieldValueTable, iamTagTable } from '@app/iam/tag';
import { getTableConfig } from 'drizzle-orm/pg-core';

describe('iamTagCustomFieldValueTable — FK integrity (task 5.8/5.9)', () => {
  const config = getTableConfig(iamTagCustomFieldValueTable);

  it('declares a real foreign key from tagId to iamTagTable.id', () => {
    const tagForeignKey = config.foreignKeys.find(
      (fk) => fk.reference().columns[0]?.name === 'tag_id',
    );

    expect(tagForeignKey).toBeDefined();
    expect(tagForeignKey?.reference().foreignColumns[0]).toBe(iamTagTable.id);
  });

  it('does NOT configure onDelete: cascade on the tag foreign key (NO ACTION blocks orphaning a value row)', () => {
    const tagForeignKey = config.foreignKeys.find(
      (fk) => fk.reference().columns[0]?.name === 'tag_id',
    );

    expect(tagForeignKey?.onDelete).not.toBe('cascade');
  });

  it('declares NO foreign key on definitionId — cross-BC soft reference (design.md D1)', () => {
    const definitionForeignKey = config.foreignKeys.find(
      (fk) => fk.reference().columns[0]?.name === 'definition_id',
    );

    expect(definitionForeignKey).toBeUndefined();
  });

  it('declares the UNIQUE(tagId, definitionId) constraint (design.md D2 point 1)', () => {
    const uniqueIndexNames = config.indexes
      .filter((index) => index.config.unique)
      .map((index) => index.config.name);

    expect(uniqueIndexNames).toContain('tag_id_definition_id_key');
  });
});
