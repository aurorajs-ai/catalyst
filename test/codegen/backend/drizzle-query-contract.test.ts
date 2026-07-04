/**
 * Backend codegen — GraphQL/REST wire contract points at the Aurora Query DSL
 * input (tasks.md §9, design D6).
 *
 * The `query`/`constraint` ARG NAMES are preserved; their TYPE is the DSL:
 *   - GraphQL SDL args: `QueryStatementInput` (the input's module-level
 *     DEFINITION lives in the one-shot `core.graphql` scaffold whose swap is
 *     the F3 cutover — F2 templates only reference the name).
 *   - Resolver/controller TS args: `QueryStatement` (the DSL statement
 *     type exported by `@aurorajs.dev/core-back`).
 *   - Swagger `@ApiQuery` decorators: `type: Object` (the DSL statement is a
 *     TS interface, not a class — there is no runtime constructor to hand to
 *     Swagger).
 *
 * Naming note (F5 group 11): the DSL vocabulary ships UNPREFIXED in the
 * 3.0.0/2.0.0 majors — `AuroraQueryStatement` → `QueryStatement`,
 * `AuroraQueryStatementInput` → `QueryStatementInput`. The legacy
 * Sequelize-shaped `QueryStatement` class was DELETED in the same phase, so
 * the bare name is unambiguous; the banned tokens are now the transitional
 * Aurora-prefixed names, which must never be emitted again.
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

/**
 * Matches any reference to the transitional Aurora-prefixed DSL names
 * (`AuroraQueryStatement`, `AuroraQueryStatementInput`), retired by the F5
 * group-11 rename. The legacy Sequelize-shaped `QueryStatement` class no
 * longer exists, so the bare name IS the DSL — only the prefixed fossils are
 * banned from emitted code.
 */
const LEGACY_PREFIXED_QUERY_STATEMENT = /\bAuroraQueryStatement(?:Input)?\b/;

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

    it('declares the query/constraint args as QueryStatementInput (names preserved)', () => {
      expect(sdl).to.match(/query: QueryStatementInput/);
      expect(sdl).to.match(/constraint: QueryStatementInput/);
    });

    it('contains no Aurora-prefixed legacy name', () => {
      expect(sdl).to.not.match(LEGACY_PREFIXED_QUERY_STATEMENT);
    });
  });

  describe('GraphQL resolvers — @Args typed with the DSL statement', () => {
    for (const file of RESOLVER_TEMPLATES) {
      it(`${file}: args use QueryStatement, no Aurora-prefixed legacy names`, () => {
        const tpl = templatePath('backend', '@api', '__module_name__', 'resolvers', file);
        const out = render(tpl, { schema: SCHEMA });
        expect(out, `${file} must reference QueryStatement`).to.contain('QueryStatement');
        expect(out, `${file} must not reference the Aurora-prefixed legacy names`).to.not.match(
          LEGACY_PREFIXED_QUERY_STATEMENT,
        );
      });
    }

    it('the paginate resolver preserves the query/constraint arg names', () => {
      const tpl = templatePath('backend', '@api', '__module_name__', 'resolvers', '__bounded_context_name__-paginate-__module_names__.resolver.ts.eta');
      const out = render(tpl, { schema: SCHEMA });
      expect(out).to.contain("@Args('query') queryStatement?: QueryStatement");
      expect(out).to.contain("@Args('constraint') constraint?: QueryStatement");
    });
  });

  describe('REST controllers — @Body args typed with the DSL statement', () => {
    for (const file of CONTROLLER_TEMPLATES) {
      it(`${file}: args use QueryStatement, no Aurora-prefixed legacy names`, () => {
        const tpl = templatePath('backend', '@api', '__module_name__', 'controllers', file);
        const out = render(tpl, { schema: SCHEMA });
        expect(out, `${file} must reference QueryStatement`).to.contain('QueryStatement');
        expect(out, `${file} must not reference the Aurora-prefixed legacy names`).to.not.match(
          LEGACY_PREFIXED_QUERY_STATEMENT,
        );
      });
    }

    it('the paginate controller preserves the query/constraint body keys and documents the args as Object', () => {
      const tpl = templatePath('backend', '@api', '__module_name__', 'controllers', '__bounded_context_name__-paginate-__module_names__.controller.ts.eta');
      const out = render(tpl, { schema: SCHEMA });
      expect(out).to.contain("@Body('query') queryStatement?: QueryStatement");
      expect(out).to.contain("@Body('constraint') constraint?: QueryStatement");
      expect(out).to.match(/@ApiQuery\(\{ name: 'queryStatement', type: Object \}\)/);
    });

    it('no controller passes an interface-only type (QueryStatement) in decorator VALUE position (TS2693)', () => {
      // `QueryStatement` is `export interface` — erased at compile time, so it
      // has no runtime value. It is legal in TYPE position (`@Body() x: QueryStatement`)
      // but a TS2693 compile error ("only refers to a type, but is being used as a
      // value here") the moment a decorator hands it to swagger as `{ type: QueryStatement }`.
      // Every sibling `@ApiQuery` already documents the DSL body as `type: Object`;
      // `@ApiBody` must mirror that, never the interface itself.
      for (const file of CONTROLLER_TEMPLATES) {
        const tpl = templatePath('backend', '@api', '__module_name__', 'controllers', file);
        const out = render(tpl, { schema: SCHEMA });
        const decoratorValuePositions = out.match(/@Api(?:Body|Query|OkResponse|CreatedResponse|Operation)\(\{[^}]*\}\)/g) ?? [];
        for (const decorator of decoratorValuePositions) {
          expect(
            decorator,
            `${file}: decorator "${decorator}" must not reference QueryStatement in value position`,
          ).to.not.match(/:\s*QueryStatement\b/);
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

    it('the additional resolver args use QueryStatement', () => {
      const tpl = templatePath('backend', 'additional-@api', '__module_name__', 'resolvers', '__additional_api_name__.resolver.ts.eta');
      const out = render(tpl, ADDITIONAL_DATA);
      expect(out).to.contain('QueryStatement');
      expect(out).to.not.match(LEGACY_PREFIXED_QUERY_STATEMENT);
    });

    it('the additional controller args use QueryStatement', () => {
      const tpl = templatePath('backend', 'additional-@api', '__module_name__', 'controllers', '__additional_api_name__.controller.ts.eta');
      const out = render(tpl, ADDITIONAL_DATA);
      expect(out).to.contain('QueryStatement');
      expect(out).to.not.match(LEGACY_PREFIXED_QUERY_STATEMENT);
    });
  });
});
