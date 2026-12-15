import { expect } from 'chai';
import * as jsYaml from 'js-yaml';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { ExcludedOperationEntry } from '../../../src/generator/domain/excluded-operations.js';
import type { AuroraProperty } from '../../../src/sheets/domain/types.js';

import { validatePropertyFlags } from '../../../src/generator/domain/schema-loader.js';
import {
  CHECKMARK,
  sheetControlledHeaders,
} from '../../../src/sheets/domain/types.js';
import {
  mergeProperties,
  normalizeYamlForComparison,
  pullBoundedContext,
  readModuleSheet,
  splitSheetRows,
} from '../../../src/sheets/sync/sheet-to-yaml.js';
import { createPivotSeparator } from '../../../src/sheets/transformers/pivot-transformer.js';
import {
  normalizeDeprecatedReadonlyKey,
  sheetRowToProperty,
} from '../../../src/sheets/transformers/property-transformer.js';

function fromSheet(cells: Record<string, string>): AuroraProperty {
  return sheetRowToProperty(
    Object.fromEntries(Object.entries(cells)) as unknown as Parameters<typeof sheetRowToProperty>[0],
  );
}

// Minimal fake of the `sheets_v4.Sheets` surface `readModuleSheet` calls: just
// `spreadsheets.values.get`, returning the header row + property rows a real
// sync would read back from the spreadsheet.
function fakeApi(rows: string[][]) {
  return {
    spreadsheets: {
      values: {
        get: async () => ({ data: { values: rows } }),
      },
    },
  } as unknown as Parameters<typeof readModuleSheet>[0];
}

describe('sheet-to-yaml', () => {
  describe('mergeProperties', () => {
    const existing: AuroraProperty = {
      indexName: 'production_order_code_uq',
      name: 'code',
      readOnly: true,
      type: 'varchar',
      unsigned: true,
    };

    it('keeps a flag the sheet still ticks', () => {
      const merged = mergeProperties(
        existing,
        fromSheet({ name: 'code', readonly: CHECKMARK, type: 'varchar' }),
        ['name', 'type', 'readonly'],
      );
      expect(merged.readOnly).to.equal(true);
    });

    // Un-ticking a checkbox is an edit, not silence: if the column exists and the
    // cell is empty, the user removed the flag and the YAML must follow. Without
    // this the sheet can only ever ADD these keys, never remove them.
    it('drops a flag the sheet cleared', () => {
      const merged = mergeProperties(
        existing,
        fromSheet({ name: 'code', type: 'varchar' }),
        ['name', 'type', 'readonly', 'unsigned'],
      );
      expect(merged.readOnly).to.equal(undefined);
      expect(merged.unsigned).to.equal(undefined);
    });

    // PULL direction (add-create-only-property-semantics): `readModuleSheet`
    // loads the existing YAML with `jsYaml.load` and never calls `loadSchema`
    // — the one place that normalizes the deprecated `readonly` spelling.
    // Without normalizing `existing` FIRST, a property that still carries the
    // legacy key survives the `{ ...existing }` spread inside `mergeProperties`
    // alongside a freshly written `readOnly`, so the merged property (and the
    // YAML written from it) declares BOTH spellings — which the next
    // `catalyst generate` rejects at load time.
    it('pull composition: normalizing a legacy-spelled existing property before merge yields ONLY the canonical key, never both', () => {
      const legacyExisting = {
        name: 'code',
        readonly: true,
        type: 'varchar',
      } as unknown as AuroraProperty;

      normalizeDeprecatedReadonlyKey([legacyExisting]);

      const merged = mergeProperties(
        legacyExisting,
        fromSheet({ name: 'code', readonly: CHECKMARK, type: 'varchar' }),
        ['name', 'type', 'readonly'],
      );

      expect(merged.readOnly).to.equal(true);
      expect((merged as unknown as Record<string, unknown>).readonly).to.equal(undefined);
    });

    // PULL direction, DISAGREEING spellings: a hand-authored
    // property declaring BOTH `readOnly: false` and the deprecated
    // `readonly: true` must not silently lose its write guard. Before this
    // fix the canonical (here, more permissive) key won unconditionally —
    // and on the PULL path the deprecated key is then written OUT of the
    // YAML entirely (`sheet-to-yaml.ts` persists the normalized schema), so
    // the load-time "both spellings" rejection has nothing left on disk to
    // catch on the next `catalyst generate`. The stricter value must win
    // instead, same as the runtime's own `sanitizeRecord`.
    //
    // The sheet deliberately has NO "readonly" column here ("the sheet
    // cannot speak about a column it does not have" — see "preserves keys
    // whose column the sheet lacks" below): that isolates the assertion to
    // `normalizeDeprecatedReadonlyKey`'s own resolution of `existing`, not
    // to `mergeProperties` overwriting it from a sheet-controlled column.
    it('pull composition: a disagreeing legacy-spelled existing property fails CLOSED (stricter value wins) before the deprecated key is dropped from disk', () => {
      const legacyExisting = {
        name: 'code',
        readOnly: false,
        readonly: true,
        type: 'varchar',
      } as unknown as AuroraProperty;

      normalizeDeprecatedReadonlyKey([legacyExisting]);

      const merged = mergeProperties(
        legacyExisting,
        fromSheet({ name: 'code', type: 'varchar' }),
        ['name', 'type'],
      );

      expect(merged.readOnly).to.equal(true);
      expect((merged as unknown as Record<string, unknown>).readonly).to.equal(undefined);
    });

    // PULL direction, PIVOT property: `normalizeDeprecatedReadonlyKey` runs
    // on `existingSchema.aggregateProperties` BEFORE `mergePivotsIntoProperties`
    // ever runs (`sheet-to-yaml.ts` ~line 114) — and `mergePivotsIntoProperties`
    // itself only ASSIGNS `relationship.pivot` when the property does not
    // already carry one (it never replaces an existing pivot; see the
    // `mergeProperties` pivot-preservation tests above). So this recursion
    // into `relationship.pivot.aggregateProperties` is the ONLY place an
    // existing pivot's own properties get normalized before the pull writes
    // them back out. Without it, an existing pivot property still carrying
    // the legacy `readonly` key would survive untouched, ending up with BOTH
    // spellings in the pulled YAML once `mergeProperties`'s spread carries it
    // forward.
    it('pull composition: normalizing recurses into an existing many-to-many pivot property', () => {
      const legacyExisting = {
        name: 'tags',
        relationship: {
          aggregateName: 'Tag',
          modulePath: 'common/tag',
          pivot: {
            aggregateName: 'IamUserTag',
            aggregateProperties: [
              {
                name: 'assignedBy',
                readonly: true,
                type: 'varchar',
              } as unknown as AuroraProperty,
            ],
            boundedContextName: 'iam',
            moduleName: 'userTag',
            moduleNames: 'usersTag',
          },
          type: 'many-to-many',
        },
        type: 'relationship',
      } as unknown as AuroraProperty;

      normalizeDeprecatedReadonlyKey([legacyExisting]);

      const pivotProperty = legacyExisting.relationship!.pivot!.aggregateProperties[0];
      expect(pivotProperty.readOnly).to.equal(true);
      expect((pivotProperty as unknown as Record<string, unknown>).readonly).to.equal(
        undefined,
      );
    });

    it('drops an indexName the sheet cleared', () => {
      const merged = mergeProperties(
        existing,
        fromSheet({ name: 'code', type: 'varchar' }),
        ['name', 'type', 'indexName'],
      );
      expect(merged.indexName).to.equal(undefined);
    });

    // The sheet cannot speak about a column it does not have: silence there means
    // "not my business", so the YAML value survives untouched.
    it('preserves keys whose column the sheet lacks', () => {
      const merged = mergeProperties(
        existing,
        fromSheet({ name: 'code', type: 'varchar' }),
        ['name', 'type'],
      );
      expect(merged.readOnly).to.equal(true);
      expect(merged.unsigned).to.equal(true);
      expect(merged.indexName).to.equal('production_order_code_uq');
    });


    // A column controls EVERY field it can carry, or the edit is silently lost.
    // `values` carries enum options AND a decimal's precision/scale; the length
    // column carries a varchar's maxLength, a char's length, and an array
    // element's maxLength. The map used to name one field per header, and the
    // header key for the length column ('maxLength') did not even match the
    // column name ('maxLength/length'), so no length edit ever reached the YAML.
    it('applies an edited precision and scale from the values column', () => {
      const merged = mergeProperties(
        { decimals: [10, 2], name: 'price', type: 'decimal' },
        fromSheet({ name: 'price', type: 'decimal', values: '12, 4' }),
        ['name', 'type', 'values'],
      );
      expect(merged.decimals).to.deep.equal([12, 4]);
    });

    it('applies an edited maxLength from the length column', () => {
      const merged = mergeProperties(
        { maxLength: 128, name: 'email', type: 'varchar' },
        fromSheet({ 'maxLength/length': '255', name: 'email', type: 'varchar' }),
        ['name', 'type', 'maxLength/length'],
      );
      expect(merged.maxLength).to.equal(255);
    });

    it('applies an edited length from the length column for a char', () => {
      const merged = mergeProperties(
        { length: 2, name: 'iso', type: 'char' },
        fromSheet({ 'maxLength/length': '3', name: 'iso', type: 'char' }),
        ['name', 'type', 'maxLength/length'],
      );
      expect(merged.length).to.equal(3);
    });

    it('applies an edited element length for an array', () => {
      const merged = mergeProperties(
        {
          arrayOptions: { maxLength: 64, type: 'varchar' },
          name: 'tags',
          type: 'array',
        },
        fromSheet({
          'maxLength/length': '128',
          name: 'tags',
          subtype: 'varchar',
          type: 'array',
        }),
        ['name', 'type', 'subtype', 'maxLength/length'],
      );
      expect(merged.arrayOptions).to.deep.equal({ maxLength: 128, type: 'varchar' });
    });

    // 31 properties carry a widget with NO type — only `span`, a layout hint the
    // sheet has no column for. Replacing the whole object would delete it.
    it('sets the widget type without touching the rest of the widget', () => {
      const merged = mergeProperties(
        { name: 'status', type: 'enum', widget: { span: 4 } },
        fromSheet({ name: 'status', type: 'enum', 'widget.type': 'select' }),
        ['name', 'type', 'widget.type'],
      );
      expect(merged.widget).to.deep.equal({ span: 4, type: 'select' });
    });

    it('drops only the type when the cell is cleared', () => {
      const merged = mergeProperties(
        { name: 'status', type: 'enum', widget: { span: 4, type: 'select' } },
        fromSheet({ name: 'status', type: 'enum' }),
        ['name', 'type', 'widget.type'],
      );
      expect(merged.widget).to.deep.equal({ span: 4 });
    });

    it('removes the widget when clearing the type empties it', () => {
      const merged = mergeProperties(
        { name: 'status', type: 'enum', widget: { type: 'select' } },
        fromSheet({ name: 'status', type: 'enum' }),
        ['name', 'type', 'widget.type'],
      );
      expect(merged.widget).to.equal(undefined);
    });

    it('leaves the widget alone when the sheet has no column for it', () => {
      const merged = mergeProperties(
        { name: 'status', type: 'enum', widget: { span: 4, type: 'select' } },
        fromSheet({ name: 'status', type: 'enum' }),
        ['name', 'type'],
      );
      expect(merged.widget).to.deep.equal({ span: 4, type: 'select' });
    });

    it('takes a new indexFields list from the sheet', () => {
      const merged = mergeProperties(
        existing,
        fromSheet({ indexFields: 'tenantId,code', name: 'code', type: 'varchar' }),
        ['name', 'type', 'indexFields'],
      );
      expect(merged.indexFields).to.deep.equal(['tenantId', 'code']);
    });
  });

  describe('readModuleSheet — createOnly single-row combination gate', () => {
    it('rejects a pull where one row ticks BOTH "readonly" and "createOnly"', async () => {
      const rows = [
        ['name', 'type', 'readonly', 'createOnly'],
        ['code', 'varchar', CHECKMARK, CHECKMARK],
      ];

      try {
        await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget');
        expect.fail('expected readModuleSheet to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('widget');
        expect(message).to.include('createOnly');
        expect(message).to.include('readOnly');
      }
    });

    it('rejects a pull where the "createOnly" row is the primary key', async () => {
      const rows = [
        ['name', 'type', 'primaryKey', 'createOnly'],
        ['id', 'id', CHECKMARK, CHECKMARK],
      ];

      try {
        await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget');
        expect.fail('expected readModuleSheet to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('primary key');
      }
    });

    it('rejects a pull where the "createOnly" row is a relationship type', async () => {
      const rows = [
        ['name', 'type', 'createOnly'],
        ['tags', 'relationship', CHECKMARK],
      ];

      try {
        await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget');
        expect.fail('expected readModuleSheet to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('relationship');
      }
    });

    // A row-only gate cannot check this rule (it needs the MODULE-level
    // `excludedOperations`, not available from one property row) — this is
    // the exact gap that let a pull write a YAML `catalyst generate` refuses
    // forever. The pull reuses the loader's own `validatePropertyFlags`
    // (single source of truth for all seven rules), so this rule runs on
    // every pull too. `existingSchema` is REQUIRED for this rejection to
    // fire: it is what makes `excludedOperations` a real, checkable value
    // (`[]` here, deliberately missing `'upsert'`) instead of an
    // indeterminate one — see the very next test for the brand-new-module
    // case, where no such value exists yet and the pull defers instead of
    // rejecting.
    it('rejects a pull that declares createOnly without excluding "upsert", for a module that already exists on disk', async () => {
      const rows = [
        ['name', 'type', 'createOnly'],
        ['code', 'varchar', CHECKMARK],
      ];

      const existingSchema = {
        aggregateName: 'Widget',
        aggregateProperties: [{ createOnly: false, name: 'code', type: 'varchar' }],
        boundedContextName: 'shop',
        excludedOperations: [],
        moduleName: 'widget',
        moduleNames: 'widgets',
        version: '0.0.1',
      };

      try {
        await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget', existingSchema);
        expect.fail('expected readModuleSheet to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('widget');
        expect(message).to.include('upsert');
      }
    });

    // The bug this task fixes (add-create-only-property-semantics-follow-up):
    // for a BRAND-NEW module (no `existingSchema`) there is no YAML on disk
    // yet where the author could have declared `excludedOperations`, and no
    // sheet column carries it either — so treating the absence as "the
    // author didn't exclude upsert on purpose" (and rejecting forever, with
    // a remedy that cannot be applied from the Sheet) is wrong. The pull now
    // writes the YAML exactly as declared and defers this ONE rule to the
    // next `catalyst generate`, which runs against a real, editable file.
    it('accepts a pull for a brand-new module where createOnly has no excludedOperations to check yet (deferred to the next catalyst generate)', async () => {
      const rows = [
        ['name', 'type', 'createOnly'],
        ['code', 'varchar', CHECKMARK],
      ];

      const schema = await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget');

      expect(schema?.aggregateProperties?.[0].createOnly).to.equal(true);
      // The pull never fabricates `excludedOperations` — only the next
      // `catalyst generate` decides whether this is acceptable.
      expect(schema?.excludedOperations).to.equal(undefined);
    });

    // The other six rules `validatePropertyFlags` enforces do NOT depend on
    // `excludedOperations`, so a brand-new module gets no free pass on them —
    // only the createOnly+upsert rule is ever deferred. Reuses the existing
    // "primary key" fixture above, without `existingSchema`, to prove this.
    it('still rejects createOnly on a primary key for a brand-new module (unrelated to the deferred rule)', async () => {
      const rows = [
        ['name', 'type', 'primaryKey', 'createOnly'],
        ['id', 'id', CHECKMARK, CHECKMARK],
      ];

      try {
        await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget');
        expect.fail('expected readModuleSheet to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('primary key');
      }
    });

    // `boundedContextName` threads through to a brand-new module's schema
    // (previously hardcoded to `''`), so a rejection message names the real
    // bounded context instead of an empty segment before the slash — and the
    // YAML is cited by its actual file name, not the bare Sheet tab name.
    it('threads boundedContextName into a new-module violation instead of an empty context segment', async () => {
      const rows = [
        ['name', 'type', 'primaryKey', 'createOnly'],
        ['id', 'id', CHECKMARK, CHECKMARK],
      ];

      try {
        await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget', undefined, 'shop');
        expect.fail('expected readModuleSheet to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('"shop/widget.id"');
        expect(message).to.include('widget.module.yaml');
      }
    });

    // add-excluded-operation-layers, design D6: the pull validates with the loader's own
    // rule, so a partial exclusion of upsert is refused and a full one accepted.
    it('rejects a pull when the existing YAML excludes "upsert" from the api layer only', async () => {
      const rows = [
        ['name', 'type', 'createOnly'],
        ['code', 'varchar', CHECKMARK],
      ];
      const partial: ExcludedOperationEntry = { layers: ['api'], operation: 'upsert' };

      const existingSchema = {
        aggregateName: 'Widget',
        aggregateProperties: [{ createOnly: true, name: 'code', type: 'varchar' }],
        boundedContextName: 'shop',
        excludedOperations: [partial],
        moduleName: 'widget',
        moduleNames: 'widgets',
        version: '0.0.1',
      };

      try {
        await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget', existingSchema);
        expect.fail('expected readModuleSheet to throw');
      } catch (error) {
        expect((error as Error).message).to.include('upsert');
      }
    });

    it('pulls fine when the existing YAML excludes "upsert" from every layer with a qualified entry', async () => {
      const rows = [
        ['name', 'type', 'createOnly'],
        ['code', 'varchar', CHECKMARK],
      ];
      const full: ExcludedOperationEntry = { layers: ['api', 'app'], operation: 'upsert' };

      const existingSchema = {
        aggregateName: 'Widget',
        aggregateProperties: [{ createOnly: true, name: 'code', type: 'varchar' }],
        boundedContextName: 'shop',
        excludedOperations: [full],
        moduleName: 'widget',
        moduleNames: 'widgets',
        version: '0.0.1',
      };

      const schema = await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget', existingSchema);

      expect(schema?.aggregateProperties?.[0].createOnly).to.equal(true);
    });

    it('pulls fine when createOnly is declared and the existing YAML already excludes "upsert"', async () => {
      const rows = [
        ['name', 'type', 'createOnly'],
        ['code', 'varchar', CHECKMARK],
      ];

      const existingSchema = {
        aggregateName: 'Widget',
        aggregateProperties: [{ createOnly: true, name: 'code', type: 'varchar' }],
        boundedContextName: 'shop',
        excludedOperations: ['upsert'],
        moduleName: 'widget',
        moduleNames: 'widgets',
        version: '0.0.1',
      };

      const schema = await readModuleSheet(
        fakeApi(rows),
        'sheet-id',
        'widget',
        existingSchema,
      );

      expect(schema?.aggregateProperties?.[0].createOnly).to.equal(true);
    });

    // Pivot case, using the separator name `mergePivotsIntoProperties` falls
    // back to guessing when there is NO `existingSchema` to read the pivot's
    // real `moduleName` from — a brand-new module, exactly like this test.
    // A real push (`pivot-transformer.ts`'s `pivotToSheetRows`, via
    // `createPivotSeparator(pivot.moduleName)`) writes the separator from
    // the pivot's OWN `moduleName` verbatim, NEVER `<property>-<aggregateName
    // .toLowerCase()>` — that shape is only one of the two guessing
    // heuristics `mergePivotsIntoProperties` tries (`sheet-to-yaml.ts`
    // ~line 907) for the new-module case, where no existing YAML pivot is
    // available to name it precisely. This test deliberately calls
    // `readModuleSheet` WITHOUT `existingSchema` to exercise that guess, not
    // to mirror what a real push produces. This is what
    // `mergePivotsIntoProperties` needs to actually attach the pivot to
    // `tags.relationship.pivot` before validation runs — an unattached pivot
    // is never written to the YAML (see "Explicitly NOT in scope" — pivot
    // rows are only validated once they are part of what gets written).
    // `autoIncrement` + `createOnly` is a rule only the loader enforces —
    // proving it fires through the pivot recursion proves the pull now runs
    // every rule, not a partial copy of them.
    it('rejects a pull where a PIVOT property violates the loader\'s createOnly+autoIncrement rule', async () => {
      const rows = [
        ['name', 'type', 'rel.type', 'rel.aggregateName', 'rel.modulePath'],
        ['tags', 'relationship', 'N:N', 'Tag', 'common/tag'],
        createPivotSeparator('tags-tag'),
        ['Bounded Context', 'iam'],
        ['Module Name', 'user-tag'],
        ['Aggregate Name', 'IamUserTag'],
        ['name', 'type', 'autoIncrement', 'createOnly'],
        ['sort', 'int', CHECKMARK, CHECKMARK],
      ];

      try {
        await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget');
        expect.fail('expected readModuleSheet to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('widget');
        expect(message).to.include('autoIncrement');
      }
    });

    // Same "no real excludedOperations to check yet" gap as the brand-new
    // MODULE case above, but at the PIVOT scope: `mergePivotsIntoProperties`
    // just attached this pivot from the sheet's own pivot block — it never
    // existed in `existingSchema`, so nothing on disk could have declared its
    // `excludedOperations` either. The pull accepts it (deferred to the next
    // `catalyst generate`) and writes back exactly what the sheet declared —
    // no fabricated `excludedOperations` on the pivot it writes to disk.
    it('accepts a pull for a many-to-many pivot newly attached from the Sheet, where a createOnly property has no excludedOperations to check yet', async () => {
      const rows = [
        ['name', 'type', 'rel.type', 'rel.aggregateName', 'rel.modulePath'],
        ['tags', 'relationship', 'N:N', 'Tag', 'common/tag'],
        createPivotSeparator('tags-tag'),
        ['Bounded Context', 'iam'],
        ['Module Name', 'user-tag'],
        ['Aggregate Name', 'IamUserTag'],
        ['name', 'type', 'createOnly'],
        ['assignedBy', 'varchar', CHECKMARK],
      ];

      const existingSchema = {
        aggregateName: 'Widget',
        aggregateProperties: [],
        boundedContextName: 'shop',
        moduleName: 'widget',
        moduleNames: 'widgets',
        version: '0.0.1',
      };

      const schema = await readModuleSheet(
        fakeApi(rows),
        'sheet-id',
        'widget',
        existingSchema,
      );

      const tagsProperty = schema?.aggregateProperties.find(
        (p) => p.name === 'tags',
      );
      const pivotProperty = tagsProperty?.relationship?.pivot?.aggregateProperties.find(
        (p) => p.name === 'assignedBy',
      );

      expect(pivotProperty?.createOnly).to.equal(true);
      // The pull never fabricates `excludedOperations` on the pivot it
      // writes to disk — only the next `catalyst generate` decides.
      expect(tagsProperty?.relationship?.pivot?.excludedOperations).to.equal(
        undefined,
      );
    });

    // A DISCARDED pivot block (one `mergePivotsIntoProperties` never attaches,
    // because the many-to-many already has a pivot from `existingSchema`)
    // must never block the pull, however badly it would violate the rules if
    // it WERE used — it never reaches `validatePropertyFlags` at all. The
    // sheet's pivot block here (`sort` with BOTH `autoIncrement` and
    // `createOnly`) would fail the loader's own rule if attached; proving the
    // pull still succeeds proves it was genuinely discarded, not silently
    // tolerated.
    it('does not block a pull when a Sheet pivot block is discarded because the many-to-many already has an existing pivot', async () => {
      const rows = [
        ['name', 'type', 'rel.type', 'rel.aggregateName', 'rel.modulePath'],
        ['tags', 'relationship', 'N:N', 'Tag', 'common/tag'],
        createPivotSeparator('tags-tag'),
        ['Bounded Context', 'iam'],
        ['Module Name', 'user-tag'],
        ['Aggregate Name', 'IamUserTag'],
        ['name', 'type', 'autoIncrement', 'createOnly'],
        ['sort', 'int', CHECKMARK, CHECKMARK],
      ];

      const existingSchema = {
        aggregateName: 'Widget',
        aggregateProperties: [
          {
            name: 'tags',
            relationship: {
              aggregateName: 'Tag',
              modulePath: 'common/tag',
              pivot: {
                aggregateName: 'IamUserTag',
                aggregateProperties: [],
                boundedContextName: 'iam',
                excludedOperations: ['upsert'],
                moduleName: 'userTag',
                moduleNames: 'usersTag',
              },
              type: 'many-to-many' as const,
            },
            type: 'relationship',
          },
        ],
        boundedContextName: 'shop',
        moduleName: 'widget',
        moduleNames: 'widgets',
        version: '0.0.1',
      };

      const schema = await readModuleSheet(
        fakeApi(rows),
        'sheet-id',
        'widget',
        existingSchema,
      );

      const tagsProperty = schema?.aggregateProperties.find(
        (p) => p.name === 'tags',
      );
      // The existing (empty) pivot survives untouched — the Sheet's
      // violating `sort` pivot property never merged in.
      expect(tagsProperty?.relationship?.pivot?.aggregateProperties).to.deep.equal(
        [],
      );
    });

    // Positive counterpart of the negative test below: an EXISTING pivot
    // (one already in `existingSchema`, never touched by
    // `mergePivotsIntoProperties`) that already declares `excludedOperations:
    // ['upsert']` satisfies the rule as-is — proving the deferral above
    // applies ONLY to a pivot newly attached from the Sheet, not to every
    // pivot indiscriminately.
    it('accepts a pull for an EXISTING pivot whose excludedOperations already excludes "upsert"', async () => {
      const rows = [
        ['name', 'type', 'rel.type', 'rel.aggregateName', 'rel.modulePath'],
        ['tags', 'relationship', 'N:N', 'Tag', 'common/tag'],
      ];

      const existingSchema = {
        aggregateName: 'Widget',
        aggregateProperties: [
          {
            name: 'tags',
            relationship: {
              aggregateName: 'Tag',
              modulePath: 'common/tag',
              pivot: {
                aggregateName: 'IamUserTag',
                aggregateProperties: [
                  { createOnly: true, name: 'assignedBy', type: 'varchar' },
                ],
                boundedContextName: 'iam',
                excludedOperations: ['upsert'],
                moduleName: 'userTag',
                moduleNames: 'usersTag',
              },
              type: 'many-to-many' as const,
            },
            type: 'relationship',
          },
        ],
        boundedContextName: 'shop',
        moduleName: 'widget',
        moduleNames: 'widgets',
        version: '0.0.1',
      };

      const schema = await readModuleSheet(
        fakeApi(rows),
        'sheet-id',
        'widget',
        existingSchema,
      );

      const tagsProperty = schema?.aggregateProperties.find(
        (p) => p.name === 'tags',
      );
      expect(
        tagsProperty?.relationship?.pivot?.aggregateProperties[0].createOnly,
      ).to.equal(true);
    });

    // Negative counterpart: an EXISTING pivot that does NOT exclude "upsert"
    // still rejects, same as before this fix — the deferral never applies to
    // a pivot the YAML already declares, only to one the Sheet just attached.
    it('rejects a pull for an EXISTING pivot whose excludedOperations does NOT exclude "upsert"', async () => {
      const rows = [
        ['name', 'type', 'rel.type', 'rel.aggregateName', 'rel.modulePath'],
        ['tags', 'relationship', 'N:N', 'Tag', 'common/tag'],
      ];

      const existingSchema = {
        aggregateName: 'Widget',
        aggregateProperties: [
          {
            name: 'tags',
            relationship: {
              aggregateName: 'Tag',
              modulePath: 'common/tag',
              pivot: {
                aggregateName: 'IamUserTag',
                aggregateProperties: [
                  { createOnly: true, name: 'assignedBy', type: 'varchar' },
                ],
                boundedContextName: 'iam',
                moduleName: 'userTag',
                moduleNames: 'usersTag',
              },
              type: 'many-to-many' as const,
            },
            type: 'relationship',
          },
        ],
        boundedContextName: 'shop',
        moduleName: 'widget',
        moduleNames: 'widgets',
        version: '0.0.1',
      };

      try {
        await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget', existingSchema);
        expect.fail('expected readModuleSheet to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('upsert');
      }
    });

    // `validatePropertyFlags` IS `validateAndNormalizePropertyFlags` run
    // against a `structuredClone` of its input (schema-loader.ts ~line 456),
    // specifically so a consumer like this pull can check a schema without
    // mutating the caller's own array/objects in place. A property with the
    // deprecated `readonly` key (and no other violation) exercises the
    // function's own normalization step; asserting the ORIGINAL object still
    // carries `readonly` afterwards proves the clone, not just that the
    // function returns without throwing.
    it('does not mutate the properties it validates (clones before normalizing)', () => {
      const properties = [
        { name: 'code', readonly: true, type: 'varchar' },
      ] as unknown as Record<string, unknown>[];

      validatePropertyFlags(
        properties,
        'Widget',
        'shop',
        'widget',
        [],
        'widget.module.yaml',
      );

      expect(properties[0].readonly).to.equal(true);
      expect(properties[0].readOnly).to.equal(undefined);
    });
  });

  describe('splitSheetRows', () => {
    const headers = ['name', 'type', 'readonly'];

    function sheet(): string[][] {
      const separator = createPivotSeparator('permission-role');
      return [
        headers,
        ['code', 'varchar', ''],
        ['status', 'enum', ''],
        separator,
        ['Bounded Context', 'iam', ''],
        ['Module Name', 'permission-role', ''],
        ['Aggregate Name', 'IamPermissionRole', ''],
        ['name', 'type', 'readonly'],
        ['permissionId', 'id', '\u2713'],
        ['roleId', 'id', ''],
      ];
    }

    it('returns the module rows, without the pivot section', () => {
      const { propertyRows } = splitSheetRows(sheet());
      expect(propertyRows.map((row: string[]) => row[0])).to.deep.equal(['code', 'status']);
    });

    it('still collects the pivots', () => {
      const { pivots } = splitSheetRows(sheet());
      expect([...pivots.keys()]).to.deep.equal(['permission-role']);
      expect(pivots.get('permission-role')?.aggregateName).to.equal('IamPermissionRole');
    });

    // The heart of it: a pivot block has its own header row, in a DIFFERENT
    // column order, so a cell there says nothing about this sheet's row 1.
    // Counting it would mark `readonly` as sheet-controlled, and an empty cell in
    // a controlled required column deletes the key from every property's YAML.
    it('keeps a pivot cell from speaking for a column of row 1', () => {
      const { propertyRows } = splitSheetRows(sheet());
      expect(sheetControlledHeaders(headers, propertyRows)).to.not.include('readonly');
    });

    it('counts a value in the module rows themselves', () => {
      const rows = sheet();
      rows[1][2] = '\u2713';
      const { propertyRows } = splitSheetRows(rows);
      expect(sheetControlledHeaders(headers, propertyRows)).to.include('readonly');
    });

    it('handles a sheet with no pivots', () => {
      const { pivots, propertyRows } = splitSheetRows([
        headers,
        ['code', 'varchar', ''],
      ]);
      expect(propertyRows).to.have.length(1);
      expect(pivots.size).to.equal(0);
    });
  });

  describe('pullBoundedContext — module file name', () => {
    let root: string;

    const widgetApi = {
      spreadsheets: {
        get: async () => ({ data: { sheets: [{ properties: { title: 'widget' } }] } }),
        values: {
          get: async () => ({ data: { values: [['name', 'type'], ['code', 'varchar']] } }),
        },
      },
    } as unknown as Parameters<typeof readModuleSheet>[0];

    const pull = () =>
      pullBoundedContext(
        {
          backupsPath: join(root, 'backups'),
          boundedContextName: 'iam',
          blueprintPath: join(root, 'blueprint'),
          sheetsApi: widgetApi,
          spreadsheetId: 'sheet-id',
        },
        { backup: false },
      );

    beforeEach(() => {
      root = mkdtempSync(join(tmpdir(), 'aurora-sheets-pull-'));
      mkdirSync(join(root, 'blueprint', 'iam'), { recursive: true });
    });

    afterEach(() => {
      rmSync(root, { force: true, recursive: true });
    });

    it('writes <module>.module.yaml and no old-named file', async () => {
      const result = await pull();

      expect(result.modulesFailed).to.deep.equal([]);
      expect(existsSync(join(root, 'blueprint', 'iam', 'widget.module.yaml'))).to.equal(true);
      expect(existsSync(join(root, 'blueprint', 'iam', 'widget.aurora.yaml'))).to.equal(false);
    });

    it('does not merge an old-named file as the existing schema', async () => {
      writeFileSync(
        join(root, 'blueprint', 'iam', 'widget.aurora.yaml'),
        'description: from-the-old-file\n',
      );

      await pull();

      const written = readFileSync(join(root, 'blueprint', 'iam', 'widget.module.yaml'), 'utf8');
      expect(written).to.not.include('from-the-old-file');
    });

    it('keeps the auditing lists of the existing YAML', async () => {
      writeFileSync(
        join(root, 'blueprint', 'iam', 'widget.module.yaml'),
        [
          'boundedContextName: iam',
          'moduleName: widget',
          'moduleNames: widgets',
          'aggregateName: Widget',
          'hasOAuth: false',
          'hasTenant: false',
          'auditing:',
          '  isActive: true',
          '  maskedFields:',
          '    - code',
          'aggregateProperties:',
          '  - name: code',
          '    type: varchar',
          '',
        ].join('\n'),
      );

      await pull();

      const written = readFileSync(join(root, 'blueprint', 'iam', 'widget.module.yaml'), 'utf8');
      expect(written).to.match(/^auditing:\n\s+isActive: true\n\s+maskedFields:\n\s+- code$/m);
      expect(written).to.not.include('hasAuditing');
    });

    it('keeps the module-level and the property-level hasAssistant of the existing YAML', async () => {
      writeFileSync(
        join(root, 'blueprint', 'iam', 'widget.module.yaml'),
        [
          'boundedContextName: iam',
          'moduleName: widget',
          'moduleNames: widgets',
          'aggregateName: Widget',
          'hasOAuth: false',
          'hasTenant: false',
          'auditing:',
          '  isActive: true',
          '  maskedFields:',
          '    - code',
          'hasAssistant: true',
          'aggregateProperties:',
          '  - name: code',
          '    type: varchar',
          '    hasAssistant: false',
          '',
        ].join('\n'),
      );

      const result = await pull();

      expect(result.modulesFailed).to.deep.equal([]);
      const written = readFileSync(join(root, 'blueprint', 'iam', 'widget.module.yaml'), 'utf8');
      expect(written).to.match(/^hasAssistant: true$/m);
      expect(written).to.match(/^\s+hasAssistant: false$/m);
    });
  });
});

describe('normalizeYamlForComparison', () => {
  // Code-unit order: digits < uppercase < '_' < lowercase. `localeCompare`
  // would instead give _x, 10a, 1a, 2a, a, B, b.
  const expectedOrder = ['10a', '1a', '2a', 'B', '_x', 'a', 'b'];

  it('sorts mapping keys by code unit, at the top level and when nested', () => {
    const normalized = normalizeYamlForComparison(
      [
        'b: 1',
        'B: 2',
        'a: 3',
        '_x: 4',
        '2a: 5',
        '10a: 6',
        '1a: 7',
        'nested:',
        '  b: 1',
        '  B: 2',
        '  a: 3',
        '  _x: 4',
        '  2a: 5',
        '  10a: 6',
        '  1a: 7',
      ].join('\n'),
    );

    const parsed = jsYaml.load(normalized) as Record<string, unknown>;
    expect(Object.keys(parsed)).to.deep.equal([...expectedOrder, 'nested']);
    expect(Object.keys(parsed.nested as object)).to.deep.equal(expectedOrder);
  });

  it('keeps sequence order and yields the same text for differently ordered mappings', () => {
    const left = normalizeYamlForComparison('z: [3, 1, 2]\nA:\n  y: 1\n  x: 2\n');
    const right = normalizeYamlForComparison('A:\n  x: 2\n  y: 1\nz: [3, 1, 2]\n');

    expect(left).to.equal(right);
    const parsed = jsYaml.load(left) as { z: number[] };
    expect(parsed.z).to.deep.equal([3, 1, 2]);
    expect(Object.keys(parsed)).to.deep.equal(['A', 'z']);
  });

  it('returns the input untouched when it is not valid YAML', () => {
    const invalid = 'a: [unclosed';
    expect(normalizeYamlForComparison(invalid)).to.equal(invalid);
  });
});
