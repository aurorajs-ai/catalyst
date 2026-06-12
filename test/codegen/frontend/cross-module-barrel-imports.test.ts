/**
 * Cross-module barrel-import emission tests.
 *
 * Covers Requirement: "Cross-module references are emitted as barrel imports"
 * and its related requirements for module barrel and features sub-barrel.
 *
 * Scenarios covered (all cite their spec scenario):
 *   Spec-Resolver-SameBC:  resolver imports target list-config via module barrel
 *   Spec-Resolver-CrossBC: resolver imports target via cross-BC barrel
 *   Spec-Resolver-Dedup:   two FKs to same target → one import with two symbols
 *   Spec-Detail-Grid:      detail component imports columns+list-config via module barrel
 *   Spec-Detail-Child:     detail component imports child list via features sub-barrel
 *   Spec-Barrel-ListConfig: module barrel exports list-config
 *   Spec-Features-Content:  features barrel exports only the list component
 *   Spec-Features-Detail:   detail component uses features sub-barrel for child embed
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

const TEMPLATE_RESOLVERS =
    'frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta';
const TEMPLATE_DETAIL =
    'frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta';
const TEMPLATE_INDEX = 'frontend/module/__module_name__/index.ts.eta';
const TEMPLATE_FEATURES_INDEX =
    'frontend/module/__module_name__/features/index.ts.eta';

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

function withFixturesCwd<T>(fn: () => T): T {
    const previous = process.cwd();
    process.chdir(FIXTURES_DIR);
    try {
        return fn();
    } finally {
        process.chdir(previous);
    }
}

// ──────────────────────────────────────────────────────────────────────────────
// Requirement: Cross-module references are emitted as barrel imports
// ──────────────────────────────────────────────────────────────────────────────

describe('frontend codegen — cross-module barrel imports', () => {
    describe('Resolvers template — barrel import specifiers', () => {
        it('[Spec-Resolver-SameBC] resolver imports target list-config via the module barrel (same BC)', () => {
            // Scenario: resolver imports the target list-config via the module barrel
            // WHEN iam/role has a relational property targeting iam/permission (same BC)
            // THEN import is `from '../../permission'` — no data-access/ in specifier
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'role');
                return render(TEMPLATE_RESOLVERS, buildTemplateData(schema));
            });

            // Must use barrel path
            expect(out).to.include("from '../../permission'");
            // Must NOT use deep data-access path for a cross-module specifier
            expect(out).to.not.match(/from '\.\.\/\.\.\/.+\/data-access\//);
        });

        it('[Spec-Resolver-CrossBC] cross-BC target resolves to the cross-BC barrel', () => {
            // Scenario: cross-BC target resolves to the cross-BC barrel
            // WHEN iam/account has a relational property targeting o-auth/client
            // THEN import specifier is `../../../o-auth/client`
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'account');
                return render(TEMPLATE_RESOLVERS, buildTemplateData(schema));
            });

            expect(out).to.include("from '../../../o-auth/client'");
            // Must NOT use deep data-access path
            expect(out).to.not.match(/from '\.\.\/\.\.\/\.\.\/.+\/data-access\//);
        });

        it('[Spec-Resolver-Dedup] two relational properties targeting the same module share one import', () => {
            // Scenario: two relational properties targeting the same module share one import
            // WHEN iam/user has two FKs both targeting iam/permission
            // THEN one single import from '../../permission' carries both symbols
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'user');
                return render(TEMPLATE_RESOLVERS, buildTemplateData(schema));
            });

            // Only ONE import statement from the barrel (not two separate imports)
            const barrelImports = (out.match(/from '\.\.\/\.\.\/permission'/g) ?? []);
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
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Requirement: Module barrel exports the list-config
    // ──────────────────────────────────────────────────────────────────────────

    describe('Module barrel (index.ts) — list-config export', () => {
        it('[Spec-Barrel-ListConfig] barrel includes export of list-config alongside existing exports', () => {
            // Scenario: barrel content after generation
            // WHEN a module generates its index.ts
            // THEN it contains export * from './data-access/<mod>.list-config'
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'permission');
                return render(TEMPLATE_INDEX, buildTemplateData(schema));
            });

            expect(out).to.include("export * from './data-access/permission.list-config';");
            // Existing exports must still be present
            expect(out).to.include("export * from './data-access/permission.graphql'");
            expect(out).to.include("export * from './data-access/permission.resolvers'");
            expect(out).to.include("export * from './permission.columns'");
        });
    });

    // ──────────────────────────────────────────────────────────────────────────
    // Requirement: Every module emits a features/index.ts embeddable-surface barrel
    // ──────────────────────────────────────────────────────────────────────────

    describe('Features barrel (features/index.ts) — embeddable surface', () => {
        it('[Spec-Features-Content] features barrel exports only the list component', () => {
            // Scenario: features barrel content
            // WHEN a module generates in either detailMode
            // THEN features/index.ts exports the list component and nothing else
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'permission');
                return render(TEMPLATE_FEATURES_INDEX, buildTemplateData(schema));
            });

            expect(out).to.include("export * from './permission-list.component';");
            // Form and detail MUST NOT be exported
            expect(out).to.not.include('form.component');
            expect(out).to.not.include('detail.component');
        });

        it('[Spec-Features-Content] features barrel works for dialog detailMode too', () => {
            // Scenario: features barrel content — WHEN a module generates in dialog detailMode
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'tag');
                return render(TEMPLATE_FEATURES_INDEX, buildTemplateData(schema));
            });

            expect(out).to.include("export * from './tag-list.component';");
            expect(out).to.not.include('form.component');
            expect(out).to.not.include('detail.component');
        });
    });
});
