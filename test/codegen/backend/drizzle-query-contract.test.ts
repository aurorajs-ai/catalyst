/**
 * Backend codegen — GraphQL/REST wire contract points at the Aurora Query DSL
 * input (tasks.md §9, design D6).
 *
 * The `query`/`constraint` ARG NAMES are preserved; their TYPE changes:
 *   - GraphQL SDL args: `AuroraQueryStatementInput` (the input's module-level
 *     DEFINITION lives in the one-shot `core.graphql` scaffold whose swap is
 *     the F3 cutover — F2 templates only reference the name).
 *   - Resolver/controller TS args: `AuroraQueryStatement` (the DSL statement
 *     type the F1 engine exports from `@aurorajs.dev/core-back` TODAY —
 *     unlike the graphql-codegen `AuroraQueryStatementInput` TS type, which
 *     will only exist after F3 regenerates `@api/graphql` types).
 *   - Swagger `@ApiQuery` decorators: `type: Object` (the DSL statement is a
 *     TS interface, not a class — there is no runtime constructor to hand to
 *     Swagger; the legacy `QueryStatement` CLASS is Sequelize-shaped and
 *     banned from the emitted args).
 *
 * The @app handlers/services keep the permissive `QueryStatement` type from
 * core-back (all-optional, `AuroraQueryStatement` is structurally assignable
 * to it) — D6 scopes F2 to the WIRE args only.
 */

import { expect } from 'chai';
import path from 'node:path';

import { PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();
const ENUMS = { propertyType: PROPERTY_TYPE, relationshipType: RELATIONSHIP_TYPE };

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const SCHEMA = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

/** Matches any reference to the Sequelize-shaped statement type, excluding the Aurora-prefixed successor. */
const SEQUELIZE_QUERY_STATEMENT = /(?<!Aurora)QueryStatement\b(?!Input)/;

const RESOLVER_TEMPLATES = [
  '__bounded_context_name__-count-__module_name__.resolver.ts.eta',
  '__bounded_context_name__-delete-__module_name__-by-id.resolver.ts.eta',
  '__bounded_context_name__-delete-__module_names__.resolver.ts.eta',
  '__bounded_context_name__-find-__module_name__-by-id.resolver.ts.eta',
  '__bounded_context_name__-find-__module_name__.resolver.ts.eta',
  '__bounded_context_name__-get-__module_names__.resolver.ts.eta',
  '__bounded_context_name__-max-__module_name__.resolver.ts.eta',
  '__bounded_context_name__-min-__module_name__.resolver.ts.eta',
  '__bounded_context_name__-paginate-__module_names__.resolver.ts.eta',
  '__bounded_context_name__-sum-__module_name__.resolver.ts.eta',
  '__bounded_context_name__-update-__module_name__-by-id.resolver.ts.eta',
  '__bounded_context_name__-update-__module_names__.resolver.ts.eta',
] as const;

const CONTROLLER_TEMPLATES = [
  '__bounded_context_name__-count-__module_name__.controller.ts.eta',
  '__bounded_context_name__-delete-__module_name__-by-id.controller.ts.eta',
  '__bounded_context_name__-delete-__module_names__.controller.ts.eta',
  '__bounded_context_name__-find-__module_name__-by-id.controller.ts.eta',
  '__bounded_context_name__-find-__module_name__.controller.ts.eta',
  '__bounded_context_name__-get-__module_names__.controller.ts.eta',
  '__bounded_context_name__-max-__module_name__.controller.ts.eta',
  '__bounded_context_name__-min-__module_name__.controller.ts.eta',
  '__bounded_context_name__-paginate-__module_names__.controller.ts.eta',
  '__bounded_context_name__-sum-__module_name__.controller.ts.eta',
  '__bounded_context_name__-update-__module_name__-by-id.controller.ts.eta',
  '__bounded_context_name__-update-__module_names__.controller.ts.eta',
] as const;

describe('backend codegen — query/constraint wire contract points at the Aurora Query DSL (§9)', () => {
  describe('GraphQL SDL (*.graphql.eta)', () => {
    let sdl: string;

    before(() => {
      const tpl = templatePath('backend', '@api', '__module_name__', 'graphql', '__bounded_context_name__-__module_name__.graphql.eta');
      sdl = render(tpl, { schema: SCHEMA, ...ENUMS });
    });

    it('declares the query/constraint args as AuroraQueryStatementInput (names preserved)', () => {
      expect(sdl).to.match(/query: AuroraQueryStatementInput/);
      expect(sdl).to.match(/constraint: AuroraQueryStatementInput/);
    });

    it('contains no Sequelize-shaped QueryStatement reference', () => {
      expect(sdl).to.not.match(SEQUELIZE_QUERY_STATEMENT);
    });
  });

  describe('GraphQL resolvers — @Args typed with the DSL statement', () => {
    for (const file of RESOLVER_TEMPLATES) {
      it(`${file}: args use AuroraQueryStatement, no Sequelize QueryStatement`, () => {
        const tpl = templatePath('backend', '@api', '__module_name__', 'resolvers', file);
        const out = render(tpl, { schema: SCHEMA });
        expect(out, `${file} must reference AuroraQueryStatement`).to.contain('AuroraQueryStatement');
        expect(out, `${file} must not reference the Sequelize QueryStatement`).to.not.match(
          SEQUELIZE_QUERY_STATEMENT,
        );
      });
    }

    it('the paginate resolver preserves the query/constraint arg names', () => {
      const tpl = templatePath('backend', '@api', '__module_name__', 'resolvers', '__bounded_context_name__-paginate-__module_names__.resolver.ts.eta');
      const out = render(tpl, { schema: SCHEMA });
      expect(out).to.contain("@Args('query') queryStatement?: AuroraQueryStatement");
      expect(out).to.contain("@Args('constraint') constraint?: AuroraQueryStatement");
    });
  });

  describe('REST controllers — @Body args typed with the DSL statement', () => {
    for (const file of CONTROLLER_TEMPLATES) {
      it(`${file}: args use AuroraQueryStatement, no Sequelize QueryStatement`, () => {
        const tpl = templatePath('backend', '@api', '__module_name__', 'controllers', file);
        const out = render(tpl, { schema: SCHEMA });
        expect(out, `${file} must reference AuroraQueryStatement`).to.contain('AuroraQueryStatement');
        expect(out, `${file} must not reference the Sequelize QueryStatement`).to.not.match(
          SEQUELIZE_QUERY_STATEMENT,
        );
      });
    }

    it('the paginate controller preserves the query/constraint body keys and documents the args as Object', () => {
      const tpl = templatePath('backend', '@api', '__module_name__', 'controllers', '__bounded_context_name__-paginate-__module_names__.controller.ts.eta');
      const out = render(tpl, { schema: SCHEMA });
      expect(out).to.contain("@Body('query') queryStatement?: AuroraQueryStatement");
      expect(out).to.contain("@Body('constraint') constraint?: AuroraQueryStatement");
      expect(out).to.match(/@ApiQuery\(\{ name: 'queryStatement', type: Object \}\)/);
    });

    it('no controller passes an interface-only type (AuroraQueryStatement) in decorator VALUE position (TS2693)', () => {
      // `AuroraQueryStatement` is `export interface` — erased at compile time, so it
      // has no runtime value. It is legal in TYPE position (`@Body() x: AuroraQueryStatement`)
      // but a TS2693 compile error ("only refers to a type, but is being used as a
      // value here") the moment a decorator hands it to swagger as `{ type: AuroraQueryStatement }`.
      // Every sibling `@ApiQuery` already documents the DSL body as `type: Object`;
      // `@ApiBody` must mirror that, never the interface itself.
      for (const file of CONTROLLER_TEMPLATES) {
        const tpl = templatePath('backend', '@api', '__module_name__', 'controllers', file);
        const out = render(tpl, { schema: SCHEMA });
        const decoratorValuePositions = out.match(/@Api(?:Body|Query|OkResponse|CreatedResponse|Operation)\(\{[^}]*\}\)/g) ?? [];
        for (const decorator of decoratorValuePositions) {
          expect(
            decorator,
            `${file}: decorator "${decorator}" must not reference AuroraQueryStatement in value position`,
          ).to.not.match(/:\s*AuroraQueryStatement\b/);
        }
      }
    });
  });

  describe('additional-@api transports', () => {
    const ADDITIONAL_API = {
      ...SCHEMA,
      additionalApis: [
        { httpMethod: 'post', path: 'iam/tag/custom-op', resolverType: 'query' },
      ],
    };
    const ADDITIONAL_DATA = {
      currentAdditionalApi: { httpMethod: 'post', path: 'iam/tag/custom-op', resolverType: 'query' },
      schema: ADDITIONAL_API,
    };

    it('the additional resolver args use AuroraQueryStatement', () => {
      const tpl = templatePath('backend', 'additional-@api', '__module_name__', 'resolvers', '__additional_api_name__.resolver.ts.eta');
      const out = render(tpl, ADDITIONAL_DATA);
      expect(out).to.contain('AuroraQueryStatement');
      expect(out).to.not.match(SEQUELIZE_QUERY_STATEMENT);
    });

    it('the additional controller args use AuroraQueryStatement', () => {
      const tpl = templatePath('backend', 'additional-@api', '__module_name__', 'controllers', '__additional_api_name__.controller.ts.eta');
      const out = render(tpl, ADDITIONAL_DATA);
      expect(out).to.contain('AuroraQueryStatement');
      expect(out).to.not.match(SEQUELIZE_QUERY_STATEMENT);
    });
  });
});
