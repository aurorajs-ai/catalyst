/**
 * Embed surface emission tests.
 *
 * Sticky (pinned) cells of `au-data-table` paint an opaque background driven
 * by its `surface` input ('background' | 'card' | 'popover' | 'muted',
 * default 'background'). A list embedded inside a detail card must paint
 * `bg-card`, otherwise its sticky actions/select columns show a darker
 * rectangle over the card.
 *
 * Contract:
 *   Spec-Surface-List-Input:    embeddable list declares a `surface` input
 *   Spec-Surface-List-Binding:  embeddable list forwards `[surface]="surface()"` to au-data-table
 *   Spec-Surface-List-NoEmbed:  non-embeddable list emits NO surface plumbing
 *   Spec-Surface-Detail-Card:   detail shell passes surface="card" to the embedded child list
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

const TEMPLATE_LIST =
    'frontend/module/__module_name__/features/__module_name__-list.component.ts.eta';
const TEMPLATE_DETAIL =
    'frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta';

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

describe('frontend codegen — embed surface', () => {
    describe('List component — surface input (embedSupport: true)', () => {
        it('[Spec-Surface-List-Input] embeddable list declares the surface input with background default', () => {
            // Scenario: WHEN iam/tag (embedSupport: true) generates its list component
            // THEN it declares a surface input typed to the au-data-table union
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'tag');
                return render(TEMPLATE_LIST, buildTemplateData(schema));
            });

            expect(out).to.include(
                "readonly surface = input<'background' | 'card' | 'popover' | 'muted'>('background');",
            );
        });

        it('[Spec-Surface-List-Binding] embeddable list forwards surface to au-data-table', () => {
            // Scenario: WHEN iam/tag (embedSupport: true) generates its list component
            // THEN the <au-data-table> element carries [surface]="surface()"
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'tag');
                return render(TEMPLATE_LIST, buildTemplateData(schema));
            });

            expect(out).to.include('[surface]="surface()"');
        });

        it('[Spec-Surface-List-NoEmbed] non-embeddable list emits no surface plumbing', () => {
            // Scenario: WHEN iam/permission (no embedSupport) generates its list component
            // THEN neither the input nor the binding appear
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'permission');
                return render(TEMPLATE_LIST, buildTemplateData(schema));
            });

            expect(out).to.not.include('readonly surface = input');
            expect(out).to.not.include('[surface]=');
        });
    });

    describe('Detail component — embedded child list surface', () => {
        it('[Spec-Surface-Detail-Card] detail shell passes surface="card" to the embedded child list', () => {
            // Scenario: WHEN iam/tenant embeds iam/tag via grid-elements-manager
            // THEN the emitted <au-tag-list> element carries surface="card"
            // (the child list sits inside a <section hlmCard>)
            const out = withFixturesCwd(() => {
                const schema = loadSchema('iam', 'tenant');
                return render(TEMPLATE_DETAIL, buildTemplateData(schema));
            });

            expect(out).to.match(/<au-tag-list\n(.*\n)*?.*surface="card"/);
            expect(out).to.include('mode="embed"');
        });
    });
});
