/**
 * Compile-check (typecheck) test for the i18n READ-THROUGH-A-RELATION codegen
 * (i18n-table-through-relations, T-182, task 4.6).
 *
 * `i18n-table-through-relations.test.ts` only asserts the RENDERED STRING of
 * the four read services' `flatten<Relation>I18n` method. This file compiles
 * that emitted TypeScript for real (`ts-morph`'s `getPreEmitDiagnostics`,
 * never `transpileModule`, which skips typechecking) against a faithful
 * ambient `@api/graphql` pair (`CommonAdministrativeAreaLevel1` +
 * `CommonCountry`, mirroring the real generated contract: the target's
 * translated fields are nullable in the read type per the D6b "nullable
 * read under table" contract) — proving the parameter's intersection type
 * (`Agg & { <relation>?: (<Target> & { <label>?: Pick<...>[] }) | null }`)
 * is not just render-clean but ACTUALLY typechecks, exactly as `i18n-table
 * -typecheck.test.ts` does for the ROOT case's `flattenI18n`.
 */

import { expect } from 'chai';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Project, ts } from 'ts-morph';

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
  CORE_BACK_AMBIENT,
  formatDiagnostics,
} from '../../helpers/typecheck-rendered.js';

const TEMPLATES_DIR = getTemplatesDir();
const APP = `${TEMPLATES_DIR}/backend/@app/__module_name__`;

const T = {
  findByIdHandler: `${APP}/application/find/__bounded_context_name__-find-__module_name__-by-id.handler.ts.eta`,
  findByIdService: `${APP}/application/find/__bounded_context_name__-find-__module_name__-by-id.service.ts.eta`,
  findService: `${APP}/application/find/__bounded_context_name__-find-__module_name__.service.ts.eta`,
  getService: `${APP}/application/get/__bounded_context_name__-get-__module_names__.service.ts.eta`,
  paginateService: `${APP}/application/paginate/__bounded_context_name__-paginate-__module_names__.service.ts.eta`,
};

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

/** mirrors `administrative-area-level-1`: plain module, one m2o relation into the table-i18n `common/country`. */
const CONSUMER_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'CommonAdministrativeAreaLevel1',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      name: 'countryId',
      nullable: false,
      relationship: {
        aggregateName: 'CommonCountry',
        avoidConstraint: true,
        field: 'country',
        modulePath: 'common/country',
        type: 'many-to-one',
      },
      type: 'id',
    },
    { maxLength: 8, name: 'code', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'common',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'administrative-area-level-1',
  moduleNames: 'administrative-areas-level1',
};

const TEST_DIR = dirname(fileURLToPath(import.meta.url));

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(`${TEST_DIR}/__fixtures__`);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

const NESTJS_COMMON_AMBIENT = `
declare module '@nestjs/common' {
  export declare function Injectable(): ClassDecorator;
  export declare class NotFoundException extends Error {
    constructor(...args: unknown[]);
  }
}
`;

/**
 * Faithful ambient `@api/graphql` pair — `CommonCountry`'s translated fields
 * (`name`, `slug`) are NULLABLE in the read type, mirroring the real
 * generated contract for a `table`-i18n aggregate (design.md D6b of the
 * archived add-i18n-table-codegen change).
 */
const API_GRAPHQL_AMBIENT = `
declare module '@api/graphql.js' {
  export interface CommonCountry {
    id: string;
    iso3166Alpha2: string;
    name?: string | null;
    slug?: string | null;
  }

  export interface CommonAdministrativeAreaLevel1 {
    id: string;
    countryId: string;
    country?: CommonCountry | null;
    code: string;
  }
}
`;

const APP_MODULE_AMBIENT = `
declare module '@app/common/administrative-area-level-1/infrastructure/drizzle/common-drizzle-administrative-area-level-1.repository.js' {
  import { DrizzleCatalystRepository } from '@aurorajs.dev/core-back';
  import { CommonAdministrativeAreaLevel1 } from '@api/graphql.js';

  export declare class CommonDrizzleAdministrativeAreaLevel1Repository extends DrizzleCatalystRepository<
    Record<string, unknown>,
    CommonAdministrativeAreaLevel1
  > {}
}
`;

const APP_DOMAIN_AMBIENT = `
declare module '@app/common/administrative-area-level-1/domain/index.js' {
  export declare const CommonAdministrativeAreaLevel1FieldSchema: unknown;
}
declare module '@app/common/administrative-area-level-1/index.js' {
  export { CommonDrizzleAdministrativeAreaLevel1Repository } from '@app/common/administrative-area-level-1/infrastructure/drizzle/common-drizzle-administrative-area-level-1.repository.js';
  export declare class CommonFindAdministrativeAreaLevel1ByIdService {
    main(...args: unknown[]): Promise<import('@api/graphql.js').CommonAdministrativeAreaLevel1>;
  }
}
declare module '@app/common/administrative-area-level-1/application/find/common-find-administrative-area-level-1-by-id.service.js' {
  export { CommonFindAdministrativeAreaLevel1ByIdService } from '@app/common/administrative-area-level-1/index.js';
}
`;

function typecheck(source: string): ts.Diagnostic[] {
  const project = new Project({
    compilerOptions: {
      esModuleInterop: true,
      experimentalDecorators: true,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      skipLibCheck: true,
      strict: true,
      strictNullChecks: false,
      target: ts.ScriptTarget.ES2022,
      useUnknownInCatchVariables: false,
    },
    useInMemoryFileSystem: true,
  });

  const ambient = [
    CORE_BACK_AMBIENT,
    NESTJS_COMMON_AMBIENT,
    API_GRAPHQL_AMBIENT,
    APP_MODULE_AMBIENT,
    APP_DOMAIN_AMBIENT,
  ].join('\n');

  project.createSourceFile('/ambient.d.ts', ambient);
  const targetFile = project.createSourceFile('/rendered-under-test.ts', source);

  return project
    .getPreEmitDiagnostics()
    .map((d) => d.compilerObject)
    .filter((d) => d.file?.fileName === targetFile.getFilePath());
}

describe('backend codegen — i18n table-strategy READ THROUGH A RELATION (compile-check)', () => {
  for (const [label, tpl] of [
    ['find-by-id service', T.findByIdService],
    ['find service', T.findService],
    ['get service', T.getService],
    ['paginate service', T.paginateService],
  ] as const) {
    it(`${label}'s flattenCountryI18n typechecks against the nullable table-i18n contract`, () => {
      const source = withFixturesCwd(() => render(tpl, buildTemplateData(CONSUMER_SCHEMA)));
      const diagnostics = typecheck(source);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  }

  it('find-by-id handler (guarded nested add + CoreAddI18nConstraintService) typechecks', () => {
    const source = withFixturesCwd(() => render(T.findByIdHandler, buildTemplateData(CONSUMER_SCHEMA)));
    const diagnostics = typecheck(source);
    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });
});
