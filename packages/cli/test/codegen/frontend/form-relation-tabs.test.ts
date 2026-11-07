/**
 * Relation sections inside form tabs (`widget.tab` on a
 * `grid-elements-manager` / `grid-select-multiple-elements` property).
 *
 * The contract under test:
 *  - the form component declares, per relation tab, a trigger and a panel that
 *    holds `<ng-content select="[auFormTab=<id>]" />`; both render only in
 *    `edit` mode, and the panel sits OUTSIDE the `<form>` (a button inside an
 *    embedded list must not submit it);
 *  - a relation-only tab owns no `<tab>HasErrors` computed;
 *  - the form opens on the first tab WITH fields, not on index 0;
 *  - the detail shell projects each relation card into the form tag with
 *    `auFormTab="<id>"`; a relation WITHOUT a relation tab stays below the
 *    form exactly as before;
 *  - `form-embed` ignores relation tabs entirely.
 *
 * Fixture `iam/relation-tabs`: tabs `contacts` (GEM), `detail` (fields),
 * `members` (GSME), in that order after `detailSort`. Non-regression uses
 * `iam/tab-scoped-emission` (tabs, GSME sharing a tab with fields),
 * `iam/tenant` (GEM, no tabs) and `iam/role-with-gsme` (GSME, no tabs).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type {
  ModuleDefinitionSchema,
  Property,
} from '../../../src/generator/domain/model.js';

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

const FEATURES = 'frontend/module/__module_name__/features/__module_name__';
const TEMPLATE_FORM = `${FEATURES}-form.component.ts.eta`;
const TEMPLATE_FORM_EMBED = `${FEATURES}-form-embed.component.ts.eta`;
const TEMPLATE_DETAIL = `${FEATURES}-detail.component.ts.eta`;

function buildTemplateData(
  schema: ModuleDefinitionSchema,
): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

function renderFixture(
  bc: string,
  module: string,
  template: string,
  mutate?: (schema: ModuleDefinitionSchema) => void,
): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    const schema = loadSchema(bc, module);
    mutate?.(schema);
    return render(template, buildTemplateData(schema));
  } finally {
    process.chdir(previous);
  }
}

/** Substring between the first `from` and the next `to` after it. */
function between(text: string, from: string, to: string): string {
  const start = text.indexOf(from);
  expect(start, `"${from}" must be present`).to.be.greaterThan(-1);
  const end = text.indexOf(to, start + from.length);
  expect(end, `"${to}" must follow "${from}"`).to.be.greaterThan(start);
  return text.slice(start, end);
}

describe('frontend codegen — relation sections in form tabs', () => {
  describe('form component (iam/relation-tabs)', () => {
    const out = renderFixture('iam', 'relation-tabs', TEMPLATE_FORM);

    it('declares a projection slot per relation tab inside that tab panel', () => {
      for (const id of ['contacts', 'members']) {
        const panel = between(
          out,
          `<div hlmTabsContent="${id}">`,
          '</div>',
        );
        expect(panel).to.contain(`<ng-content select="[auFormTab=${id}]" />`);
      }
    });

    it('renders every relation trigger and panel only in edit mode', () => {
      for (const id of ['contacts', 'members']) {
        const trigger = out.indexOf(`hlmTabsTrigger="${id}"`);
        const panel = out.indexOf(`hlmTabsContent="${id}"`);
        for (const at of [trigger, panel]) {
          expect(at, `${id} trigger/panel must be present`).to.be.greaterThan(
            -1,
          );
          const guard = out.lastIndexOf("@if (mode() === 'edit') {", at);
          // The nearest enclosing guard must open AFTER the previous panel
          // closed — i.e. it wraps this very element, not an earlier one.
          expect(guard, `${id} needs an edit-mode guard`).to.be.greaterThan(
            -1,
          );
          expect(out.slice(guard, at)).to.not.contain('</hlm-tabs-list>');
          expect(out.slice(guard, at)).to.not.contain('</form>');
        }
      }
    });

    it('keeps the field panel inside the <form> and the relation panels outside it', () => {
      const formOpen = out.indexOf('<form');
      const formClose = out.indexOf('</form>');
      const detailPanel = out.indexOf('hlmTabsContent="detail"');
      expect(formOpen).to.be.greaterThan(out.indexOf('</hlm-tabs-list>'));
      expect(detailPanel).to.be.within(formOpen, formClose);
      for (const id of ['contacts', 'members']) {
        expect(out.indexOf(`hlmTabsContent="${id}"`)).to.be.greaterThan(
          formClose,
        );
      }
    });

    it('emits no HasErrors computed, no error badge and no tab-error entry for a relation tab', () => {
      expect(out).to.contain('detailHasErrors = computed');
      expect(out).to.not.match(/contactsHasErrors|membersHasErrors/);
      expect(out).to.not.contain("['contacts'");
      expect(out).to.not.contain("['members'");
    });

    it('opens on the first tab that has fields, not on index 0', () => {
      expect(out).to.contain("activeTab = signal<string>('detail')");
    });

    it('keeps the tab order of detailSort for relation tabs and their i18n label keys', () => {
      const triggers = [...out.matchAll(/hlmTabsTrigger="(\w+)"/g)].map(
        (m) => m[1],
      );
      expect(triggers).to.deep.equal(['contacts', 'detail', 'members']);
      expect(out).to.contain("t('iam.relation-tabs.Contacts')");
      expect(out).to.contain("t('iam.relation-tabs.Members')");
    });
  });

  describe('form component with custom fields (relation tab first)', () => {
    const props: Property[] = [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      {
        name: 'title',
        nullable: true,
        type: 'varchar',
        widget: { detailSort: 2, tab: 'detail', type: 'input' } as never,
      },
      {
        name: 'contacts',
        nullable: true,
        relationship: {
          aggregateName: 'IamChild',
          avoidConstraint: false,
          field: '',
          modulePath: 'iam/child',
          type: 'one-to-many',
        },
        type: 'relationship',
        widget: {
          detailSort: 1,
          tab: 'contacts',
          type: 'grid-elements-manager',
        } as never,
      },
    ];
    const schema: ModuleDefinitionSchema = {
      aggregateName: 'IamCfSample',
      aggregateProperties: props,
      boundedContextName: 'iam',
      hasAuditing: false,
      hasCustomFields: true,
      hasOAuth: false,
      hasTenant: false,
      i18nStrategy: 'embedded',
      moduleName: 'cf-sample',
      moduleNames: 'cf-samples',
    };
    const out = render(TEMPLATE_FORM, buildTemplateData(schema));

    it('puts the custom-field capture form in the first tab WITH fields, never in a relation panel', () => {
      const detailPanel = between(
        out,
        '<div hlmTabsContent="detail">',
        '<div hlmTabsContent="contacts">',
      );
      expect(detailPanel).to.contain(
        'groups]="customFieldSectionGroups()"',
      );
      const contactsPanel = out.slice(
        out.indexOf('<div hlmTabsContent="contacts">'),
      );
      expect(
        contactsPanel.slice(0, contactsPanel.indexOf('</div>')),
      ).to.not.contain('au-custom-field-capture-form');
    });

    it('feeds the section groups errors into the first tab WITH fields', () => {
      const computedBody = between(
        out,
        'detailHasErrors = computed',
        'customFieldSectionGroups().some',
      );
      expect(computedBody).to.contain('this.signalForm.title()');
    });
  });

  describe('form-embed ignores relation tabs', () => {
    const out = renderFixture(
      'iam',
      'relation-tab-contact',
      TEMPLATE_FORM_EMBED,
      (schema) => {
        // Give the embedded child a relation tab next to a fields tab: the
        // embed has no shell, so the relation tab must vanish.
        const [name, parent] = [
          schema.aggregateProperties.find((p) => p.name === 'name')!,
          schema.aggregateProperties.find((p) => p.name === 'id')!,
        ];
        // Tabs are ignored in dialog mode: switch the child to view mode.
        schema.front = { ...schema.front, detailMode: 'view' };
        name.widget = { property: name, tab: 'general' } as never;
        parent.widget = undefined;
        schema.aggregateProperties.push({
          name: 'notes',
          nullable: true,
          relationship: {
            aggregateName: 'IamNote',
            avoidConstraint: false,
            field: '',
            modulePath: 'iam/note',
            type: 'one-to-many',
          },
          type: 'relationship',
          widget: {
            property: {} as Property,
            tab: 'notes',
            type: WidgetType.GRID_ELEMENTS_MANAGER,
          },
        } as Property);
      },
    );

    it('emits the fields tab and no relation tab, slot or HasErrors', () => {
      expect(out).to.contain('hlmTabsTrigger="general"');
      expect(out).to.not.contain('hlmTabsTrigger="notes"');
      expect(out).to.not.contain('auFormTab');
      expect(out).to.not.contain('notesHasErrors');
    });
  });

  describe('detail shell (iam/relation-tabs)', () => {
    const out = renderFixture('iam', 'relation-tabs', TEMPLATE_DETAIL);
    const formOpen = out.indexOf('<au-relation-tabs-form');
    const formClose = out.indexOf('</au-relation-tabs-form>');

    it('turns the form tag into an element with projected content', () => {
      expect(formOpen).to.be.greaterThan(-1);
      expect(formClose).to.be.greaterThan(formOpen);
    });

    it('projects the grid-elements-manager card into the form with auFormTab', () => {
      const projected = out.slice(formOpen, formClose);
      const wrapper = between(
        projected,
        'auFormTab="contacts"',
        '<au-relation-tab-contact-list',
      );
      expect(wrapper).to.not.contain('auFormTab="members"');
      expect(projected).to.contain('<au-relation-tab-contact-list');
      expect(projected).to.contain("field: 'relationTabsId'");
    });

    it('projects the grid-select-multiple-elements card into the form with auFormTab', () => {
      const projected = out.slice(formOpen, formClose);
      expect(projected).to.contain('auFormTab="members"');
      expect(projected).to.contain('<au-grid-select-multiple-elements');
    });

    it('renders no relation card below the form', () => {
      const below = out.slice(formClose);
      expect(below).to.not.contain('<au-relation-tab-contact-list');
      expect(below).to.not.contain('<au-grid-select-multiple-elements');
    });

    it('keeps the Save button bound to the form id', () => {
      expect(out).to.match(/form="relation-tabs-form"|form="[\w-]+"/);
    });
  });

  describe('non-regression: relations without a relation tab stay below the form', () => {
    it('a tabbed module whose GSME shares a tab with fields renders the card after the self-closing form tag, with the old section classes', () => {
      const out = renderFixture(
        'iam',
        'tab-scoped-emission',
        TEMPLATE_DETAIL,
      );
      expect(out).to.not.contain('</au-tab-scoped-emission-form>');
      expect(out).to.not.contain('auFormTab');
      const formTag = out.match(/<au-tab-scoped-emission-form[\s\S]*?\/>/);
      expect(formTag, 'self-closing form tag').to.not.equal(null);
      const below = out.slice(out.indexOf(formTag![0]) + formTag![0].length);
      expect(below).to.contain('<au-grid-select-multiple-elements');
      expect(below).to.contain('class="mt-4"');
    });

    it('an untabbed module renders the GEM card below the form with the old section classes', () => {
      const out = renderFixture('iam', 'tenant', TEMPLATE_DETAIL);
      expect(out).to.not.contain('auFormTab');
      expect(out).to.match(
        /@if \(mode\(\) === 'edit'\) \{\s+<section\s+class="mt-4"\s+hlmCard\s*>/,
      );
      expect(out).to.contain('<au-tag-list');
    });

    it('an untabbed module renders the GSME card below the form with the old section classes', () => {
      const out = renderFixture('iam', 'role-with-gsme', TEMPLATE_DETAIL);
      expect(out).to.not.contain('auFormTab');
      // Exact indentation: the section is emitted at the shell's own column.
      expect(out).to.contain(
        "\n        @if (mode() === 'edit') {\n          <section\n            class=\"mt-4\"\n            hlmCard\n          >",
      );
      expect(out).to.contain('<au-grid-select-multiple-elements');
    });
  });
});
