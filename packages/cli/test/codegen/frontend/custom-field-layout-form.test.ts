/**
 * Frontend codegen — runtime group-tab layout for `hasCustomFields` forms
 * (add-custom-field-layout change; design.md D1-D6; spec
 * `custom-field-value-frontend`).
 *
 * Group-tabs exist only in the standalone view-mode form (design D2):
 * `hasCustomFields && detailMode !== 'dialog' && !embed`. This file renders
 * the form, form-embed, `form-body.eta` (via the form templates that include
 * it) and `view-frame.eta` for a `hasCustomFields` module across the four
 * cases the design distinguishes:
 *
 *  - view, no YAML tabs (D3): the static field grid is emitted ONCE inside
 *    an `<ng-template>` and rendered through `NgTemplateOutlet` in both
 *    runtime branches; a `main` trigger plus one trigger per group-tab; a
 *    flat card when the catalog resolves no group-tab.
 *  - view, YAML tabs (D4): group-tab triggers/panels appended after the
 *    YAML ones; the capture form (non-tab groups) lives inside the FIRST
 *    YAML panel.
 *  - dialog: group-tabs never apply — unchanged sibling capture-form
 *    placement, fed every ordered group.
 *  - form-embed: same as dialog, regardless of the child module's own
 *    `detailMode`.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const FEATURES = `${TEMPLATES_DIR}/frontend/module/__module_name__/features`;
const FORM_TEMPLATE = `${FEATURES}/__module_name__-form.component.ts.eta`;
const FORM_EMBED_TEMPLATE = `${FEATURES}/__module_name__-form-embed.component.ts.eta`;
const VIEW_FRAME_TEMPLATE = `${TEMPLATES_DIR}/partials/form/view-frame.eta`;

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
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

const BASE_PROPERTIES: Property[] = [
  { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
  { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
];

// view mode (default), no YAML tabs — design D3.
const VIEW_NO_TABS_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLayoutSample',
  aggregateProperties: BASE_PROPERTIES,
  boundedContextName: 'iam',
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'layout-sample',
  moduleNames: 'layout-samples',
};

// view mode, YAML tabs — design D4.
const VIEW_YAML_TABS_SCHEMA: ModuleDefinitionSchema = {
  ...VIEW_NO_TABS_SCHEMA,
  aggregateProperties: [
    ...BASE_PROPERTIES,
    { maxLength: 64, name: 'title', nullable: true, type: 'varchar', widget: { tab: 'general', type: 'input' } as never },
    { maxLength: 64, name: 'summary', nullable: true, type: 'varchar', widget: { tab: 'details', type: 'input' } as never },
  ],
};

// dialog mode — group-tabs never apply (D2).
const DIALOG_SCHEMA: ModuleDefinitionSchema = {
  ...VIEW_NO_TABS_SCHEMA,
  front: { detailMode: 'dialog' },
};

// form-embed requires a many-to-one relationship (the parent FK) or the
// template throws at render time (SPEC-15). Left in view mode on purpose —
// design D2 says the embed follows the same "no group-tabs" rule EVEN WHEN
// the child module's own detailMode is view.
const EMBED_SCHEMA: ModuleDefinitionSchema = {
  ...VIEW_NO_TABS_SCHEMA,
  aggregateProperties: [
    ...BASE_PROPERTIES,
    {
      name: 'parentId',
      nullable: false,
      relationship: { aggregateName: 'IamLayoutSampleParent', avoidConstraint: false, field: 'parent', modulePath: 'iam/layout-sample-parent', type: 'many-to-one' },
      type: 'id',
    },
  ],
};

describe('frontend codegen — custom-field runtime group-tab layout (add-custom-field-layout)', () => {
  describe('view, no YAML tabs (design D3)', () => {
    const rendered = render(FORM_TEMPLATE, buildTemplateData(VIEW_NO_TABS_SCHEMA));

    it('emits the static field grid ONCE inside an ng-template, rendered via NgTemplateOutlet in both branches', () => {
      expect(rendered).to.contain('<ng-template #staticFields>');
      const outletCount = (rendered.match(/\*ngTemplateOutlet="staticFields"/g) ?? []).length;
      expect(outletCount).to.equal(2);
      expect(rendered).to.contain('NgTemplateOutlet');
    });

    it('gates on customFieldTabGroups().length with a tabbed and a flat branch', () => {
      expect(rendered).to.match(/@if\s*\(\s*customFieldTabGroups\(\)\.length\s*>\s*0\s*\)\s*\{/);
      expect(rendered).to.contain('} @else {');
    });

    it('the tabbed branch: first trigger "main" labelled with the module singular key', () => {
      expect(rendered).to.match(/<button hlmTabsTrigger="main" type="button">/);
      expect(rendered).to.contain("t('iam.layout-sample.LayoutSample')");
    });

    it('one trigger and panel per group-tab with label, <img> icon and ! marker', () => {
      expect(rendered).to.match(/@for\s*\(\s*group of customFieldTabGroups\(\); track group\.groupId\s*\)\s*\{/);
      expect(rendered).to.contain('[hlmTabsTrigger]="group.groupId"');
      expect(rendered).to.match(/<img[^>]*\[src\]="group\.icon"/);
      expect(rendered).to.contain('{{ group.label }}');
      expect(rendered).to.contain('customFieldGroupTabIdsWithErrors().has(group.groupId)');
      expect(rendered).to.contain('[hlmTabsContent]="group.groupId"');
    });

    it('each group-tab panel feeds the capture form its own group only, without the section header', () => {
      const panelIndex = rendered.indexOf('[hlmTabsContent]="group.groupId"');
      const captureIndex = rendered.indexOf('<au-custom-field-capture-form', panelIndex);
      const panel = rendered.slice(captureIndex, rendered.indexOf('/>', captureIndex));
      expect(panelIndex).to.be.greaterThan(-1);
      expect(captureIndex).to.be.greaterThan(panelIndex);
      expect(panel).to.contain('[groups]="[group]"');
      expect(panel).to.contain('[showGroupHeader]="false"');
    });

    it('the flat branch: one card with the ModulePascalDetails header and the width helper class', () => {
      expect(rendered).to.contain("t('iam.layout-sample.LayoutSampleDetails')");
      expect(rendered).to.contain("t('iam.layout-sample.LayoutSampleDetailsDescription')");
      // 2 static fields (BASE_PROPERTIES minus id) -> getViewCardWidthClass(<=5) -> max-w-lg
      expect(rendered).to.contain('max-w-lg');
    });

    it('the capture form renders inside <form> with customFieldSectionGroups()', () => {
      expect(rendered).to.contain('[groups]="customFieldSectionGroups()"');
      const formOpenIndex = rendered.indexOf(`id="${'layout-sample-form'}"`);
      const formCloseIndex = rendered.lastIndexOf('</form>');
      const captureIndex = rendered.indexOf('[groups]="customFieldSectionGroups()"');
      expect(formOpenIndex).to.be.greaterThan(-1);
      expect(formCloseIndex).to.be.greaterThan(-1);
      expect(captureIndex).to.be.greaterThan(formOpenIndex);
      expect(captureIndex).to.be.lessThan(formCloseIndex);
    });

    it('declares activeTab, and mainHasErrors includes the section groups', () => {
      expect(rendered).to.match(/readonly activeTab = signal<string>\('main'\);/);
      const match = rendered.match(/mainHasErrors = computed<boolean>\(\(\) => \{[\s\S]*?\n {2}\}\);/);
      expect(match, 'mainHasErrors computed must be present').to.not.equal(null);
      expect(match![0]).to.match(/customFieldSectionGroups\(\)/);
      expect(match![0]).to.match(/customFieldGroupHasErrors\(/);
    });

    it('findFirstTabWithErrors() checks main first, then group-tabs', () => {
      const match = rendered.match(/findFirstTabWithErrors\(\): string \| null \{[\s\S]*?\n {2}\}/);
      expect(match, 'findFirstTabWithErrors must be present').to.not.equal(null);
      const body = match![0];
      const mainIndex = body.indexOf("'main'");
      const groupTabIndex = body.indexOf('customFieldTabGroups()');
      expect(mainIndex).to.be.greaterThan(-1);
      expect(groupTabIndex).to.be.greaterThan(-1);
      expect(mainIndex).to.be.lessThan(groupTabIndex);
    });

    it('imports HlmTabsImports', () => {
      expect(rendered).to.contain('HlmTabsImports');
    });

    // HlmTabs only exposes `tabActivated`; `(tabChange)` compiles as a DOM
    // event and fails the Angular build (the typecheck harness cannot see it).
    it('binds the tab container to tabActivated, never tabChange', () => {
      expect(rendered).to.contain('(tabActivated)="activeTab.set($event)"');
      expect(rendered).to.not.contain('(tabChange)');
    });

    it('splits groups by isTab: tab groups keep isTab, section groups drop it', () => {
      expect(rendered).to.match(
        /customFieldTabGroups = computed\(\(\) =>\s*this\.customFieldGroups\(\)\.filter\(\(group\) => group\.isTab === true\)/,
      );
      expect(rendered).to.match(
        /customFieldSectionGroups = computed\(\(\) =>\s*this\.customFieldGroups\(\)\.filter\(\(group\) => !group\.isTab\)/,
      );
    });

    it('orders groups through the lib — no "sort ?? Infinity" left', () => {
      expect(rendered).to.contain('orderCustomFieldGroups(');
      expect(rendered).to.not.contain('sort ?? Infinity');
    });

    it('typechecks with zero diagnostics', () => {
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/layout-sample-form.component.ts',
        schema: {
          aggregateName: VIEW_NO_TABS_SCHEMA.aggregateName,
          aggregateProperties: VIEW_NO_TABS_SCHEMA.aggregateProperties,
          boundedContextName: VIEW_NO_TABS_SCHEMA.boundedContextName,
          hasCustomFields: true,
          i18nStrategy: 'embedded',
          moduleName: VIEW_NO_TABS_SCHEMA.moduleName,
        },
        source: rendered,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('view, YAML tabs (design D4)', () => {
    const rendered = render(FORM_TEMPLATE, buildTemplateData(VIEW_YAML_TABS_SCHEMA));

    it('appends group-tab triggers after the YAML triggers', () => {
      const lastYamlTrigger = rendered.lastIndexOf('hlmTabsTrigger="details"');
      const groupTabFor = rendered.indexOf('@for (group of customFieldTabGroups(); track group.groupId)');
      expect(lastYamlTrigger).to.be.greaterThan(-1);
      expect(groupTabFor).to.be.greaterThan(-1);
      expect(groupTabFor).to.be.greaterThan(lastYamlTrigger);
    });

    it('appends group-tab panels after the last YAML panel, each fed its own group', () => {
      const lastYamlPanel = rendered.lastIndexOf('hlmTabsContent="details"');
      const groupTabPanel = rendered.indexOf('[hlmTabsContent]="group.groupId"');
      expect(lastYamlPanel).to.be.greaterThan(-1);
      expect(groupTabPanel).to.be.greaterThan(lastYamlPanel);
      expect(rendered.slice(groupTabPanel)).to.contain('[groups]="[group]"');
    });

    it('section groups render inside the first YAML panel; no capture form outside a panel', () => {
      const firstPanelIndex = rendered.indexOf('hlmTabsContent="general"');
      const secondPanelIndex = rendered.indexOf('hlmTabsContent="details"');
      const captureIndex = rendered.indexOf('[groups]="customFieldSectionGroups()"');
      expect(firstPanelIndex).to.be.greaterThan(-1);
      expect(secondPanelIndex).to.be.greaterThan(-1);
      expect(captureIndex).to.be.greaterThan(firstPanelIndex);
      expect(captureIndex).to.be.lessThan(secondPanelIndex);

      // the OLD post-form-body sibling placement is gone: the capture form
      // must be BEFORE the form's closing tag, not after it.
      const formCloseIndex = rendered.lastIndexOf('</form>');
      expect(captureIndex).to.be.lessThan(formCloseIndex);
    });

    it("the first tab's HasErrors computed includes the section groups", () => {
      const match = rendered.match(/generalHasErrors = computed<boolean>\(\(\) => \{[\s\S]*?\n {2}\}\);/);
      expect(match, 'generalHasErrors computed must be present').to.not.equal(null);
      expect(match![0]).to.match(/customFieldSectionGroups\(\)/);
    });

    it("the second (non-first) tab's HasErrors computed does NOT include the section groups", () => {
      const match = rendered.match(/detailsHasErrors = computed<boolean>\(\(\) => \{[\s\S]*?\n {2}\}\);/);
      expect(match, 'detailsHasErrors computed must be present').to.not.equal(null);
      expect(match![0]).to.not.match(/customFieldSectionGroups\(\)/);
    });

    it('findFirstTabWithErrors() reaches group-tabs', () => {
      const match = rendered.match(/findFirstTabWithErrors\(\): string \| null \{[\s\S]*?\n {2}\}/);
      expect(match, 'findFirstTabWithErrors must be present').to.not.equal(null);
      expect(match![0]).to.contain('customFieldTabGroups()');
    });

    it('binds the tab container to tabActivated, never tabChange', () => {
      expect(rendered).to.contain('(tabActivated)="activeTab.set($event)"');
      expect(rendered).to.not.contain('(tabChange)');
    });

    it('orders groups through the lib — no "sort ?? Infinity" left', () => {
      expect(rendered).to.contain('orderCustomFieldGroups(');
      expect(rendered).to.not.contain('sort ?? Infinity');
    });

    it('typechecks with zero diagnostics', () => {
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/layout-sample-form.component.ts',
        schema: {
          aggregateName: VIEW_YAML_TABS_SCHEMA.aggregateName,
          aggregateProperties: VIEW_YAML_TABS_SCHEMA.aggregateProperties,
          boundedContextName: VIEW_YAML_TABS_SCHEMA.boundedContextName,
          hasCustomFields: true,
          i18nStrategy: 'embedded',
          moduleName: VIEW_YAML_TABS_SCHEMA.moduleName,
        },
        source: rendered,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('dialog', () => {
    const rendered = render(FORM_TEMPLATE, buildTemplateData(DIALOG_SCHEMA));

    it('no tabs, no HlmTabsImports', () => {
      expect(rendered).to.not.contain('HlmTabsImports');
      expect(rendered).to.not.contain('customFieldTabGroups');
      expect(rendered).to.not.contain('<ng-template #staticFields>');
    });

    it('one capture form after form-body, fed with every ordered group', () => {
      expect(rendered).to.contain('[groups]="customFieldGroups()"');
      const formCloseIndex = rendered.indexOf('</form>');
      const captureIndex = rendered.indexOf('<au-custom-field-capture-form');
      expect(formCloseIndex).to.be.greaterThan(-1);
      expect(captureIndex).to.be.greaterThan(formCloseIndex);
    });

    it('orders groups through the lib — no "sort ?? Infinity" left', () => {
      expect(rendered).to.contain('orderCustomFieldGroups(');
      expect(rendered).to.not.contain('sort ?? Infinity');
    });

    it('typechecks with zero diagnostics', () => {
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/layout-sample-form.component.ts',
        schema: {
          aggregateName: DIALOG_SCHEMA.aggregateName,
          aggregateProperties: DIALOG_SCHEMA.aggregateProperties,
          boundedContextName: DIALOG_SCHEMA.boundedContextName,
          hasCustomFields: true,
          i18nStrategy: 'embedded',
          moduleName: DIALOG_SCHEMA.moduleName,
        },
        source: rendered,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('form-embed', () => {
    const rendered = render(FORM_EMBED_TEMPLATE, buildTemplateData(EMBED_SCHEMA));

    it('no tabs, no HlmTabsImports, whatever the child detailMode', () => {
      expect(rendered).to.not.contain('HlmTabsImports');
      expect(rendered).to.not.contain('customFieldTabGroups');
      expect(rendered).to.not.contain('<ng-template #staticFields>');
    });

    it('one capture form after form-body, fed with every ordered group', () => {
      expect(rendered).to.contain('[groups]="customFieldGroups()"');
      const formCloseIndex = rendered.indexOf('</form>');
      const captureIndex = rendered.indexOf('<au-custom-field-capture-form');
      expect(formCloseIndex).to.be.greaterThan(-1);
      expect(captureIndex).to.be.greaterThan(formCloseIndex);
    });

    it('orders groups through the lib — no "sort ?? Infinity" left', () => {
      expect(rendered).to.contain('orderCustomFieldGroups(');
      expect(rendered).to.not.contain('sort ?? Infinity');
    });

    it('typechecks with zero diagnostics', () => {
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/layout-sample-form-embed.component.ts',
        schema: {
          aggregateName: EMBED_SCHEMA.aggregateName,
          aggregateProperties: EMBED_SCHEMA.aggregateProperties,
          boundedContextName: EMBED_SCHEMA.boundedContextName,
          hasCustomFields: true,
          i18nStrategy: 'embedded',
          moduleName: EMBED_SCHEMA.moduleName,
        },
        source: rendered,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('view-frame.eta', () => {
    it('emits no outer <section hlmCard> for a hasCustomFields module', () => {
      const rendered = render(VIEW_FRAME_TEMPLATE, buildTemplateData(VIEW_NO_TABS_SCHEMA));
      expect(rendered).to.not.contain('hlmCard');
      // the form tag itself must still be emitted, only its wrapper goes
      expect(rendered).to.match(/<au-layout-sample-form\s+#form/);
    });

    it('still emits its outer card for a module without hasCustomFields', () => {
      const plainSchema: ModuleDefinitionSchema = { ...VIEW_NO_TABS_SCHEMA, hasCustomFields: false };
      const rendered = render(VIEW_FRAME_TEMPLATE, buildTemplateData(plainSchema));
      expect(rendered).to.contain('hlmCard');
    });
  });
});
