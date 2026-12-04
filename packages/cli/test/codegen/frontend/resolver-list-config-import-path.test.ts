/**
 * The resolver imports another module's <X>_LIST_CONFIG from that module's data-access sub-barrel
 * (HR-BARRELS-005 case 2), never from its root barrel: the root re-exports features/, so when the
 * target detail embeds this module the import closes a runtime cycle (NG0919).
 *
 * Fixtures: `iam/typed-filters` (same-BC m2m select) and `iam/cross-bc-select` (cross-BC select).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const RESOLVERS_TEMPLATE = `${getTemplatesDir()}/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta`;

function renderResolvers(moduleName: string): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    const schema: ModuleDefinitionSchema = loadSchema('iam', moduleName);
    return render(RESOLVERS_TEMPLATE, {
      gender: GENDER,
      genderKey: 'M',
      i18nStrategy: schema.i18nStrategy ?? 'embedded',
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

describe('frontend codegen — resolver list-config import path', () => {
  it('imports a same-BC target list-config from its data-access sub-barrel, not the root barrel', () => {
    const out = renderResolvers('typed-filters');

    expect(out).to.match(/_LIST_CONFIG[^\n]*\} from '\.\.\/\.\.\/tag\/data-access'/);
    expect(out).to.not.match(/_LIST_CONFIG[^\n]*\} from '\.\.\/\.\.\/[a-z-]+'/);
  });

  it('imports a cross-BC target list-config from its data-access sub-barrel, not the root barrel', () => {
    const out = renderResolvers('cross-bc-select');

    expect(out).to.match(/COUNTRY_LIST_CONFIG \} from '\.\.\/\.\.\/\.\.\/common\/country\/data-access'/);
    expect(out).to.not.match(/_LIST_CONFIG[^\n]*\} from '\.\.\/\.\.\/\.\.\/common\/country'/);
  });

  // The own data-access barrel re-exports this resolver file, so importing through it is a self-cycle.
  it('imports its own list-config for a self-referential relationship through the intra-module path', () => {
    const out = renderResolvers('self-parent');

    expect(out).to.match(/SELF_PARENT_LIST_CONFIG \} from '\.\/self-parent\.list-config'/);
    expect(out.match(/import \{[^}]*\bSELF_PARENT_LIST_CONFIG\b[^}]*\} from/g)).to.have.lengthOf(1);
    expect(out).to.not.match(/from '\.\.\/\.\.\/self-parent(\/data-access)?'/);
  });
});
