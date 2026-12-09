/**
 * The page header of the generated list and detail screens carries no help action
 * (improve-manual-help-navigation, D7): the site header holds the only help action and opens the
 * chapter of the current screen, so a generated screen neither injects the manual services nor
 * imports the help icon for it.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const FEATURES = `${getTemplatesDir()}/frontend/module/__module_name__/features`;
const TEMPLATE_LIST = `${FEATURES}/__module_name__-list.component.ts.eta`;
const TEMPLATE_DETAIL = `${FEATURES}/__module_name__-detail.component.ts.eta`;

const PLAIN_SCHEMA = {
  aggregateName: 'IamPermissionGroup',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    { maxLength: 64, name: 'code', nullable: true, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  front: { detailMode: 'view', outlineIcon: 'lucideKey' },
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'permission-group',
  moduleNames: 'permission-groups',
} as unknown as ModuleDefinitionSchema;

const TABBED_SCHEMA = {
  ...PLAIN_SCHEMA,
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      maxLength: 128,
      name: 'name',
      nullable: false,
      type: 'varchar',
      widget: { tab: 'general', type: 'input' },
    },
    {
      maxLength: 64,
      name: 'code',
      nullable: true,
      type: 'varchar',
      widget: { tab: 'extra', type: 'input' },
    },
  ],
} as unknown as ModuleDefinitionSchema;

const EMBED_SCHEMA = {
  ...PLAIN_SCHEMA,
  front: { ...PLAIN_SCHEMA.front, embedSupport: true },
} as unknown as ModuleDefinitionSchema;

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

function expectNoHelpAction(out: string): void {
  expect(out).not.to.include('openHelp(');
  expect(out).not.to.include('helpChapterId');
  expect(out).not.to.include('manualHelp');
  expect(out).not.to.include('chapterForRoute');
  expect(out).not.to.include('lucideCircleHelp');
  expect(out).not.to.match(/\bManualHelpService\b|\bManualService\b/);
  expect(out).not.to.match(/data-tour="[^"]*\.help"/);
  // The icon button was the only user of the tooltip and the global `Help` key in these frames.
  expect(out).not.to.include(`t('Help')`);
}

describe('frontend codegen — no help action in the page header', () => {
  it('list (standalone): the header carries no help action', () => {
    expectNoHelpAction(render(TEMPLATE_LIST, buildTemplateData(PLAIN_SCHEMA)));
  });

  it('list (embed support): the standalone-only header carries no help action', () => {
    const out = render(TEMPLATE_LIST, buildTemplateData(EMBED_SCHEMA));
    expect(out).to.include("@if (mode() === 'standalone')");
    expectNoHelpAction(out);
  });

  it('detail (plain frame): the header carries no help action', () => {
    expectNoHelpAction(render(TEMPLATE_DETAIL, buildTemplateData(PLAIN_SCHEMA)));
  });

  it('detail (tabbed frame): the header carries no help action', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(TABBED_SCHEMA));
    expect(out).to.include('<!-- Tabbed -->');
    expectNoHelpAction(out);
  });
});
