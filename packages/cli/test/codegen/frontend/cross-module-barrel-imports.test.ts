/**
 * Cross-module barrel-import emission tests.
 *
 * Covers Requirement: "Cross-module references are emitted as barrel imports"
 * and its related requirements for module barrel and features sub-barrel.
 *
 * Scenarios covered (all cite their spec scenario):
 *   Spec-Resolver-SameBC:       resolver imports target list-config via data-access sub-barrel
 *   Spec-Resolver-CrossBC:      resolver imports target via cross-BC barrel
 *   Spec-Resolver-Dedup:        two FKs to same target → one import with two symbols
 *   Spec-Detail-Grid:           detail component imports columns+list-config via module barrel
 *   Spec-Detail-Child:          detail component imports child list via features sub-barrel
 *   Spec-Detail-Child-Named:    detail component embeds child list as NAMED (not default) import
 *   Spec-Barrel-ListConfig:     module barrel re-exports data-access and features leaf barrels
 *   Spec-Features-Content:      features barrel exports list+detail as named, form/* as star
 *   Spec-Features-Detail:       detail component uses features sub-barrel for child embed
 *   Spec-Features-Named:        features barrel exports * form and list-actions-cell (when the aggregate has a row action)
 *   Spec-Features-Dialog-Embed: features barrel in dialog+embedSupport exports form-embed
 *   Spec-Detail-Pivot-GraphQL:  detail component imports pivot GraphQL via the pivot data-access sub-barrel
 *   Spec-Detail-Pivot-GraphQL-CrossBC: same, for a pivot in another bounded context
 *   Spec-DataAccess-Content:    data-access barrel exports all data-access files
 *   Spec-DataAccess-Pivot:      data-access barrel of a pivot pass omits the resolvers export
 *   Spec-DataAccess-HandWritten: data-access barrel keeps resolvers excluded in YAML to stay hand-written
 *   Spec-Pivot-Exclusion:       getPivotFrontendExcludedFiles keeps data-access/index.ts, excludes resolvers
 *
 * The barrel form asserted here is the INTENDED outcome of a regeneration, not
 * a regression to be "fixed" toward deep paths — it was decided by
 * `openspec/changes/archive/2026-06-12-emit-cross-module-barrel-imports/`,
 * whose archive memo records that modules regenerated after that change satisfy
 * `hr:lint-barrels` with zero generated-section findings for these sites. The
 * backend's field-schema relation import takes the `/domain` sub-barrel instead
 * (a different site, a different decision); the last group below pins that the
 * two never converge.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { getPivotFrontendExcludedFiles } from '../../../src/generator/domain/pivot.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';
import {
    buildTemplateData,
    withRegenerationFixture,
} from '../../helpers/regeneration-fixture.ts';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

const TEMPLATE_RESOLVERS =
    'frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta';
const TEMPLATE_DETAIL =
    'frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta';
const TEMPLATE_INDEX = 'frontend/module/__module_name__/index.ts.eta';
const TEMPLATE_FEATURES_INDEX =
    'frontend/module/__module_name__/features/index.ts.eta';
const TEMPLATE_DATA_ACCESS_INDEX =
    'frontend/module/__module_name__/data-access/index.ts.eta';

function withFixturesCwd<T>(fn: () => T): T {
    const previous = process.cwd();
    process.chdir(FIXTURES_DIR);
    try {
        return fn();
    } finally {
        process.chdir(previous);
    }
}

/** Same schema, with the named m2m pivot declared in another bounded context. */
function movePivotToBoundedContext(
    schema: ModuleDefinitionSchema,
    pivotModuleName: string,
    boundedContextName: string,
): ModuleDefinitionSchema {
    const aggregateProperties = schema.aggregateProperties.map((property) => {
        const pivot = property.relationship?.pivot;
        if (pivot?.moduleName !== pivotModuleName) return property;
        return { ...property, relationship: { ...property.relationship!, pivot: { ...pivot, boundedContextName } } };
    });
    return { ...schema, aggregateProperties };
}

// ──────────────────────────────────────────────────────────────────────────────
// Requirement: Cross-module references are emitted as barrel imports
// ──────────────────────────────────────────────────────────────────────────────

describe('frontend codegen — cross-module barrel imports', () => {
    describe('Resolvers template — barrel import specifiers', () => {
        it('[Spec-Resolver-SameBC] resolver imports target list-config via the data-access sub-barrel (same BC)', () => {
            // Scenario: resolver imports the target list-config via the data-access sub-barrel
            // WHEN iam/role has a relational property targeting iam/permission (same BC)
            // THEN import is `from '../../permission/data-access'` — the sub-barrel, never the root barrel
            // (the root re-exports features/ and closes a cycle: NG0919)
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'role');
                return render(TEMPLATE_RESOLVERS, buildTemplateData(schema));
            });

            expect(out).to.include("from '../../permission/data-access'");
            expect(out).to.not.include("from '../../permission'");
            // Must NOT reach past the sub-barrel into a file
            expect(out).to.not.match(/from '\.\.\/\.\.\/.+\/data-access\//);
        });

        it('[Spec-Resolver-CrossBC] cross-BC target resolves to the cross-BC data-access sub-barrel', () => {
            // Scenario: cross-BC target resolves to the cross-BC data-access sub-barrel
            // WHEN iam/account has a relational property targeting o-auth/client
            // THEN import specifier is `../../../o-auth/client/data-access`
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'account');
                return render(TEMPLATE_RESOLVERS, buildTemplateData(schema));
            });

            expect(out).to.include("from '../../../o-auth/client/data-access'");
            expect(out).to.not.include("from '../../../o-auth/client'");
            expect(out).to.not.match(/from '\.\.\/\.\.\/\.\.\/.+\/data-access\//);
        });

        it('[Spec-Resolver-Dedup] two relational properties targeting the same module share one import', () => {
            // Scenario: two relational properties targeting the same module share one import
            // WHEN iam/user has two FKs both targeting iam/permission
            // THEN one single import from '../../permission/data-access' carries both symbols
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'user');
                return render(TEMPLATE_RESOLVERS, buildTemplateData(schema));
            });

            // Only ONE import statement from the barrel (not two separate imports)
            const barrelImports = (out.match(/from '\.\.\/\.\.\/permission\/data-access'/g) ?? []);
            expect(barrelImports).to.have.lengthOf(1);

            // Both list-config symbols must be present (dedup merges into one import with two names)
            expect(out).to.include('PERMISSION_LIST_CONFIG');
        });
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Requirement: Cross-module references — detail component
    // ──────────────────────────────────────────────────────────────────────────

    describe('Detail component — barrel import specifiers', () => {
        it('[Spec-Detail-Grid] detail component imports target columns and list-config via the module barrel', () => {
            // Scenario: detail component imports target columns and list-config via the module barrel
            // WHEN iam/bounded-context has a grid-select-element targeting iam/permission
            // THEN imports for getPermissionStandaloneColumns use specifier ../../permission
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'bounded-context');
                return render(TEMPLATE_DETAIL, buildTemplateData(schema));
            });

            // Columns import must use barrel
            expect(out).to.include("from '../../permission'");
            // Must NOT use deep path for columns
            expect(out).to.not.match(/from '\.\.\/\.\.\/.+\/(permission\.columns|data-access)/);
        });

        it('[Spec-Detail-Child / Spec-Features-Detail] detail component embeds child list via features sub-barrel', () => {
            // Scenario: detail component embeds the child list via features sub-barrel
            // WHEN iam/tenant has a grid-elements-manager targeting iam/tag
            // THEN import is `from '../../tag/features'` — NOT from features/<mod>-list.component
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'tenant');
                return render(TEMPLATE_DETAIL, buildTemplateData(schema));
            });

            expect(out).to.include("from '../../tag/features'");
            // Must NOT use deep component path
            expect(out).to.not.match(/from '\.\.\/\.\.\/.+\/features\/.+-list\.component'/);
        });

        it('[Spec-Detail-Child-Named] detail component embeds child list as NAMED (not default) import', () => {
            // Scenario: WHEN iam/tenant has a grid-elements-manager targeting iam/tag
            // THEN import is a NAMED import: `import { TagListComponent } from '../../tag/features'`
            // AND it is NOT a default import: `import TagListComponent from '../../tag/features'`
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'tenant');
                return render(TEMPLATE_DETAIL, buildTemplateData(schema));
            });

            // Named import (braces around symbol)
            expect(out).to.include("import { TagListComponent }");
            // Must NOT be a bare default import (no braces)
            expect(out).to.not.match(/import TagListComponent from/);
        });

        it('[Spec-Detail-Pivot-GraphQL] detail component imports the pivot GraphQL operations via the pivot data-access sub-barrel (T-291)', () => {
            // Scenario: WHEN iam/role-with-gsme has a grid-select-multiple-elements whose pivot is
            // iam/permission-role-with-gsme
            // THEN the pivot operations come from '../../permission-role-with-gsme/data-access'
            // AND never from the deep path '.../data-access/<pivot>.graphql' (HR-BARRELS-005)
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'role-with-gsme');
                return render(TEMPLATE_DETAIL, buildTemplateData(schema));
            });

            expect(out).to.include("from '../../permission-role-with-gsme/data-access'");
            expect(out).to.not.include('permission-role-with-gsme/data-access/');
        });

        it('[Spec-Detail-Pivot-GraphQL-CrossBC] a pivot in another bounded context is imported via its cross-BC data-access sub-barrel (T-291)', () => {
            // Scenario: WHEN the pivot of the grid-select-multiple-elements lives in another BC
            // THEN the specifier is '../../../<pivotBc>/<pivot>/data-access', never the deep graphql path
            const out = withFixturesCwd(() => {
                const schema = movePivotToBoundedContext(
                    loadSchema('iam', 'role-with-gsme'),
                    'permission-role-with-gsme',
                    'other-bc',
                );
                return render(TEMPLATE_DETAIL, buildTemplateData(schema));
            });

            expect(out).to.include("from '../../../other-bc/permission-role-with-gsme/data-access'");
            expect(out).to.not.include('permission-role-with-gsme/data-access/');
        });
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Requirement: Module barrel exports the leaf barrels
    // ──────────────────────────────────────────────────────────────────────────

    describe('Module barrel (index.ts) — leaf barrel re-exports', () => {
        it('[Spec-Barrel-ListConfig] barrel composes data-access and features leaf barrels (no deep paths)', () => {
            // Scenario: barrel content after generation
            // WHEN a module generates its index.ts
            // THEN it re-exports from leaf barrels (./data-access and ./features)
            // AND retains the columns export
            // AND does NOT use deep paths like ./data-access/<mod>.list-config
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'permission');
                return render(TEMPLATE_INDEX, buildTemplateData(schema));
            });

            expect(out).to.include("export * from './data-access';");
            expect(out).to.include("export * from './features';");
            expect(out).to.include("export * from './permission.columns';");
            // Must NOT use deep data-access paths
            expect(out).to.not.include("export * from './data-access/permission.list-config'");
        });
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Requirement: data-access leaf barrel exports all data-access files
    // ──────────────────────────────────────────────────────────────────────────

    describe('Data-access barrel (data-access/index.ts) — content', () => {
        it('[Spec-DataAccess-Content] data-access barrel exports all data-access files', () => {
            // Scenario: WHEN iam/permission generates its data-access/index.ts
            // THEN it contains exports for graphql, list-config, detail-config, and resolvers
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'permission');
                return render(TEMPLATE_DATA_ACCESS_INDEX, buildTemplateData(schema));
            });

            expect(out).to.include("export * from './permission.graphql';");
            expect(out).to.include("export * from './permission.list-config';");
            expect(out).to.include("export * from './permission.detail-config';");
            expect(out).to.include("export * from './permission.resolvers';");
        });
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Requirement: Every module emits a features/index.ts embeddable-surface barrel
    // ──────────────────────────────────────────────────────────────────────────

    describe('Features barrel (features/index.ts) — embeddable surface', () => {
        it('[Spec-Features-Content] features barrel exports list and detail as named, form as star (view mode)', () => {
            // Scenario: WHEN iam/permission (view mode) generates features/index.ts
            // THEN list and detail are named re-exports (not export *)
            // AND form component is star-exported
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'permission');
                return render(TEMPLATE_FEATURES_INDEX, buildTemplateData(schema));
            });

            // Named re-exports for list and detail (view mode includes detail)
            expect(out).to.include("export { default as PermissionListComponent } from './permission-list.component';");
            expect(out).to.include("export { default as PermissionDetailComponent } from './permission-detail.component';");
            // Must NOT use broken export * for list or detail
            expect(out).to.not.include("export * from './permission-list.component';");
            // Whitespace discipline: JSDoc close sits on its own line, NOT glued to the first export
            expect(out).to.match(/\*\/\nexport \{ default as PermissionListComponent }/);
        });

        it('[Spec-Features-Content] features barrel works for dialog detailMode too (no DetailComponent)', () => {
            // Scenario: WHEN iam/tag (dialog detailMode) generates features/index.ts
            // THEN list is a named re-export
            // AND there is NO DetailComponent (dialog mode has no detail page)
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'tag');
                return render(TEMPLATE_FEATURES_INDEX, buildTemplateData(schema));
            });

            expect(out).to.include("export { default as TagListComponent } from './tag-list.component';");
            // dialog mode: no detail component
            expect(out).to.not.include('TagDetailComponent');
            // Must NOT use broken export * for list
            expect(out).to.not.include("export * from './tag-list.component';");
        });

        it('[Spec-Features-Named] features barrel exports * form and list-actions-cell when the aggregate has a row action', () => {
            // Scenario: WHEN iam/permission (view mode, no embedSupport) generates features/index.ts
            // THEN form component and list-actions-cell component are star-exported
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'permission');
                return render(TEMPLATE_FEATURES_INDEX, buildTemplateData(schema));
            });

            expect(out).to.include("export * from './permission-form.component';");
            expect(out).to.include("export * from './permission-list-actions-cell.component';");
        });

        it('[Spec-Features-Dialog-Embed] features barrel in dialog mode with embedSupport exports form-embed', () => {
            // Scenario: WHEN iam/tag (dialog mode, embedSupport: true) generates features/index.ts
            // THEN form-embed component is also star-exported
            // AND list-actions-cell and form are star-exported
            // AND list is a named re-export
            // AND there is no DetailComponent (dialog mode)
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'tag');
                return render(TEMPLATE_FEATURES_INDEX, buildTemplateData(schema));
            });

            expect(out).to.include("export * from './tag-form.component';");
            expect(out).to.include("export * from './tag-form-embed.component';");
            expect(out).to.include("export * from './tag-list-actions-cell.component';");
            expect(out).to.include("export { default as TagListComponent } from './tag-list.component';");
            expect(out).to.not.include('TagDetailComponent');
        });

        it('[Spec-Features-Form-Gated] features barrel omits the form export when dialog mode has create AND updateById both excluded (harden-generator-emission-contract, section 5 follow-up #7 amendment)', () => {
            // Scenario: WHEN a dialog-mode module excludes BOTH create and updateById
            // (no affordance left to open the dialog the form would be embedded in)
            // THEN front.handler.ts's generateModuleFiles does not emit <mod>-form.component.ts
            // AND the features barrel must NOT star-export it either — otherwise the barrel
            // references a file the generator never writes and the frontend fails to compile.
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'dialog-readonly');
                return render(TEMPLATE_FEATURES_INDEX, buildTemplateData(schema));
            });

            expect(out).to.not.include('DialogReadonlyFormComponent');
            expect(out).to.not.include("from './dialog-readonly-form.component'");
        });

        it('[Spec-Features-Form-Gated] features barrel STILL exports the form when only ONE of create/updateById is excluded (complementary case)', () => {
            // Scenario: WHEN a dialog-mode module (iam/dialog-one-excluded) excludes
            // ONLY create (updateById still present) THEN the form is still reachable
            // via onEdit() and the barrel must still star-export it — the OR-gate in
            // isFormComponentEmitted only fires when BOTH are excluded (regression
            // guard for the fix above, at the actual boundary rather than the
            // zero-excluded case iam/tag already covers elsewhere in this suite).
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'dialog-one-excluded');
                return render(TEMPLATE_FEATURES_INDEX, buildTemplateData(schema));
            });

            expect(out).to.include("export * from './dialog-one-excluded-form.component';");
        });

        it('[Spec-Features-AllExcluded] features barrel emits export {}; when ALL feature components are in excludedFiles', () => {
            // Scenario: WHEN all five feature component files are in excludedFiles (e.g. iam/user pattern)
            // THEN features/index.ts emits `export {};` so the file is a valid ES module
            // AND it contains NONE of the component export lines
            // (TS1208 / isolatedModules: a .ts file with no import/export is a global script, not a module)
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'all-features-excluded');
                return render(TEMPLATE_FEATURES_INDEX, buildTemplateData(schema));
            });

            // Must emit the canonical empty-module marker
            expect(out).to.include('export {};');
            // Must NOT emit any component export lines
            expect(out).to.not.match(/export \* from '\.\/all-features-excluded-/);
            expect(out).to.not.match(/export \{ default as AllFeaturesExcluded/);
        });
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Requirement: Each emission site keeps its own decided import shape
    // (pin-module-regeneration-invariants, design D2)
    // ──────────────────────────────────────────────────────────────────────────

    describe('Resolvers template — the frontend site never adopts a backend shape', () => {
        it('keeps the target data-access sub-barrel and never acquires the field-schema /domain sub-barrel', () => {
            // Same fixture the backend import-shape guard uses, so the two sites
            // are compared on ONE schema. The frontend specifier is a relative
            // data-access sub-barrel; the backend field-schema specifier for the SAME
            // relation is `@app/iam/regen-gadget/domain`. A regeneration that
            // normalizes either into the other is the defect being pinned.
            const out = withRegenerationFixture(({ readOnlySchema }) =>
                render(TEMPLATE_RESOLVERS, buildTemplateData(readOnlySchema)),
            );

            expect(out).to.include("from '../../regen-gadget/data-access'");
            expect(out, 'the /domain sub-barrel belongs to the backend field schema').to.not.include(
                "from '../../regen-gadget/domain'",
            );
            expect(out, 'the alias form belongs to the backend').to.not.include('@app/iam/regen-gadget');
        });
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Requirement: Pivot keeps its data-access barrel, without the resolvers
    // ──────────────────────────────────────────────────────────────────────────

    describe('Pivot exclusion list', () => {
        it('[Spec-Pivot-Exclusion] getPivotFrontendExcludedFiles keeps data-access/index.ts and excludes the resolvers (T-291)', () => {
            // Scenario: the owning detail imports the pivot GraphQL operations through
            // the data-access barrel, so the barrel is emitted; the resolvers stay excluded
            const excluded = getPivotFrontendExcludedFiles('permission-role');

            expect(excluded).to.not.include('data-access/index.ts');
            expect(excluded).to.include('permission-role.resolvers.ts');
        });

        it('[Spec-DataAccess-Pivot] data-access barrel of a pivot pass omits the resolvers export', () => {
            // Scenario: WHEN the pivot pass renders the barrel (isPivot)
            // THEN it does not re-export the resolvers a pivot never emits, and keeps the other three
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'permission');
                return render(TEMPLATE_DATA_ACCESS_INDEX, { ...buildTemplateData(schema), isPivot: true });
            });

            expect(out).to.not.include("from './permission.resolvers'");
            expect(out).to.include("export * from './permission.graphql';");
            expect(out).to.include("export * from './permission.list-config';");
            expect(out).to.include("export * from './permission.detail-config';");
        });

        it('[Spec-DataAccess-HandWritten] data-access barrel keeps the resolvers export when the YAML excludes the file to keep a hand-written one', () => {
            // Scenario: iam/account lists its resolvers in excludedFiles and keeps them by hand;
            // the barrel must keep re-exporting them
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'permission');
                return render(
                    TEMPLATE_DATA_ACCESS_INDEX,
                    buildTemplateData({
                        ...schema,
                        excludedFiles: ['src/app/domains/admin/apps/iam/permission/data-access/permission.resolvers.ts'],
                    }),
                );
            });

            expect(out).to.include("export * from './permission.resolvers';");
        });
    });
});
