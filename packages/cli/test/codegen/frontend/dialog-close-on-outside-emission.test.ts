/**
 * Frontend codegen: `<hlm-dialog>` outside-click emission.
 *
 * The assistant chat is moved above the dialog backdrop, so a click in the chat is an "outside"
 * pointer event for the dialog. With the Spartan default (`closeOnOutsidePointerEvents` true) the
 * dialog would close and the typed form values would be lost. The generated dialog therefore opts
 * out. View mode emits no dialog, so nothing is emitted there.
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

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('frontend codegen: <hlm-dialog> closeOnOutsidePointerEvents emission', () => {
  it('dialog mode: <hlm-dialog> carries closeOnOutsidePointerEvents="false"', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'account-dialog-delete-excluded');
      const out = render(TEMPLATE_LIST, buildTemplateData(schema));

      const dialogTag = /<hlm-dialog\b[^>]*>/s.exec(out)?.[0];
      expect(dialogTag, 'the <hlm-dialog> opening tag').to.be.a('string');
      expect(dialogTag).to.include('closeOnOutsidePointerEvents="false"');
    });
  });

  it('view mode: no <hlm-dialog> is emitted', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'account-delete-excluded');
      const out = render(TEMPLATE_LIST, buildTemplateData(schema));

      expect(out).to.not.include('<hlm-dialog');
    });
  });
});
