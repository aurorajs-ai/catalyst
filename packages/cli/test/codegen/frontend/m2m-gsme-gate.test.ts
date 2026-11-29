/**
 * Regression guard — grid-select-multiple-elements m2m MUST NOT emit a
 * `<singularName>Ids` FormControl in the form component, NOR must it emit
 * `<relSingular>Options` loaders or m2m `{ association: '<rel>' }` includes
 * in the resolver.
 *
 * Background: `grid-select-multiple-elements` is disabled at codegen — the pivot
 * manager lives in the detail shell, NOT in the form. Emitting a `permissionIds`
 * control in the form is a phantom that breaks type-checking and bundle integrity.
 * Likewise, the resolver must not prefetch `permissionOptions` or add a
 * Sequelize include for the GSME relation, because the pivot manager fetches
 * its own data.
 *
 * Two sides of the gate are tested for the form:
 *   1. m2m with widget.type === 'grid-select-multiple-elements'
 *      → MUST NOT appear in the model type or the defaults initializer.
 *   2. m2m with widget.type === 'multiple-select' (a valid m2m select variant)
 *      → MUST still appear in the model type and the defaults initializer.
 *
 * Two sides of the gate are tested for the resolver:
 *   1. GSME m2m → MUST NOT emit the `permissions: true` relations entry or `permissionOptions`.
 *   2. multiple-select m2m (tags) → MUST still emit the `tags: true` relations entry and `tagOptions`.
 *
 * Fixture: `test/codegen/frontend/__fixtures__/blueprint/iam/role-with-gsme.module.yaml`
 * (a minimal IamRoleWithGsme schema with both a GSME and a multiple-select m2m).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

/** Mirror of the runtime `templateData` bag in `handler-utils.ts::buildOptions`. */
function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

const TEMPLATE_FORM =
  'frontend/module/__module_name__/features/__module_name__-form.component.ts.eta';
const TEMPLATE_RESOLVERS =
  'frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta';
const TEMPLATE_LIST =
  'frontend/module/__module_name__/features/__module_name__-list.component.ts.eta';

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('frontend codegen — m2m gate: grid-select-multiple-elements excluded from form', () => {
  describe('__module_name__-form.component.ts.eta', () => {
    it('(a) does NOT emit permissionIds in model type for grid-select-multiple-elements m2m', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // permissionIds must not appear in the linkedSignal model type block
        expect(out).to.not.include('permissionIds');
      });
    });

    it('(b) does NOT emit permissionIds in the defaults initializer for grid-select-multiple-elements m2m', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The flatMap projection for m2m must not be emitted for permissions
        expect(out).to.not.include('init?.permissions');
      });
    });

    it('(c) STILL emits tagIds in model type for multiple-select m2m (valid variant)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // tagIds must be present in the linkedSignal model type block
        expect(out).to.include('tagIds');
      });
    });

    it('(d) STILL emits tagIds flatMap projection in defaults initializer for multiple-select m2m', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The flatMap projection for m2m must be emitted for tags
        expect(out).to.include('init?.tags');
      });
    });

    // Finding 2: the signalFormValidatorNames gate must also exclude GSME.
    // Fixture: role-with-gsme-nonnullable — only field contributing validators is
    // the non-nullable GSME (name is nullable:true with no length constraints).
    // With the OLD gate, minLength leaks into the @angular/forms/signals import
    // even though the control itself is excluded. After the fix, minLength must
    // not appear — the GSME has no control to validate.
    it('(e) NON-NULLABLE GSME m2m does NOT leak minLength into the @angular/forms/signals import', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme-nonnullable');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // minLength is uniquely contributed by a non-nullable m2m field in this
        // fixture (the only other field, name, is nullable:true with no length).
        // It must NOT appear in the @angular/forms/signals import line because
        // the GSME control is excluded from the form entirely.
        const signalsImportLine = out
          .split('\n')
          .find(line => line.includes('@angular/forms/signals')) ?? '';
        expect(signalsImportLine).to.not.include('minLength');
      });
    });
  });

  describe('__module_name__.resolvers.ts.eta — GSME excluded from include + option loaders', () => {
    // NEGATIVE: GSME m2m must NOT emit a Sequelize include or an options loader.
    // Fixture: role-with-gsme — has permissions (GSME) AND tags (multiple-select).
    it('(f) does NOT emit the permissions relations entry for GSME m2m', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_RESOLVERS, buildTemplateData(schema));

        // The DSL relations entry for the GSME relation must be absent.
        expect(out).to.not.include("permissions: true");
      });
    });

    it('(g) does NOT emit a permissionOptions loader or field for GSME m2m', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_RESOLVERS, buildTemplateData(schema));

        // Neither the forkJoin key nor the return-type field nor the loader
        // variable must mention permissionOptions.
        expect(out).to.not.include('permissionOptions');
      });
    });

    // POSITIVE: the multiple-select m2m (tags) must still be present.
    it('(h) STILL emits the tags relations entry for multiple-select m2m (regression guard)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_RESOLVERS, buildTemplateData(schema));

        // The DSL relations entry for the valid m2m relation must still be present.
        expect(out).to.include("constraint: { relations: { tags: true } }");
      });
    });

    it('(i) STILL emits tagOptions loader for multiple-select m2m (regression guard)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_RESOLVERS, buildTemplateData(schema));

        // The options loader for the valid m2m relation must still be present.
        expect(out).to.include('tagOptions');
      });
    });

    // OPTIONAL: GSME-only schema collapses to the scalar resolver shape.
    it('(j) GSME-only schema (role-with-gsme-nonnullable) emits the unified ListResolver shape without options', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme-nonnullable');
        const out = render(TEMPLATE_RESOLVERS, buildTemplateData(schema));

        // No relational fields remain after excluding GSME → no option fields. Every list
        // resolver returns the unified { pagination, workingState } shape, so it is NOT typed
        // as the bare ResolveFn<DataTableData<T>> any more.
        expect(out).to.include('export const roleWithGsmeNonnullableListResolver: ResolveFn<{');
        expect(out).to.include('pagination: DataTableData<IamRoleWithGsmeNonnullable> | undefined;');
        expect(out).to.include('workingState: ResolvedWorkingState;');
        expect(out).to.not.include('ResolveFn<DataTableData<IamRoleWithGsmeNonnullable>>');
        // No options in return type
        expect(out).to.not.include('permissionOptions');
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // LIST COMPONENT — GSME excluded from m2mIncludeEntries + RELATIONAL_TYPES
  // ────────────────────────────────────────────────────────────────────────────
  // ────────────────────────────────────────────────────────────────────────────
  // DETAIL COMPONENT — constructor reads the resolver shape.
  // The resolver template EXCLUDES GSME from its RELATIONAL_TYPES, so a GSME-
  // only aggregate emits a SCALAR resolver (ResolveFn<Aggregate | null>). The
  // detail template must match: the constructor must read the scalar route-data
  // shape, NOT the composite { item?: Aggregate | null; ... } wrapper.
  //
  // Fixtures:
  //   role-with-gsme-nonnullable → GSME-only → must produce the SCALAR constructor.
  //   role-with-gsme             → GSME + tags (multiple-select) → COMPOSITE
  //                                constructor (over-correction guard).
  // ────────────────────────────────────────────────────────────────────────────
  describe('__module_name__-detail.component.ts.eta — constructor matches resolver shape', () => {
    const TEMPLATE_DETAIL =
      'frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta';

    it('(p) GSME-only schema emits the SCALAR constructor (no data?.item)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme-nonnullable');
        const out = render(TEMPLATE_DETAIL, buildTemplateData(schema));

        // The composite branch discriminates via `data?.item`. A GSME-only
        // module must NOT have this because its resolver is scalar.
        expect(out).to.not.include('data?.item');

        // The scalar branch reads the route data directly without a wrapper.
        expect(out).to.include(
          "this.route.snapshot.data['item'] as IamRoleWithGsmeNonnullable | null | undefined",
        );
        expect(out).to.include('if (item) {');
      });
    });

    it('(q) GSME-only schema STILL emits pivot init (Pivot.init())', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme-nonnullable');
        const out = render(TEMPLATE_DETAIL, buildTemplateData(schema));

        // The GSME manager must still be wired even though the resolver is scalar.
        expect(out).to.include('Pivot.init()');
      });
    });

    it('(r) GSME + non-GSME relation STILL emits the COMPOSITE constructor (over-correction guard)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_DETAIL, buildTemplateData(schema));

        // tags is a multiple-select m2m → resolver is composite → detail shell
        // must read the composite { item?, tagOptions? } shape.
        expect(out).to.include('data?.item');
      });
    });
  });

  describe('__module_name__-list.component.ts.eta — GSME excluded from relation plumbing', () => {
    // NEGATIVE — Leak A: m2mIncludeEntries must filter out GSME.
    // Fixture: role-with-gsme — permissions (GSME) + tags (multiple-select).
    it('(k) does NOT emit a permissions entry in the relations node for GSME m2m', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        // The GSME relation must NOT be eager-loaded in usePaginatedDataTable.
        expect(out).to.not.include("permissions: true");
      });
    });

    // POSITIVE — Leak A: the valid multiple-select m2m (tags) must still be included.
    it('(l) STILL emits the tags entry in the relations node for multiple-select m2m', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        // The non-GSME m2m must still be eager-loaded via the DSL relations node.
        expect(out).to.include("relations: () => ({ tags: true })");
      });
    });

    // NEGATIVE — Leak B: RELATIONAL_TYPES must exclude GSME so hasRelational
    // is false for GSME-only modules, preventing orphan type imports and dead
    // dataResolved annotation fields.
    // Fixture: role-with-gsme-nonnullable — GSME-only relational module.
    it('(m) GSME-only schema does NOT emit permissionOptions in dataResolved type cast', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme-nonnullable');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        // No options field in the route data type alias for a GSME-only module.
        expect(out).to.not.include('permissionOptions');
      });
    });

    it('(n) GSME-only schema does NOT import IamPermission as an orphaned type', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme-nonnullable');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        // IamPermission must not appear as an import target — it has no role
        // in the list component once GSME is excluded from RELATIONAL_TYPES.
        expect(out).to.not.include('IamPermission');
      });
    });

    it('(o) GSME-only schema does NOT emit a relations: config key at all', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme-nonnullable');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        // No m2m widget remains after GSME exclusion → hasM2mInclude false.
        // hasManyToOneFk is also false (no m2o FK in this fixture) → no
        // relations: config key should appear in usePaginatedDataTable.
        expect(out).to.not.include('relations:');
      });
    });
  });
});
