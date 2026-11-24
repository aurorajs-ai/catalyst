/**
 * Backend codegen — every emitted `@TenantConstraint` carries the relation contract options
 * (scope-tenant-constraint-relations, D4/D8): the aggregate's own field schema (imported through
 * the domain barrel), the relations declared `traversableInTenantScope: true` spelled as the field
 * schema names them, and the positional index of the query statement of the signature the template
 * just emitted (`null` when it has none). `sum`/`max`/`min` add the aggregated `field` index.
 *
 * The positions are the generator's own knowledge of each signature, so every case pins one
 * operation's index; the rendered `main(...)` parameter list is checked against it, so a signature
 * change that is not mirrored in the decorator fails here.
 */

import { expect } from 'chai';
import path, { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();
const FIXTURES_DIR = path.join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');

// The templates resolve each relationship target from `blueprint/` under the cwd, so the render runs
// where the shared fixture schemas live (the target here is the `iam/tag` fixture).
function renderInFixtures(tpl: string, data: Parameters<typeof render>[1]): string {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return render(tpl, data);
  } finally {
    process.chdir(previous);
  }
}

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

/** Collapses the whitespace so a decorator split across lines still compares as one string. */
function flatten(text: string): string {
  return text.replaceAll(/\s+/g, ' ');
}

const BC = '__bounded_context_name__';

const relationship = (field: string, traversable?: boolean) => ({
  aggregateName: 'IamTag',
  avoidConstraint: false,
  field,
  modulePath: 'iam/tag',
  type: 'many-to-one',
  ...(traversable === undefined ? {} : { traversableInTenantScope: traversable }),
});

// The partner-contact shape: tenant and businessPartner declared traversable, account NOT, and a
// plain FK (`countryId`) that declares nothing — only the explicit key may put a name in the list.
const DECLARING_SCHEMA = {
  aggregateName: 'BusinessPartnerPortalPartnerContact',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { name: 'tenantId', nullable: false, relationship: relationship('tenant', true), type: 'id' },
    {
      name: 'businessPartnerId',
      nullable: false,
      relationship: relationship('businessPartner', true),
      type: 'id',
    },
    { name: 'accountId', nullable: true, relationship: relationship('account', false), type: 'id' },
    { name: 'countryId', nullable: true, relationship: relationship('country'), type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'business-partner-portal',
  hasOAuth: true,
  hasTenant: true,
  moduleName: 'partner-contact',
  moduleNames: 'partner-contacts',
};

const SILENT_SCHEMA = {
  ...DECLARING_SCHEMA,
  aggregateProperties: DECLARING_SCHEMA.aggregateProperties.map((prop) =>
    prop.relationship ? { ...prop, relationship: relationship(prop.relationship.field) } : prop,
  ),
};

// `create` emits `@TenantConstraint` only for the add-translation probe (hasCustomFields + table
// i18n + hasTenant); every other operation emits it on any `hasTenant: true` module.
function dataOf(label: string, schema: typeof DECLARING_SCHEMA): Parameters<typeof render>[1] {
  if (label !== 'create') return { schema };

  return {
    i18nStrategy: 'table',
    schema: {
      ...schema,
      aggregateProperties: [
        ...schema.aggregateProperties,
        { isI18n: true, maxLength: 255, name: 'label', nullable: false, type: 'varchar' },
      ],
      hasCustomFields: true,
      i18nStrategy: 'table',
    },
  };
}

const FIELD_SCHEMA_IMPORT_PATH = '@app/business-partner-portal/partner-contact/domain/index.js';
const FIELD_SCHEMA_NAME = 'BusinessPartnerPortalPartnerContactFieldSchema';

interface Operation {
  /** `aggregateFieldIndex`, only for sum/max/min. */
  aggregateFieldIndex?: number;
  fileSegment: string;
  label: string;
  /** Index of the query statement argument in the emitted signature, `null` when there is none. */
  queryStatementIndex: null | number;
}

const OPERATIONS: Operation[] = [
  { fileSegment: `${BC}-paginate-__module_names__`, label: 'paginate', queryStatementIndex: 1 },
  { fileSegment: `${BC}-get-__module_names__`, label: 'get', queryStatementIndex: 1 },
  { fileSegment: `${BC}-find-__module_name__`, label: 'find', queryStatementIndex: 1 },
  { fileSegment: `${BC}-find-__module_name__-by-id`, label: 'find-by-id', queryStatementIndex: null },
  { fileSegment: `${BC}-count-__module_name__`, label: 'count', queryStatementIndex: 1 },
  { aggregateFieldIndex: 0, fileSegment: `${BC}-sum-__module_name__`, label: 'sum', queryStatementIndex: 2 },
  { aggregateFieldIndex: 0, fileSegment: `${BC}-max-__module_name__`, label: 'max', queryStatementIndex: 2 },
  { aggregateFieldIndex: 0, fileSegment: `${BC}-min-__module_name__`, label: 'min', queryStatementIndex: 2 },
  { fileSegment: `${BC}-update-__module_names__`, label: 'update', queryStatementIndex: 2 },
  { fileSegment: `${BC}-update-__module_name__-by-id`, label: 'update-by-id', queryStatementIndex: null },
  { fileSegment: `${BC}-delete-__module_names__`, label: 'delete', queryStatementIndex: 1 },
  { fileSegment: `${BC}-delete-__module_name__-by-id`, label: 'delete-by-id', queryStatementIndex: null },
  { fileSegment: `${BC}-create-__module_name__`, label: 'create', queryStatementIndex: null },
];

const TEMPLATES = OPERATIONS.flatMap((operation) => [
  {
    ...operation,
    kind: 'controller',
    tpl: templatePath('backend', '@api', '__module_name__', 'controllers', `${operation.fileSegment}.controller.ts.eta`),
  },
  {
    ...operation,
    kind: 'resolver',
    tpl: templatePath('backend', '@api', '__module_name__', 'resolvers', `${operation.fileSegment}.resolver.ts.eta`),
  },
]);

const AA_RESOLVER = templatePath(
  'backend', 'additional-@api', '__module_name__', 'resolvers', '__additional_api_name__.resolver.ts.eta',
);
const AA_CONTROLLER = templatePath(
  'backend', 'additional-@api', '__module_name__', 'controllers', '__additional_api_name__.controller.ts.eta',
);
const QUERY_API = { httpMethod: 'post', path: '/business-partner-portal/partner-contact/search', resolverType: 'query' } as const;
const MUTATION_API = { httpMethod: 'post', path: '/business-partner-portal/partner-contact/process', resolverType: 'mutation' } as const;

/** The text of the first `@TenantConstraint({ ... })` of `out`, on one line. */
function tenantConstraintOf(out: string): string {
  const match = /@TenantConstraint\(\{[\s\S]*?\}\)/.exec(out);
  if (!match) throw new Error('@TenantConstraint(...) not found in the rendered output');
  return flatten(match[0]);
}

describe('backend codegen — @TenantConstraint relation contract options', () => {
  describe('standard @api templates (26)', () => {
    for (const { aggregateFieldIndex, kind, label, queryStatementIndex, tpl } of TEMPLATES) {
      describe(`${label} ${kind}`, () => {
        it('emits the field schema, the declared relations and the signature positions', () => {
          const decorator = tenantConstraintOf(renderInFixtures(tpl, dataOf(label, DECLARING_SCHEMA)));

          expect(decorator).to.contain(`fieldSchema: ${FIELD_SCHEMA_NAME}`);
          expect(decorator).to.contain("allowedRelations: ['tenant', 'businessPartner']");
          expect(decorator).to.contain(`queryStatementIndex: ${queryStatementIndex}`);
          if (aggregateFieldIndex === undefined) {
            expect(decorator).to.not.contain('aggregateFieldIndex');
          } else {
            expect(decorator).to.contain(`aggregateFieldIndex: ${aggregateFieldIndex}`);
          }
        });

        it('imports the field schema through the domain barrel (HR-BARRELS-004)', () => {
          const out = flatten(renderInFixtures(tpl, dataOf(label, DECLARING_SCHEMA)));

          expect(out).to.match(
            /import \{[^}]*\bBusinessPartnerPortalPartnerContactFieldSchema\b[^}]*\} from '@app\/business-partner-portal\/partner-contact\/domain\/index\.js'/,
          );
        });

        it('declares no relation when the YAML declares none (nothing is inferred)', () => {
          const decorator = tenantConstraintOf(renderInFixtures(tpl, dataOf(label, SILENT_SCHEMA)));

          expect(decorator).to.contain('allowedRelations: []');
          expect(decorator).to.contain(`fieldSchema: ${FIELD_SCHEMA_NAME}`);
        });
      });
    }

    it('places the query statement parameter where queryStatementIndex says it is', () => {
      // The index is hand-copied into each template next to the signature it describes; this pins the
      // parameter order of the transports the indices were measured against.
      const positions: Record<string, number> = {
        count: 1, delete: 1, find: 1, get: 1, paginate: 1, update: 2,
      };

      for (const { kind, label, queryStatementIndex, tpl } of TEMPLATES) {
        if (queryStatementIndex === null || label === 'sum' || label === 'max' || label === 'min') continue;

        const out = renderInFixtures(tpl, dataOf(label, DECLARING_SCHEMA));
        const parameters = [...out.matchAll(/^\s+@(?:Body|Args|CurrentAccount)\([^)]*\)\s+(\w+)/gm)].map((m) => m[1]);

        expect(parameters.indexOf('queryStatement'), `${label} ${kind}`).to.equal(positions[label]);
      }
    });
  });

  describe('additional-@api templates (4 emissions)', () => {
    const emissions = [
      { api: QUERY_API, kind: 'query controller', queryStatementIndex: 1, tpl: AA_CONTROLLER },
      { api: QUERY_API, kind: 'query resolver', queryStatementIndex: 1, tpl: AA_RESOLVER },
      { api: MUTATION_API, kind: 'mutation controller', queryStatementIndex: null, tpl: AA_CONTROLLER },
      { api: MUTATION_API, kind: 'mutation resolver', queryStatementIndex: null, tpl: AA_RESOLVER },
    ];

    for (const { api, kind, queryStatementIndex, tpl } of emissions) {
      it(`${kind}: carries the field schema, the declared relations and its own query position`, () => {
        const out = renderInFixtures(tpl, { currentAdditionalApi: api, schema: DECLARING_SCHEMA });
        const decorator = tenantConstraintOf(out);

        expect(decorator).to.contain(`fieldSchema: ${FIELD_SCHEMA_NAME}`);
        expect(decorator).to.contain("allowedRelations: ['tenant', 'businessPartner']");
        expect(decorator).to.contain(`queryStatementIndex: ${queryStatementIndex}`);
        expect(flatten(out)).to.contain(`import { ${FIELD_SCHEMA_NAME} } from '${FIELD_SCHEMA_IMPORT_PATH}'`);
      });

      it(`${kind}: declares no relation when the YAML declares none`, () => {
        const decorator = tenantConstraintOf(
          renderInFixtures(tpl, { currentAdditionalApi: api, schema: SILENT_SCHEMA }),
        );

        expect(decorator).to.contain('allowedRelations: []');
      });
    }
  });

  describe('create without the add-translation probe', () => {
    it('emits no @TenantConstraint and no unused field schema import', () => {
      for (const kind of ['controllers', 'resolvers']) {
        const suffix = kind === 'controllers' ? 'controller' : 'resolver';
        const tpl = templatePath('backend', '@api', '__module_name__', kind, `${BC}-create-__module_name__.${suffix}.ts.eta`);

        const out = renderInFixtures(tpl, { schema: DECLARING_SCHEMA });

        expect(out, kind).to.not.contain('@TenantConstraint(');
        expect(out, kind).to.not.contain(FIELD_SCHEMA_NAME);
      }
    });
  });

  describe('non-tenant modules', () => {
    it('emit no @TenantConstraint and no field schema import from the tenant machinery', () => {
      const out = renderInFixtures(TEMPLATES[0].tpl, { schema: { ...DECLARING_SCHEMA, hasTenant: false } });

      expect(out).to.not.contain('TenantConstraint');
      expect(out).to.not.contain('allowedRelations');
    });
  });
});
