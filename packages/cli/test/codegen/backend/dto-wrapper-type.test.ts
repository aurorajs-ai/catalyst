/**
 * migrate-backend-to-nestjs-12-esm (group 7 boot blocker): a relation-typed DTO
 * property is a decorated property typed with a class, which drives TypeScript's
 * `emitDecoratorMetadata` to read the class eagerly into `design:type` — native
 * ESM's per-binding TDZ throws on that read when the target sits on the other
 * side of an import cycle still being evaluated. Every such property MUST be
 * wrapped in `WrapperType<>` (imported from `@aurorajs.dev/core-back`), which
 * makes TypeScript emit `Object` instead. Oracle: `it.gen.importManager`'s own
 * contract (golden rule 1) — the template declares the full specifier and the
 * wrapper, `importManager` only groups/sorts what it is given.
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

const TEMPLATE_DTO = 'backend/@api/__module_name__/dto/__bounded_context_name__-__module_name__.dto.ts.eta';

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

describe('backend codegen — DTO relation properties are wrapped in WrapperType (migrate-backend-to-nestjs-12-esm, group 7)', () => {
  it('a to-one (many-to-one) relation property is wrapped and WrapperType is imported', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'wrapper-type-sample');
      const out = render(TEMPLATE_DTO, buildTemplateData(schema));

      expect(out).to.include('tag?: WrapperType<IamTagDto>;');
      expect(out).to.include(
        "import { WrapperType } from '@aurorajs.dev/core-back';",
      );
    });
  });

  it('a to-many (one-to-many) relation property is wrapped per-element and WrapperType is imported', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'wrapper-type-sample');
      const out = render(TEMPLATE_DTO, buildTemplateData(schema));

      expect(out).to.include('children?: WrapperType<IamTagDto>[];');
      expect(out).to.include(
        "import { WrapperType } from '@aurorajs.dev/core-back';",
      );
    });
  });

  it('removing the wrapper from the template would fail these assertions (teeth check)', () => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'wrapper-type-sample');
      const out = render(TEMPLATE_DTO, buildTemplateData(schema));

      // Guards against a tautological test: the unwrapped form must NOT be present
      // once the template is fixed, so a regression back to the old shape is caught.
      expect(out).to.not.include('tag?: IamTagDto;');
      expect(out).to.not.include('children?: IamTagDto[];');
    });
  });
});
