/**
 * Embed-mode relation options.
 *
 * A list rendered with `mode="embed"` has no route resolver, so `dataResolved`
 * is null and every synchronous relation's `<rel>Options` signal would stay
 * empty — the embedded form's select opens with no rows. The list therefore
 * loads them itself on init, with the SAME `queryGet` shape the resolver uses.
 * Async relations already self-load through `useAsyncSearchList`.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const TEMPLATE_LIST = 'frontend/module/__module_name__/features/__module_name__-list.component.ts.eta';
const TEMPLATE_FORM_EMBED = 'frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta';

function renderList(
  moduleName: string,
  override?: (schema: ModuleDefinitionSchema) => ModuleDefinitionSchema,
): string {
  return renderTemplate(TEMPLATE_LIST, moduleName, override);
}

function renderTemplate(
  template: string,
  moduleName: string,
  override?: (schema: ModuleDefinitionSchema) => ModuleDefinitionSchema,
): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    const loaded = loadSchema('iam', moduleName);
    const schema = override ? override(loaded) : loaded;
    return render(template, {
      gender: GENDER,
      genderKey: 'M',
      isI18n: hasI18nProperties(schema.aggregateProperties),
      propertyType: PROPERTY_TYPE,
      relationshipType: RELATIONSHIP_TYPE,
      schema,
      widgetType: WidgetType,
    });
  } finally {
    process.chdir(previous);
  }
}

function ngOnInitBody(out: string): string {
  const match = out.match(/ngOnInit\(\): void \{[\s\S]*?\n {2}\}\n/);
  expect(match, 'ngOnInit must be present').to.not.be.null;
  return match![0];
}

function embedElement(out: string, moduleKebab: string): string {
  const match = out.match(new RegExp(`<au-${moduleKebab}-form-embed[\\s\\S]*?/>`));
  expect(match, 'embed form element must be present').to.not.be.null;
  return match![0];
}

const asAsync = (schema: ModuleDefinitionSchema): ModuleDefinitionSchema => ({
  ...schema,
  aggregateProperties: schema.aggregateProperties.map((p) =>
    p.widget ? { ...p, widget: { ...p.widget, type: WidgetType.ASYNC_SEARCH_SELECT } } : p,
  ),
});

describe('frontend codegen — embed-mode relation options', () => {
  it('embeddable dialog list with a sync relation loads <rel>Options in embed mode', () => {
    // embed-parent-fk-widget: embedSupport + dialog + search-select (sync) on roleId
    // (permissionId is the parent FK, covered by the dedicated describe below)
    const out = renderList('embed-parent-fk-widget');
    const init = ngOnInitBody(out);

    expect(init).to.include("this.mode() === 'embed'");
    expect(init).to.include('runInInjectionContext(this.injector');
    expect(init).to.include('queryGet(');
    expect(out).to.include('private readonly injector = inject(Injector);');
    expect(init).to.include('ROLE_LIST_CONFIG.queryGet');
    expect(init).to.include('ROLE_LIST_CONFIG.getKey');
    expect(init).to.include('order: buildSortOrder([])');
    expect(init).to.include('this.roleOptions.set(');
    expect(out).to.match(/import \{[^}]*\bbuildSortOrder\b[^}]*\} from '@aurora'/);
    expect(out).to.match(/import \{[^}]*\bqueryGet\b[^}]*\} from '@aurora'/);
    // Sub-barrel, never the root barrel: the root re-exports features/ and closes a cycle
    // when the target detail embeds this list (NG0919).
    expect(out).to.match(/import \{ ROLE_LIST_CONFIG \} from '\.\.\/\.\.\/role\/data-access'/);
    expect(out).to.not.match(/ROLE_LIST_CONFIG \} from '\.\.\/\.\.\/role'/);
  });

  it('embeddable list without relations emits no option loading', () => {
    const out = renderList('tag', (schema) => ({
      ...schema,
      aggregateProperties: schema.aggregateProperties.map((p) => ({ ...p, relationship: undefined, widget: undefined })),
    }));

    expect(ngOnInitBody(out)).to.not.include('queryGet');
    expect(out).to.not.include('buildSortOrder');
    expect(out).to.not.match(/runInInjectionContext\(this\.injector, \(\) =>\s*queryGet/);
    expect(out).to.not.match(/import \{[^}]*\bqueryGet\b[^}]*\} from '@aurora'/);
  });

  it('embeddable list with only async relations emits no queryGet loading', () => {
    const out = renderList('embed-parent-fk-widget', asAsync);

    expect(out).to.include('useAsyncSearchList');
    expect(ngOnInitBody(out)).to.not.include('queryGet');
    expect(out).to.not.match(/import \{[^}]*\bqueryGet\b[^}]*\} from '@aurora'/);
  });

  describe('embed form element bindings', () => {
    it('forwards a sync relation options signal to the embed form', () => {
      const el = embedElement(renderList('embed-parent-fk-widget'), 'embed-parent-fk-widget');

      expect(el).to.include('[roleOptions]="roleOptions()"');
    });

    it('forwards the async search bindings to the embed form', () => {
      const el = embedElement(renderList('embed-parent-fk-widget', asAsync), 'embed-parent-fk-widget');

      expect(el).to.include('[roleOptions]="role.options()"');
      expect(el).to.include('[roleLoading]="role.loading()"');
      expect(el).to.include('(roleSearch)="role.onSearch($event)"');
      expect(el).to.include('(roleLoadMore)="role.onLoadMore()"');
    });
  });

  describe('embed parent FK (first many-to-one) is never bound nor loaded', () => {
    const MOD = 'embed-parent-fk-widget';

    it('binds the non-FK sync relation and not the parent FK in the embed element', () => {
      const el = embedElement(renderList(MOD), MOD);

      expect(el).to.include('[roleOptions]="roleOptions()"');
      expect(el).to.not.include('permissionOptions');
    });

    it('binds the non-FK async relation and not the parent FK in the embed element', () => {
      const el = embedElement(renderList(MOD, asAsync), MOD);

      expect(el).to.include('[roleOptions]="role.options()"');
      expect(el).to.include('(roleLoadMore)="role.onLoadMore()"');
      expect(el).to.not.match(/permission(Options|Loading|Search|LoadMore)/);
    });

    it('loads only the non-FK relation options in ngOnInit', () => {
      const out = renderList(MOD);
      const init = ngOnInitBody(out);

      expect(init).to.include('this.roleOptions.set(');
      expect(init).to.not.include('permissionOptions');
      expect(init).to.not.include('PERMISSION_LIST_CONFIG');
      // The import now exists for the parent FK column's relation filter source (standalone
      // mode filters by it); the option loader above still never uses it.
      expect(out).to.match(/import \{ PERMISSION_LIST_CONFIG \} from '\.\.\/\.\.\/permission\/data-access'/);
      expect(out).to.not.match(/PERMISSION_LIST_CONFIG \} from '\.\.\/\.\.\/permission'/);
      expect(out).to.include('useRelationFilterSource<IamPermission>');
    });

    it('keeps binding every relation in the non-embed form element and the standalone path', () => {
      const out = renderList(MOD);
      const standalone = out.match(/<au-embed-parent-fk-widget-form\n[\s\S]*?\/>/);

      expect(standalone, 'standalone form element must be present').to.not.be.null;
      expect(standalone![0]).to.include('[permissionOptions]="permissionOptions()"');
      expect(standalone![0]).to.include('[roleOptions]="roleOptions()"');
    });

    it('every option binding of the embed element is an input the form-embed declares', () => {
      const formEmbed = renderTemplate(TEMPLATE_FORM_EMBED, MOD);
      const bound = [...embedElement(renderList(MOD), MOD).matchAll(/\[(\w+Options)\]=/g)].map((m) => m[1]);

      expect(bound).to.not.be.empty;
      for (const name of bound) {
        expect(formEmbed, `${name} must be an input of the form-embed`).to.match(
          new RegExp(`${name} = input`),
        );
      }
    });
  });
});
