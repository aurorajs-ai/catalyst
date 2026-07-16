/**
 * Increment 1 of the i18n translations UI: the frontend list codegen must
 * emit, for `isI18n: true` modules, a "translations" column with a dropdown
 * cell (one entry per active language, Edit/New action depending on
 * `translatedLocales`, destructive highlight when a translation is missing).
 *
 * Contract (summarized from the legacy behavior + design.md, per the task
 * brief — LangService.panel() drives the language list; translatedLocales
 * stores iso6392 codes and decides Edit vs New per language):
 *   - isI18n module → list.component emits the `translations` column AND the
 *     `<mod>-list-translations-cell.component` file/import.
 *   - non-i18n module → NEITHER the column NOR the cell import appear
 *     (no-regression guard).
 *   - The cell component itself iterates `langService.panel()`, checks
 *     `row.translatedLocales` for each `iso6392`, and navigates to
 *     `edit/:id/:langId` (translated) or `new/:id/:langId` (missing).
 *
 * Fixtures:
 *   - `iam/label.aurora.yaml` — minimal aggregate with one `isI18n: true` field.
 *   - `iam/permission.aurora.yaml` — plain aggregate, no i18n (existing fixture).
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

const TEMPLATE_LIST =
  'frontend/module/__module_name__/features/__module_name__-list.component.ts.eta';
const TEMPLATE_TRANSLATIONS_CELL =
  'frontend/module/__module_name__/features/__module_name__-list-translations-cell.component.ts.eta';

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('frontend codegen — i18n translations column (increment 1)', () => {
  describe('__module_name__-list.component.ts.eta — isI18n module', () => {
    it('emits the "translations" column entry', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'label');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include("id: 'translations'");
      });
    });

    it('imports the generated LabelListTranslationsCell from ./label-list-translations-cell.component', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'label');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('LabelListTranslationsCell');
        expect(out).to.include('./label-list-translations-cell.component');
      });
    });

    it('renders the translations column BEFORE the select column (between actions and select)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'label');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        const actionsIdx = out.indexOf("id: 'actions'");
        const translationsIdx = out.indexOf("id: 'translations'");
        const selectIdx = out.indexOf("id: 'select'");

        expect(actionsIdx).to.be.greaterThan(-1);
        expect(translationsIdx).to.be.greaterThan(actionsIdx);
        expect(selectIdx).to.be.greaterThan(translationsIdx);
      });
    });
  });

  describe('__module_name__-list.component.ts.eta — non-i18n module (no-regression)', () => {
    it('does NOT emit the "translations" column entry', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'permission');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include("id: 'translations'");
      });
    });

    it('does NOT import a ListTranslationsCell component', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'permission');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('ListTranslationsCell');
        expect(out).to.not.include('list-translations-cell.component');
      });
    });
  });

  describe('__module_name__-list-translations-cell.component.ts.eta', () => {
    it('iterates langService.panel() in the dropdown', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'label');
        const out = render(TEMPLATE_TRANSLATIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('langService.panel()');
      });
    });

    it('checks translatedLocales per iso6392 to decide Edit vs New', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'label');
        const out = render(TEMPLATE_TRANSLATIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('translatedLocales');
        expect(out).to.include('iso6392');
        expect(out).to.include("t('Edit')");
        expect(out).to.include("t('New.M')");
      });
    });

    it('navigates to the per-language edit/new routes using lang.iso6392, NOT lang.id (D1)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'label');
        const out = render(TEMPLATE_TRANSLATIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('router.navigate');
        expect(out).to.include('/iam/label');
        // The :langId route segment (and the Content-Language header downstream)
        // is the iso6392 CODE, never the lang's UUID (design.md D1) — the
        // increment-1 cell navigated with `lang.id` here, which is the bug this
        // scenario guards against regressing to.
        expect(out).to.match(/mode, this\.context\.row\.original\.id, lang\.iso6392\]/);
        expect(out).to.not.include('lang.id]');
      });
    });

    it('highlights the trigger when at least one active language is missing a translation', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'label');
        const out = render(TEMPLATE_TRANSLATIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('text-destructive');
      });
    });

    it('exports the class named <ModPascal>ListTranslationsCell', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'label');
        const out = render(TEMPLATE_TRANSLATIONS_CELL, buildTemplateData(schema));

        expect(out).to.include('export class LabelListTranslationsCell');
      });
    });
  });
});
