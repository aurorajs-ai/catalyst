import { expect } from 'chai';

import type { AuroraProperty } from '../../../src/sheets/domain/types.js';

import {
  CHECKMARK,
  sheetControlledHeaders,
} from '../../../src/sheets/domain/types.js';
import {
  mergeProperties,
  readModuleSheet,
  splitSheetRows,
} from '../../../src/sheets/sync/sheet-to-yaml.js';
import { createPivotSeparator } from '../../../src/sheets/transformers/pivot-transformer.js';
import {
  normalizeDeprecatedReadonlyKey,
  sheetRowToProperty,
} from '../../../src/sheets/transformers/property-transformer.js';

function fromSheet(cells: Record<string, string>): AuroraProperty {
  return sheetRowToProperty({
    ...(Object.fromEntries(
      Object.entries(cells),
    ) as unknown as Parameters<typeof sheetRowToProperty>[0]),
  });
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

    // PULL direction, DISAGREEING spellings (round 4): a hand-authored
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

    // PULL direction, PIVOT property: `mergePivotsIntoProperties` replaces
    // `relationship.pivot` wholesale with sheet-parsed output that never
    // passed through this normalization. Without recursing into
    // `relationship.pivot.aggregateProperties` here, an existing pivot
    // property still carrying the legacy `readonly` key would survive the
    // spread alongside a freshly written `readOnly`, ending up with BOTH
    // spellings in the pulled YAML.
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

    // Round 7: the row-only gate that used to run here could never check
    // this rule at all (it needs the MODULE-level `excludedOperations`, not
    // available from one property row) — this is the exact gap that let a
    // pull write a YAML `catalyst generate` refuses forever. Now the pull
    // reuses the loader's own `validatePropertyFlags` (single source of
    // truth for all seven rules), so this rule runs on every pull too.
    it('rejects a pull that declares createOnly without excluding "upsert"', async () => {
      const rows = [
        ['name', 'type', 'createOnly'],
        ['code', 'varchar', CHECKMARK],
      ];

      try {
        await readModuleSheet(fakeApi(rows), 'sheet-id', 'widget');
        expect.fail('expected readModuleSheet to throw');
      } catch (error) {
        const { message } = error as Error;
        expect(message).to.include('widget');
        expect(message).to.include('upsert');
      }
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

    // Pivot case, using a sheet shape a real push actually produces: a
    // many-to-many property (`tags`) on the module's own row, wired to a
    // pivot block whose separator name follows the push's own
    // `<property>-<aggregateName.toLowerCase()>` convention — NOT a
    // fabricated column `PROPERTY_HEADERS` has no room for. This is what
    // `mergePivotsIntoProperties` needs to actually attach the pivot to
    // `tags.relationship.pivot` before validation runs — an unattached pivot
    // is never written to the YAML (see "Explicitly NOT in scope" — pivot
    // rows are only validated once they are part of what gets written).
    // `autoIncrement` + `createOnly` is a rule the OLD row-only gate never
    // had at all (round 6 added it to the loader only) — proving it fires
    // through the pivot recursion proves the pull now runs every rule, not a
    // partial copy of them.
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
});
