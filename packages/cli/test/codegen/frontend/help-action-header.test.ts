/**
 * Help action in the page header of the generated list and detail screens
 * (add-in-app-user-manual, group 4).
 *
 * Contract under test:
 *   - The header carries an icon button bound to the module NAVIGATION url,
 *     the same `/<bc>/<module>` the code-writer writes into `<bc>.navigation.ts`.
 *   - It renders only when `ManualService.chapterForRoute(url)` returns an id:
 *     a `computed` guards the `@if`, and the click calls `openHelp(id)`.
 *   - The aria-label and the Spartan tooltip use the global `Help` key.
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

/** The `<button ...>` opening tag that calls openHelp (asserts exactly one). */
function helpButtonTag(out: string): string {
  const tags = (out.match(/<button\b[^>]*>/gs) ?? []).filter((tag) => tag.includes('openHelp('));
  expect(tags, 'expected exactly one help button').to.have.lengthOf(1);
  return tags[0] ?? '';
}

function expectHelpAction(out: string): void {
  // Bound to the navigation url, guarded by a computed, click opens the panel.
  expect(out).to.match(
    /helpChapterId = computed\(\(\) =>\s*this\.manual\.chapterForRoute\('\/iam\/permission-group'\)/,
  );
  expect(out).to.include('@if (helpChapterId(); as helpId)');
  const tag = helpButtonTag(out);
  expect(tag).to.include('hlmBtn');
  expect(tag).to.include('(click)="manualHelp.openHelp(helpId)"');
  expect(tag).to.include(`[attr.aria-label]="t('Help')"`);
  expect(tag).to.include(`[hlmTooltip]="t('Help')"`);
  expect(out).to.match(/import \{[^}]*\bHlmTooltipImports\b[^}]*\} from '@spartan-ng\/helm\/tooltip'/);
  expect(out).to.match(/imports: \[[^\]]*\bHlmTooltipImports\b/s);
  expect(out).to.include('private readonly manual = inject(ManualService)');
  expect(out).to.include('protected readonly manualHelp = inject(ManualHelpService)');
  expect(out).to.match(/import \{[^}]*\bManualHelpService\b[^}]*\} from '@aurora'/);
  expect(out).to.match(/import \{[^}]*\bManualService\b[^}]*\} from '@aurora'/);
  // The inline `*transloco ... scope` wins over provider scopes, so the label is a global key.
  expect(out).to.include("provideTranslocoScope('iam')");
  expect(out).not.to.include("provideTranslocoScope('iam', 'manual')");
  expect(out).to.include('lucideCircleHelp');
}

describe('frontend codegen — help action in the page header', () => {
  it('list (standalone): header carries the help action bound to the navigation url', () => {
    expectHelpAction(render(TEMPLATE_LIST, buildTemplateData(PLAIN_SCHEMA)));
  });

  it('list (embed support): the help action lives in the standalone-only header', () => {
    const out = render(TEMPLATE_LIST, buildTemplateData(EMBED_SCHEMA));
    expectHelpAction(out);
    const standalone = out.indexOf("@if (mode() === 'standalone')");
    expect(standalone).to.be.greaterThan(-1);
    expect(out.indexOf('manualHelp.openHelp(helpId)')).to.be.greaterThan(standalone);
  });

  it('detail (plain frame): header carries the help action bound to the navigation url', () => {
    expectHelpAction(render(TEMPLATE_DETAIL, buildTemplateData(PLAIN_SCHEMA)));
  });

  it('detail (tabbed frame): header carries the same help action', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(TABBED_SCHEMA));
    expect(out).to.include('<!-- Tabbed -->');
    expectHelpAction(out);
  });
});
