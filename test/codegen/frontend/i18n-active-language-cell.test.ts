/**
 * Active-language semantics for the row-level red/blue trigger
 * (i18n-translations-ui follow-up, frontend item 5).
 *
 * `LangService.panel()` is `environment.lang.langs` resolved against the
 * catalog — BY DESIGN it does NOT gate on `isActive` (see the LangService
 * doc-comment: "there is NO isActive gate here"), because the dropdown must
 * still offer a language listed in the environment even if the catalog has
 * temporarily flagged it inactive. `hasMissingTranslation()` is a DIFFERENT
 * concern: it drives the outer trigger's red/blue, i.e. "is there anything
 * urgently missing for this row?" — a language that is listed but not
 * ACTIVE shouldn't turn the whole row red. So this method adds an `isActive`
 * filter LOCALLY, on top of `panel()`, without touching `panel()` itself or
 * the dropdown's own per-item item list (which still iterates every panel
 * language, per-item [class.text-destructive] unchanged).
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.js';
import {
  formatDiagnostics,
  typecheckRenderedFrontend,
} from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_TRANSLATIONS_CELL = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-list-translations-cell.component.ts.eta`;

function buildTemplateData(
  schema: ModuleDefinitionSchema,
): Record<string, unknown> {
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

const LABEL_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      isI18n: true,
      maxLength: 128,
      name: 'name',
      nullable: false,
      type: 'varchar',
    },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'label',
  moduleNames: 'labels',
};

describe('frontend codegen — translations cell active-language semantics (item 5)', () => {
  it('hasMissingTranslation() only considers ACTIVE panel languages', () => {
    const out = render(
      TEMPLATE_TRANSLATIONS_CELL,
      buildTemplateData(LABEL_SCHEMA),
    );

    expect(out).to.match(
      /hasMissingTranslation\(\): boolean \{\s*return this\.langService\.panel\(\)\.some\(\(lang\) => lang\.isActive && !this\.isTranslated\(lang\.iso6392\)\);/,
    );
  });

  it('the dropdown itself still iterates every panel language (unfiltered) — only the trigger narrows', () => {
    const out = render(
      TEMPLATE_TRANSLATIONS_CELL,
      buildTemplateData(LABEL_SCHEMA),
    );

    expect(out).to.match(
      /@for \(lang of langService\.panel\(\); track lang\.id\)/,
    );
  });

  it('the rendered cell still typechecks with the isActive filter (D5 keystone)', () => {
    const out = render(
      TEMPLATE_TRANSLATIONS_CELL,
      buildTemplateData(LABEL_SCHEMA),
    );

    const diagnostics = typecheckRenderedFrontend({
      fileName: '/features/label-list-translations-cell.component.ts',
      schema: LABEL_SCHEMA,
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });
});
