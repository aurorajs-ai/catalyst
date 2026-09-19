/**
 * migrate-backend-to-nestjs-12-esm (group 6, tasks 6.4/6.5): the representative
 * template family (create handler, create service, module domain barrel) MUST
 * emit an explicit ESM specifier — `.js` for a file target, `/index.js` for a
 * barrel directory — declared at the CALL SITE (golden rule 1: the generator
 * never infers). Oracle: the real swept backend tree (`iam/tag`, task 6.1)
 * emits exactly these lines for the same fixture shape.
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

const TEMPLATE_CREATE_HANDLER =
  'backend/@app/__module_name__/application/create/__bounded_context_name__-create-__module_name__.handler.ts.eta';
const TEMPLATE_CREATE_SERVICE =
  'backend/@app/__module_name__/application/create/__bounded_context_name__-create-__module_name__.service.ts.eta';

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

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('backend codegen — create family explicit ESM specifiers (migrate-backend-to-nestjs-12-esm, 6.4/6.5)', () => {
  it('the create handler imports its service, its find-by-id service and the domain barrel with explicit specifiers', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'tag');
      const out = render(TEMPLATE_CREATE_HANDLER, buildTemplateData(schema));

      expect(out).to.include(
        "import { IamCreateTagService } from '@app/iam/tag/application/create/iam-create-tag.service.js';",
      );
      expect(out).to.include(
        "import { IamFindTagByIdService } from '@app/iam/tag/application/find/iam-find-tag-by-id.service.js';",
      );
      expect(out).to.include("import { IamTagFieldSchema } from '@app/iam/tag/domain/index.js';");
    });
  });

  it('the create service imports its Drizzle repository (file) with an explicit .js specifier', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'tag');
      const out = render(TEMPLATE_CREATE_SERVICE, buildTemplateData(schema));

      expect(out).to.include(
        "import { IamDrizzleTagRepository } from '@app/iam/tag/infrastructure/drizzle/iam-drizzle-tag.repository.js';",
      );
    });
  });

  it('bare package specifiers stay untouched (no suffix added to @aurorajs.dev/core-back or @nestjs/common)', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'tag');
      const out = render(TEMPLATE_CREATE_HANDLER, buildTemplateData(schema));

      expect(out).to.include("from '@aurorajs.dev/core-back';");
      expect(out).to.include("from '@nestjs/common';");
      expect(out).to.not.include('@aurorajs.dev/core-back.js');
      expect(out).to.not.include('@aurorajs.dev/core-back/index.js');
    });
  });
});
