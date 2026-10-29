/**
 * Stable `data-tour` targets on the generated screens (add-in-app-user-manual, D8).
 *
 * Contract under test: the page header, the help action, the main action of the
 * list header, the list filter, the data table and the form save action carry
 * `data-tour="<bc>.<module>.<role>"`, with `<bc>` and `<module>` the kebab-case
 * names the generator uses everywhere else. Roles: header, help, main-action,
 * filter, table, save. Each assertion pins the role to the element it must sit on,
 * so moving or dropping the attribute fails the test.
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

const PREFIX = 'iam.permission-group';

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

const DIALOG_SCHEMA = {
  ...PLAIN_SCHEMA,
  front: { ...PLAIN_SCHEMA.front, detailMode: 'dialog' },
} as unknown as ModuleDefinitionSchema;

const DIALOG_EMBED_SCHEMA = {
  ...PLAIN_SCHEMA,
  front: { ...PLAIN_SCHEMA.front, detailMode: 'dialog', embedSupport: true },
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

/** Every opening tag (`<tag ... >`) that carries `data-tour="<PREFIX>.<role>"`. */
function tourTags(out: string, role: string): string[] {
  const attribute = `data-tour="${PREFIX}.${role}"`;
  const tags: string[] = [];
  let from = out.indexOf(attribute);
  while (from !== -1) {
    tags.push(out.slice(out.lastIndexOf('<', from), out.indexOf('>', from) + 1));
    from = out.indexOf(attribute, from + attribute.length);
  }

  return tags;
}

/** The first tag of a role, asserting it appears exactly `count` times. */
function tourTag(out: string, role: string, count = 1): string {
  const tags = tourTags(out, role);
  expect(tags, `expected ${count} element(s) with data-tour="${PREFIX}.${role}"`).to.have.lengthOf(count);
  return tags[0] ?? '';
}

function expectSaveButton(out: string, count = 1): void {
  const save = tourTag(out, 'save', count);
  expect(save).to.match(/^<button\b/);
  expect(save).to.include('type="submit"');
}

function expectListTargets(out: string): void {
  expect(tourTag(out, 'header')).to.match(/^<div\b/);
  const help = tourTag(out, 'help');
  expect(help).to.match(/^<button\b/);
  expect(help).to.include('openHelp(helpId)');
  expect(tourTag(out, 'filter')).to.match(/^<au-table-filters\b/);
  expect(tourTag(out, 'table')).to.match(/^<au-data-table\b/);
}

function expectDetailTargets(out: string): void {
  expect(tourTag(out, 'header')).to.match(/^<div\b/);
  expect(tourTag(out, 'help')).to.include('openHelp(helpId)');
  expectSaveButton(out);
}

describe('frontend codegen — data-tour targets', () => {
  it('list (view mode): header, help, main action, filter and table are tagged', () => {
    const out = render(TEMPLATE_LIST, buildTemplateData(PLAIN_SCHEMA));
    expectListTargets(out);
    const main = tourTag(out, 'main-action');
    expect(main).to.match(/^<a\b/);
    expect(main).to.include('routerLink="new"');
  });

  it('list (dialog mode): the main action is the button that opens the dialog', () => {
    const out = render(TEMPLATE_LIST, buildTemplateData(DIALOG_SCHEMA));
    expectListTargets(out);
    const main = tourTag(out, 'main-action');
    expect(main).to.match(/^<button\b/);
    expect(main).to.include('(click)="onNew()"');
  });

  it('list (dialog mode): the dialog save button is tagged', () => {
    expectSaveButton(render(TEMPLATE_LIST, buildTemplateData(DIALOG_SCHEMA)));
  });

  it('list (dialog + embed support): both dialog branches tag their save button', () => {
    expectSaveButton(render(TEMPLATE_LIST, buildTemplateData(DIALOG_EMBED_SCHEMA)), 2);
  });

  it('list (embed support): the tagged header lives in the standalone-only branch', () => {
    const out = render(TEMPLATE_LIST, buildTemplateData(EMBED_SCHEMA));
    expectListTargets(out);
    expect(out.indexOf(`data-tour="${PREFIX}.header"`)).to.be.greaterThan(
      out.indexOf("@if (mode() === 'standalone')"),
    );
  });

  it('detail (plain frame): header, help and save are tagged', () => {
    expectDetailTargets(render(TEMPLATE_DETAIL, buildTemplateData(PLAIN_SCHEMA)));
  });

  it('detail (tabbed frame): header, help and save are tagged', () => {
    const out = render(TEMPLATE_DETAIL, buildTemplateData(TABBED_SCHEMA));
    expect(out).to.include('<!-- Tabbed -->');
    expectDetailTargets(out);
  });
});
