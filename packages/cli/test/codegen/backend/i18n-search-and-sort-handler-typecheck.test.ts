/**
 * Compile-check (typecheck) test for the i18n SEARCH-AND-SORT rewrite call
 * (openspec change `i18n-table-search-and-sort`, design D8, task 5.3).
 *
 * `i18n-table-search-and-sort-rewrite.test.ts` only asserts the RENDERED STRING of the
 * `paginate`/`get`/`find` handlers' `rewriteI18nFieldReferences(...)` call. This file compiles
 * that emitted TypeScript for real (`ts-morph`'s `getPreEmitDiagnostics`, never
 * `transpileModule`, which skips typechecking), mirroring `i18n-relation-typecheck.test.ts`'s
 * approach (a hand-rolled ambient `Project`, not `typecheckRendered`'s single-schema ambient
 * builder, because the relation case needs BOTH the consumer's and the target's `@api/graphql`
 * shape in the same ambient module) — proving the destructuring reassignment
 * `({ queryStatement, constraint } = await this.coreAddI18nConstraintService
 * .rewriteI18nFieldReferences(...))` typechecks against the framework's real method signature,
 * not just renders clean.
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
import { CORE_BACK_AMBIENT, formatDiagnostics } from '../../helpers/typecheck-rendered.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = getTemplatesDir();
const APP = `${TEMPLATES_DIR}/backend/@app/__module_name__`;

const T = {
  findHandler: `${APP}/application/find/__bounded_context_name__-find-__module_name__.handler.ts.eta`,
  getHandler: `${APP}/application/get/__bounded_context_name__-get-__module_names__.handler.ts.eta`,
  paginateHandler: `${APP}/application/paginate/__bounded_context_name__-paginate-__module_names__.handler.ts.eta`,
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

/** the aggregate itself is table-i18n — mirrors `common/country`. */
const ROOT_TABLE_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'CommonCountry',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    { isI18n: true, maxLength: 160, name: 'slug', nullable: true, type: 'varchar' },
    { maxLength: 2, name: 'iso3166Alpha2', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'common',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'table',
  moduleName: 'country',
  moduleNames: 'countries',
};

/** mirrors `administrative-area-level-1`: plain module, one m2o relation into the table-i18n `common/country`. */
const RELATION_CONSUMER_SCHEMA: ModuleDefinitionSchema = {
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

/** ROOT case — the handler's own aggregate (`CommonCountry`) is table-i18n. */
const ROOT_API_GRAPHQL_AMBIENT = `
declare module '@api/graphql.js' {
  export interface CommonCountry {
    id: string;
    iso3166Alpha2: string;
    name?: string | null;
    slug?: string | null;
  }

  export interface Pagination {
    total: number;
    count: number;
    rows: unknown[];
  }
}
`;

const ROOT_APP_MODULE_AMBIENT = `
declare module '@app/common/country/domain/index.js' {
  export declare const CommonCountryFieldSchema: unknown;
}
declare module '@app/common/country/index.js' {
  export declare class CommonPaginateCountriesService {
    main(...args: unknown[]): Promise<import('@aurorajs.dev/core-back').Pagination<import('@api/graphql.js').CommonCountry>>;
  }
  export declare class CommonGetCountriesService {
    main(...args: unknown[]): Promise<import('@api/graphql.js').CommonCountry[]>;
  }
  export declare class CommonFindCountryService {
    main(...args: unknown[]): Promise<import('@api/graphql.js').CommonCountry>;
  }
}
declare module '@app/common/country/application/paginate/common-paginate-countries.service.js' {
  export { CommonPaginateCountriesService } from '@app/common/country/index.js';
}
declare module '@app/common/country/application/get/common-get-countries.service.js' {
  export { CommonGetCountriesService } from '@app/common/country/index.js';
}
declare module '@app/common/country/application/find/common-find-country.service.js' {
  export { CommonFindCountryService } from '@app/common/country/index.js';
}
`;

/**
 * RELATION case — `CommonAdministrativeAreaLevel1` (plain) has a m2o relation into the
 * table-i18n `CommonCountry`. `CommonCountry`'s translated fields are nullable in the read
 * type, mirroring the real generated contract (a row with no matching translation reads back
 * `null`, never throws).
 */
const RELATION_API_GRAPHQL_AMBIENT = `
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

  export interface Pagination {
    total: number;
    count: number;
    rows: unknown[];
  }
}
`;

const RELATION_APP_MODULE_AMBIENT = `
declare module '@app/common/administrative-area-level-1/domain/index.js' {
  export declare const CommonAdministrativeAreaLevel1FieldSchema: unknown;
}
declare module '@app/common/administrative-area-level-1/index.js' {
  export declare class CommonPaginateAdministrativeAreasLevel1Service {
    main(...args: unknown[]): Promise<import('@aurorajs.dev/core-back').Pagination<import('@api/graphql.js').CommonAdministrativeAreaLevel1>>;
  }
  export declare class CommonGetAdministrativeAreasLevel1Service {
    main(...args: unknown[]): Promise<import('@api/graphql.js').CommonAdministrativeAreaLevel1[]>;
  }
  export declare class CommonFindAdministrativeAreaLevel1Service {
    main(...args: unknown[]): Promise<import('@api/graphql.js').CommonAdministrativeAreaLevel1>;
  }
}
declare module '@app/common/administrative-area-level-1/application/paginate/common-paginate-administrative-areas-level-1.service.js' {
  export { CommonPaginateAdministrativeAreasLevel1Service } from '@app/common/administrative-area-level-1/index.js';
}
declare module '@app/common/administrative-area-level-1/application/get/common-get-administrative-areas-level-1.service.js' {
  export { CommonGetAdministrativeAreasLevel1Service } from '@app/common/administrative-area-level-1/index.js';
}
declare module '@app/common/administrative-area-level-1/application/find/common-find-administrative-area-level-1.service.js' {
  export { CommonFindAdministrativeAreaLevel1Service } from '@app/common/administrative-area-level-1/index.js';
}
`;

function typecheck(source: string, extraAmbient: string): ts.Diagnostic[] {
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

  const ambient = [CORE_BACK_AMBIENT, NESTJS_COMMON_AMBIENT, extraAmbient].join('\n');

  project.createSourceFile('/ambient.d.ts', ambient);
  const targetFile = project.createSourceFile('/rendered-under-test.ts', source);

  return project
    .getPreEmitDiagnostics()
    .map((d) => d.compilerObject)
    .filter((d) => d.file?.fileName === targetFile.getFilePath());
}

describe('backend codegen — i18n search/sort rewrite call (compile-check, design D8)', () => {
  describe('root case — the aggregate is itself table-i18n', () => {
    for (const [label, tpl] of [
      ['paginate handler', T.paginateHandler],
      ['get handler', T.getHandler],
      ['find handler', T.findHandler],
    ] as const) {
      it(`${label}'s rewriteI18nFieldReferences call typechecks against the framework's real signature`, () => {
        const source = withFixturesCwd(() => render(tpl, buildTemplateData(ROOT_TABLE_SCHEMA)));
        const diagnostics = typecheck(
          source,
          [ROOT_API_GRAPHQL_AMBIENT, ROOT_APP_MODULE_AMBIENT].join('\n'),
        );
        expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
      });
    }
  });

  describe('relation case — a plain module with a cardinality-one relation into a table-i18n target', () => {
    for (const [label, tpl] of [
      ['paginate handler', T.paginateHandler],
      ['get handler', T.getHandler],
      ['find handler', T.findHandler],
    ] as const) {
      it(`${label}'s rewriteI18nFieldReferences call typechecks against the framework's real signature`, () => {
        const source = withFixturesCwd(() =>
          render(tpl, buildTemplateData(RELATION_CONSUMER_SCHEMA)),
        );
        const diagnostics = typecheck(
          source,
          [RELATION_API_GRAPHQL_AMBIENT, RELATION_APP_MODULE_AMBIENT].join('\n'),
        );
        expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
      });
    }
  });
});
