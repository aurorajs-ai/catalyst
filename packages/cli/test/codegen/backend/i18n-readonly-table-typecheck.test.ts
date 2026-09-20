/**
 * Measurement (not deduction) for whether `isI18n` + `readOnly` needs the
 * same UNCONDITIONAL load-time rejection `schema-loader.ts` already applies
 * to `isI18n` + `createOnly` (see that function's JSDoc) — specifically for
 * `i18nStrategy: 'table'`.
 *
 * `createOnly` has NO widening mechanism: `readonly-payload-types.ts`'s
 * `getReadonlyProperties` filters on `isReadOnly` only (never `isCreateOnly`),
 * so a `createOnly` property is never re-added to the internal service
 * payload type once the public write contract drops it — under `table` this
 * makes the update-by-id service template's unconditional
 * `const { ...i18nFieldNames } = payload;` destructuring fail to compile
 * (`TS2339`), which is why that combination is rejected UNCONDITIONALLY.
 *
 * `readOnly` DOES have a widening mechanism (`getReadonlyProperties` — no
 * `isI18n` filter either): the internal `<Bc>Update<Mod>ByIdPayload` type is
 * the public update-by-id input intersected with every `readOnly` property as
 * an OPTIONAL member, REGARDLESS of `isI18n`. Under `table`, `isAllowProperty`
 * falls through to the generic `readOnly && !allowReadonly` gate (its `isI18n`
 * early-return only intercepts `i18nStrategy !== 'table'`), so the field is
 * correctly excluded from the public update-by-id input — but the widening
 * puts it right back on the Payload type the service actually destructures
 * against. The hypothesis under test: this makes the combination compile
 * clean under `table`, unlike `createOnly` — i.e. the rejection this task adds
 * should be scoped to embedded strategy only, not unconditional.
 *
 * This is proven here by actually rendering the real
 * `__bounded_context_name__-update-__module_name__-by-id.service.ts.eta` and
 * `__bounded_context_name__-__module_name__.payload-types.ts.eta` templates
 * for a `table`-strategy fixture with one `isI18n: true, readOnly: true`
 * property, wiring them into a real `ts.Program` (via ts-morph) alongside
 * ambient ports for every external import boundary the rendered files cross,
 * and running `tsc --strict` over them — not by reading the source and
 * reasoning about it.
 *
 * The ambient `@api/graphql` module here is DELIBERATELY NOT
 * `test/helpers/typecheck-rendered.ts`'s `buildApiGraphqlAmbient`: that
 * builder never passes `allowReadonly: false`, so its write inputs always
 * carry a `readOnly` field directly — it could never distinguish "excluded
 * from the public input, re-added by the widening" (what actually happens)
 * from "never excluded at all" (which would make this measurement vacuous).
 * `buildApiGraphqlAmbientReadonlyAware` below mirrors the EXACT
 * `isAllowProperty` flags the real `@api/*.graphql.eta` SDL passes for each
 * input block (grep `allowReadonly` under `src/templates/codegen/backend/@api/`).
 */

import { expect } from 'chai';
import { Project, ts } from 'ts-morph';

import type {
  ModuleDefinitionSchema,
  Property,
} from '../../../src/generator/domain/model.js';

import { buildI18nEmbeddedColumns } from '../../../src/generator/domain/i18n-embedded.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import {
  getDtoTypeProperty,
  getPropertyName,
  isAllowProperty,
} from '../../../src/generator/domain/property-mappers.js';
import { getReadonlyPayloadTypesFileBaseName } from '../../../src/generator/domain/readonly-payload-types.js';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.js';
import {
  toCamelCase,
  toKebabCase,
  toPascalCase,
} from '../../../src/generator/utils/string-utils.js';
import { CORE_BACK_AMBIENT, formatDiagnostics } from '../../helpers/typecheck-rendered.js';

const TEMPLATES_DIR = getTemplatesDir();
const APP = `${TEMPLATES_DIR}/backend/@app/__module_name__`;

const UPDATE_BY_ID_SERVICE = `${APP}/application/update/__bounded_context_name__-update-__module_name__-by-id.service.ts.eta`;
const PAYLOAD_TYPES = `${APP}/application/__bounded_context_name__-__module_name__.payload-types.ts.eta`;

/** Only the symbol the rendered update-by-id service uses off `@nestjs/common`. */
const NESTJS_COMMON_STUB = `
declare module '@nestjs/common' {
  export declare function Injectable(): ClassDecorator;
}
`;

/** Mirrors `test/helpers/typecheck-rendered.ts`'s unexported `fieldDecl`. */
function fieldDecl(
  prop: Property,
  required: boolean,
  i18nStrategy: 'embedded' | 'table',
): string {
  if (prop.isI18n && i18nStrategy !== 'table') {
    const name = buildI18nEmbeddedColumns(prop.name).i18nName;
    return required ? `${name}: any;` : `${name}?: any;`;
  }

  const name = toCamelCase(getPropertyName(prop));
  const tsType = getDtoTypeProperty(prop);

  return required ? `${name}: ${tsType};` : `${name}?: ${tsType} | null;`;
}

/** See the file-level doc comment for why this is a separate builder from `buildApiGraphqlAmbient`. */
function buildApiGraphqlAmbientReadonlyAware(
  schema: ModuleDefinitionSchema,
  i18nStrategy: 'embedded' | 'table',
): string {
  const bcPascal = toPascalCase(schema.boundedContextName);
  const modPascal = toPascalCase(schema.moduleName);
  const modNamesPascal = toPascalCase(schema.moduleNames);
  const properties = schema.aggregateProperties ?? [];

  const readProps = properties.filter((p) =>
    isAllowProperty(schema.moduleName, p, {
      allowOneToManyRelationShip: true,
      i18nStrategy,
    }),
  );
  // create input: matches `__bounded_context_name__-create-__module_name__.dto.ts.eta`
  // / the SDL create block: allowAutoIncrement:false, allowReadonly:false.
  const createProps = properties.filter((p) =>
    isAllowProperty(schema.moduleName, p, {
      allowAutoIncrement: false,
      allowOneToManyRelationShip: true,
      allowReadonly: false,
      i18nStrategy,
    }),
  );
  // both update inputs: same, plus allowCreateOnly:false.
  const updateProps = properties.filter((p) =>
    isAllowProperty(schema.moduleName, p, {
      allowAutoIncrement: false,
      allowCreateOnly: false,
      allowOneToManyRelationShip: true,
      allowReadonly: false,
      i18nStrategy,
    }),
  );

  const readFields = readProps
    .map((p) =>
      fieldDecl(
        p,
        i18nStrategy === 'table' && p.isI18n ? false : p.nullable !== true,
        i18nStrategy,
      ),
    )
    .join('\n  ');
  const createFields = createProps
    .map((p) => fieldDecl(p, p.nullable !== true, i18nStrategy))
    .join('\n  ');
  const updateByIdFields = updateProps
    .map((p) => fieldDecl(p, p.primaryKey === true, i18nStrategy))
    .join('\n  ');
  const updateFields = updateProps
    .map((p) => fieldDecl(p, false, i18nStrategy))
    .join('\n  ');

  return `
declare module '@api/graphql.js' {
  export interface ${schema.aggregateName} {
  ${readFields}
  }

  export interface ${bcPascal}Create${modPascal}Input {
  ${createFields}
  }

  export interface ${bcPascal}Update${modPascal}ByIdInput {
  ${updateByIdFields}
  }

  export interface ${bcPascal}Update${modNamesPascal}Input {
  ${updateFields}
  }
}
`;
}

/**
 * Only the leaves the update-by-id service imports — the repository generics
 * are irrelevant to this measurement. Under `table` strategy with at least
 * one `isI18n` property the service ALSO imports the companion i18n
 * repository (mirrors the template's own `isI18nTable` gate), so this must
 * declare both leaves or the render fails to typecheck for a reason entirely
 * unrelated to the readOnly+isI18n combination under test (TS2307).
 */
function buildRepositoryAmbient(
  schema: ModuleDefinitionSchema,
  isI18nTable: boolean,
): string {
  const bcKebab = toKebabCase(schema.boundedContextName);
  const modKebab = toKebabCase(schema.moduleName);
  const bcPascal = toPascalCase(schema.boundedContextName);
  const modPascal = toPascalCase(schema.moduleName);

  return `
declare module '@app/${bcKebab}/${modKebab}/infrastructure/drizzle/${bcKebab}-drizzle-${modKebab}.repository.js' {
  import { DrizzleCatalystRepository } from '@aurorajs.dev/core-back';
  export declare class ${bcPascal}Drizzle${modPascal}Repository extends DrizzleCatalystRepository<Record<string, unknown>> {}
}
${
  isI18nTable
    ? `declare module '@app/${bcKebab}/${modKebab}/infrastructure/drizzle/${bcKebab}-drizzle-${modKebab}-i18n.repository.js' {
  import { DrizzleCatalystRepository } from '@aurorajs.dev/core-back';
  export declare class ${bcPascal}Drizzle${modPascal}I18nRepository extends DrizzleCatalystRepository<Record<string, unknown>> {}
}`
    : ''
}
`;
}

interface Rendered {
  payloadTypes: string;
  service: string;
}

function renderFixture(schema: ModuleDefinitionSchema): Rendered {
  const templateData = {
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    schema,
  };

  return {
    payloadTypes: render(PAYLOAD_TYPES, templateData),
    service: render(UPDATE_BY_ID_SERVICE, templateData),
  };
}

/**
 * Typechecks the rendered update-by-id service against the rendered
 * payload-types file (real relative import, real directory layout) plus
 * ambient ports for `@aurorajs.dev/core-back`, `@nestjs/common`,
 * `@api/graphql` and the injected repository. `payloadTypesOverride` lets the
 * sensitivity-control test substitute a mutated payload-types source without
 * re-rendering.
 */
function typecheckUpdateByIdService(
  schema: ModuleDefinitionSchema,
  rendered: Rendered,
  payloadTypesOverride?: string,
): ts.Diagnostic[] {
  const i18nStrategy = schema.i18nStrategy ?? 'embedded';
  const bcKebab = toKebabCase(schema.boundedContextName);
  const modKebab = toKebabCase(schema.moduleName);
  const payloadTypesBase = getReadonlyPayloadTypesFileBaseName(schema);
  const isI18nTable =
    i18nStrategy === 'table' && hasI18nProperties(schema.aggregateProperties);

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
    NESTJS_COMMON_STUB,
    buildApiGraphqlAmbientReadonlyAware(schema, i18nStrategy),
    buildRepositoryAmbient(schema, isI18nTable),
  ].join('\n');
  project.createSourceFile('/ambient.d.ts', ambient);

  project.createSourceFile(
    `/app/${bcKebab}/${modKebab}/application/${payloadTypesBase}.ts`,
    payloadTypesOverride ?? rendered.payloadTypes,
  );
  const serviceFile = project.createSourceFile(
    `/app/${bcKebab}/${modKebab}/application/update/${bcKebab}-update-${modKebab}-by-id.service.ts`,
    rendered.service,
  );

  return project
    .getPreEmitDiagnostics()
    .map((d) => d.compilerObject)
    .filter((d) => d.file?.fileName === serviceFile.getFilePath());
}

/** `table` strategy, one plain isI18n field + one isI18n+readOnly field. */
const TABLE_SCHEMA_WITH_READONLY_I18N: ModuleDefinitionSchema = {
  aggregateName: 'CommonCountry',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      isI18n: true,
      maxLength: 128,
      name: 'name',
      nullable: false,
      type: 'varchar',
    },
    {
      isI18n: true,
      maxLength: 255,
      name: 'officialName',
      nullable: true,
      readOnly: true,
      type: 'varchar',
    },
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

describe('backend codegen — isI18n + readOnly under i18nStrategy:table (measurement, add-readonly-i18n-rejection)', () => {
  const rendered = renderFixture(TABLE_SCHEMA_WITH_READONLY_I18N);

  it('the widened Update<Mod>ByIdPayload type carries the readOnly+isI18n field as an optional member', () => {
    // sanity check on the rendering itself, before typechecking anything
    expect(rendered.payloadTypes).to.match(
      /CommonUpdateCountryByIdPayload = CommonUpdateCountryByIdInput & \{[\s\S]*officialName\?:/,
    );
  });

  it('the update-by-id service destructures the readOnly+isI18n field off the widened payload', () => {
    expect(rendered.service).to.match(
      /const \{ [^}]*officialName[^}]*, \.\.\.baseData \} = payload;/,
    );
  });

  it('MEASURED: the rendered update-by-id service compiles clean (zero tsc --strict diagnostics) for isI18n+readOnly under table strategy', () => {
    const diagnostics = typecheckUpdateByIdService(
      TABLE_SCHEMA_WITH_READONLY_I18N,
      rendered,
    );

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('sensitivity control: the SAME service fails to compile if the widening is stripped from the payload type', () => {
    // proves the clean typecheck above is not vacuous (e.g. an `any` leaking
    // in somewhere) — remove every `officialName?: ...;` member the real
    // template emitted and confirm tsc now reports it missing.
    const strippedPayloadTypes = rendered.payloadTypes.replaceAll(
      /\s*officialName\?:[^\n]*\n/g,
      '\n',
    );
    expect(strippedPayloadTypes).to.not.include('officialName');

    const diagnostics = typecheckUpdateByIdService(
      TABLE_SCHEMA_WITH_READONLY_I18N,
      rendered,
      strippedPayloadTypes,
    );

    expect(diagnostics.length).to.be.greaterThan(0);
    expect(formatDiagnostics(diagnostics)).to.include('officialName');
  });
});
