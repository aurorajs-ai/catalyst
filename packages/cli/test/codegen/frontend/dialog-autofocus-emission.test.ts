/**
 * Frontend codegen — `<hlm-dialog>` initial-focus emission.
 *
 * Spartan's brain dialog defaults to `autoFocus: 'first-tabbable'`. In edit
 * mode the createOnly fields are disabled, so the first tabbable element is
 * the `widget.hint` trigger (`<span tabindex="0" role="button" [hlmTooltip]>`)
 * and its tooltip, which opens on focus, pops up as soon as the dialog opens.
 * The list component therefore emits an `autoFocus` CSS selector that targets
 * the first ENABLED form control inside the `<form>`, falling back to the first
 * enabled footer button (Cancel) when none matches: CDK's custom-selector path
 * has no container fallback, and `querySelector` returns the first match in
 * document order (the footer is a sibling AFTER the form).
 *
 * IMPORTANT LIMITATION — string assertions only: these tests pin the emitted
 * selector, not the browser's focus behaviour. The selector was checked
 * against the DOM Spartan renders (native `disabled` on the select trigger,
 * checkbox, switch, date-picker input/button; tab triggers carry
 * `role="tab"`; the hint trigger is a `span`).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

const TEMPLATE_LIST =
  'frontend/module/__module_name__/features/__module_name__-list.component.ts.eta';

const EXPECTED_AUTO_FOCUS =
  "form :is(input:not([type=hidden]), textarea, select, button:not([role=tab])):enabled:not([tabindex='-1']), hlm-dialog-footer button:enabled";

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

describe('frontend codegen — <hlm-dialog> autoFocus emission', () => {
  it('dialog mode: <hlm-dialog> carries the first-enabled-control autoFocus selector', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'account-dialog-delete-excluded');
      const out = render(TEMPLATE_LIST, buildTemplateData(schema));

      const dialogTag = /<hlm-dialog\b[^>]*>/s.exec(out)?.[0];
      expect(dialogTag, 'the <hlm-dialog> opening tag').to.be.a('string');
      expect(dialogTag).to.include(`autoFocus="${EXPECTED_AUTO_FOCUS}"`);
    });
  });
});
