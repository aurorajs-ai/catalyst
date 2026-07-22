// Task 5.3 (design.md D2, spec `custom-field-value-generation`, scenario "Activar el flag genera
// la relación customFieldValues" / "No activar el flag no cambia nada"). Non-TDD, generated-output
// verify-only per Group 5's preamble (5.1-5.3 touch only generated/reconciled output).
//
// This codebase has no live-Postgres test infra (see the identical note in
// `iam-drizzle-tag-custom-field-value.schema.spec.ts`), so "queryable with where: {
// customFieldValues: {...} }" is verified structurally: `iamRelations` (`@app/iam/iam.relations`)
// is the exact typed `defineRelations` config object Drizzle's RQB v2 engine (`DrizzleCriteria`,
// core-back) walks to decide whether a relation name in a DSL `where`/`relations` block is known
// or must be rejected. Asserting the relation node's shape here is asserting the DSL will accept
// it — a missing/misnamed entry would surface at query time as "Unknown relation", never here.
import { iamRelations } from '@app/iam/iam.relations';

describe('iamRelations — customFieldValues whitelist (task 5.3 smoke)', () => {
  it('declares iamTag.customFieldValues as a to-many relation into iamTagCustomFieldValue', () => {
    const relation = (iamRelations as { iamTag: { relations: Record<string, unknown> } }).iamTag
      .relations.customFieldValues as {
      fieldName: string;
      relationType: string;
      targetTableName: string;
      sourceColumnTableNames: string[];
      targetColumnTableNames: string[];
    };

    expect(relation).toBeDefined();
    expect(relation.fieldName).toBe('customFieldValues');
    // "many" cardinality is what makes `where: { customFieldValues: { ... } }` compile as an
    // EXISTS-style predicate and `relations: { customFieldValues: true }` load an array.
    expect(relation.relationType).toBe('many');
    expect(relation.targetTableName).toBe('iamTagCustomFieldValue');
    expect(relation.sourceColumnTableNames).toEqual(['iamTag']);
    expect(relation.targetColumnTableNames).toEqual(['iamTagCustomFieldValue']);
  });

  it('declares the inverse iamTagCustomFieldValue.tag relation back to iamTag', () => {
    const inverse = (
      iamRelations as { iamTagCustomFieldValue: { relations: Record<string, unknown> } }
    ).iamTagCustomFieldValue.relations.tag as { relationType: string; targetTableName: string };

    expect(inverse).toBeDefined();
    expect(inverse.relationType).toBe('one');
    expect(inverse.targetTableName).toBe('iamTag');
  });

  // ─── "No activar el flag no cambia nada" — a sibling aggregate that did NOT opt into
  // hasCustomFields shows zero diff: no customFieldValues relation is added to it. ─────────────
  it.each(['iamUser', 'iamAccount', 'iamRole', 'iamTenant'] as const)(
    'does NOT add customFieldValues to %s (did not opt in to hasCustomFields)',
    (aggregate) => {
      const relations = (iamRelations as Record<string, { relations: Record<string, unknown> }>)[
        aggregate
      ].relations;

      expect(relations.customFieldValues).toBeUndefined();
    },
  );
});
