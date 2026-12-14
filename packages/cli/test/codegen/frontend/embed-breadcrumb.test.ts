/**
 * Embed breadcrumb emission tests.
 *
 * `useBreadcrumbs` writes a shared service (last writer wins) and clears it on
 * destroy, so an embedded list must never call it: it would overwrite the
 * parent page's breadcrumb. `mode` is bound only after construction, so the
 * call of an embed-capable list lives in `ngOnInit`, standalone branch only.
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

function renderList(bc: string, mod: string): string {
    const previous = process.cwd();
    process.chdir(FIXTURES_DIR);
    try {
        return render(TEMPLATE_LIST, buildTemplateData(loadSchema(bc, mod)));
    } finally {
        process.chdir(previous);
    }
}

/** Body of `ngOnInit`, from its signature to the closing `  }` at method indentation. */
function ngOnInitBody(out: string): string {
    const match = out.match(/ngOnInit\(\): void \{\n([\s\S]*?)\n {2}\}\n/);
    expect(match, 'ngOnInit not emitted').to.not.equal(null);
    return match![1];
}

describe('frontend codegen — list breadcrumb under embed', () => {
    it('embed-capable list has no field-initializer useBreadcrumbs', () => {
        const out = renderList('iam', 'tag');

        expect(out).to.not.match(/private readonly breadcrumb = useBreadcrumbs/);
    });

    it('embed-capable list calls useBreadcrumbs only in the standalone branch of ngOnInit', () => {
        const out = renderList('iam', 'tag');
        const body = ngOnInitBody(out);

        expect(out.match(/useBreadcrumbs\(/g)).to.have.lengthOf(1);
        expect(body).to.match(/if \(this\.mode\(\) === 'embed'\) \{[\s\S]*?\n {4}\} else \{[\s\S]*useBreadcrumbs\(/);
        const embedBranch = body.slice(0, body.indexOf('} else {'));
        expect(embedBranch).to.not.include('useBreadcrumbs');
    });

    it('embed-capable list still registers the module breadcrumb for the standalone path', () => {
        const out = renderList('iam', 'tag');

        expect(out).to.match(
            /runInInjectionContext\(this\.injector, \(\) =>\s*useBreadcrumbs\(\[\{ translation: 'navigation\.Tags' \}\]\),?\s*\)/,
        );
        expect(out).to.match(/private readonly injector = inject\(Injector\);/);
        expect(out.match(/\bInjector\b[^;]*from '@angular\/core'|import \{[^}]*\bInjector\b[^}]*\} from '@angular\/core'/g)).to.have.lengthOf(1);
        expect(out).to.match(/import \{[^}]*\brunInInjectionContext\b[^}]*\} from '@angular\/core'/);
    });

    it('non-embeddable list keeps the field-initializer useBreadcrumbs', () => {
        const out = renderList('iam', 'permission');

        expect(out).to.include(
            "private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Permissions' }]);",
        );
        expect(out).to.not.include('ngOnInit');
        expect(out).to.not.include('runInInjectionContext');
    });
});
