/**
 * Backend codegen — @api layer for aggregation operations (count/sum/max/min).
 *
 * Verifies that the generator now emits the transport layer for the four
 * aggregation operations, mirroring the paginate/get verticals:
 *   - GraphQL resolvers (count → Int, sum/max/min → Float with a `field` arg)
 *   - REST controllers (POST `<bc>/<module>/<op>`)
 *   - missing @app handlers for sum/max/min (count already had one)
 *   - GraphQL SDL Query fields, gated by isAllowPath
 *   - barrel registration in @api/<module>/index.ts
 *   - tenant threading: `account` lives at the handler/transport level, AFTER
 *     the `field` argument; services stay untouched
 *   - excludedOperations suppresses the SDL field and the barrel entry
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type {
  GenerationContext,
  ModuleDefinitionSchema,
} from '../../../src/generator/domain/model.js';

import { PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { getTenantProperty } from '../../../src/generator/domain/property-filters.js';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.js';
import {
  generateBackModule,
  validateTenantAwareNoConstraintOperationsExclusion,
  validateTenantPropertyExists,
  validateTenantRequiresOAuth,
} from '../../../src/generator/handlers/back.handler.js';

const TEMPLATES_DIR = getTemplatesDir();

// The full SDL template walks relationship/property kinds, so it needs the
// enum namespaces that buildOptions injects in real generation.
const ENUMS = { propertyType: PROPERTY_TYPE, relationshipType: RELATIONSHIP_TYPE };

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

// Mirrors the REAL shape of blueprint/message/message.module.yaml (lines 36, 69):
// two properties starting with 'tenant' — only `tenantIds` is the aggregate's
// tenant column; `tenantRecipientIds` is unrelated (design D8, add-tenant-scope-decorators).
const TENANT_SCHEMA = {
  aggregateName: 'MessageMessage',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    { maxLength: 255, name: 'subject', nullable: false, type: 'varchar' },
    { name: 'tenantIds', nullable: false, type: 'array' },
    { name: 'tenantRecipientIds', nullable: false, type: 'array' },
  ],
  boundedContextName: 'message',
  hasOAuth: true,
  hasTenant: true,
  moduleName: 'message',
  moduleNames: 'messages',
};

// item B (add-tenant-scope-decorators): the REAL shape of
// blueprint/message/{inbox,message}.module.yaml — `tenantIds` is `nullable: true`.
const NULLABLE_TENANT_SCHEMA = {
  ...TENANT_SCHEMA,
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    { maxLength: 255, name: 'subject', nullable: false, type: 'varchar' },
    { name: 'tenantIds', nullable: true, type: 'array' },
  ],
};

const NON_TENANT_SCHEMA = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasOAuth: true,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

// --- resolver templates ---
const R_COUNT = templatePath('backend', '@api', '__module_name__', 'resolvers', '__bounded_context_name__-count-__module_name__.resolver.ts.eta');
const R_SUM = templatePath('backend', '@api', '__module_name__', 'resolvers', '__bounded_context_name__-sum-__module_name__.resolver.ts.eta');
// --- controller templates ---
const C_COUNT = templatePath('backend', '@api', '__module_name__', 'controllers', '__bounded_context_name__-count-__module_name__.controller.ts.eta');
const C_SUM = templatePath('backend', '@api', '__module_name__', 'controllers', '__bounded_context_name__-sum-__module_name__.controller.ts.eta');

// --- update-vertical templates (item 1, the row-takeover hole) ---
const R_UPDATE_BY_ID = templatePath('backend', '@api', '__module_name__', 'resolvers', '__bounded_context_name__-update-__module_name__-by-id.resolver.ts.eta');
const C_UPDATE_BY_ID = templatePath('backend', '@api', '__module_name__', 'controllers', '__bounded_context_name__-update-__module_name__-by-id.controller.ts.eta');
const R_UPDATE_BULK = templatePath('backend', '@api', '__module_name__', 'resolvers', '__bounded_context_name__-update-__module_names__.resolver.ts.eta');
const C_UPDATE_BULK = templatePath('backend', '@api', '__module_name__', 'controllers', '__bounded_context_name__-update-__module_names__.controller.ts.eta');

// --- handler templates ---
const H_SUM = templatePath('backend', '@app', '__module_name__', 'application', 'sum', '__bounded_context_name__-sum-__module_name__.handler.ts.eta');
const H_MAX = templatePath('backend', '@app', '__module_name__', 'application', 'max', '__bounded_context_name__-max-__module_name__.handler.ts.eta');
const H_MIN = templatePath('backend', '@app', '__module_name__', 'application', 'min', '__bounded_context_name__-min-__module_name__.handler.ts.eta');

// --- aggregate-level templates ---
const GRAPHQL = templatePath('backend', '@api', '__module_name__', 'graphql', '__bounded_context_name__-__module_name__.graphql.eta');
const INDEX = templatePath('backend', '@api', '__module_name__', 'index.ts.eta');

/** Asserts `firstToken` appears before `secondToken` in `text`. */
function assertOrder(text: string, firstToken: string, secondToken: string, context: string): void {
  const a = text.indexOf(firstToken);
  const b = text.indexOf(secondToken);
  expect(a, `${context}: '${firstToken}' not found`).to.be.greaterThan(-1);
  expect(b, `${context}: '${secondToken}' not found`).to.be.greaterThan(-1);
  expect(a, `${context}: '${firstToken}' must precede '${secondToken}'`).to.be.lessThan(b);
}

// --- fixtures for the validateTenantPropertyExists describe block (design D8) ---
function makeTenantPropertyMissingSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'MessageMessage',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 255, name: 'subject', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'message',
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: true,
    hasTenant: true,
    moduleName: 'message',
    moduleNames: 'messages',
    ...overrides,
  };
}

function makeTenantPropertyMissingCtx(schema: ModuleDefinitionSchema): GenerationContext {
  return {
    baseDir: '',
    flags: {},
    lockFiles: [],
    overwrittenFiles: [],
    packageOwnedBoundedContexts: new Map(),
    schema,
    scope: 'back',
  };
}

// --- fixture for the validateTenantAwareNoConstraintOperationsExclusion
// describe block (item A, extended to cover upsert alongside getRaw) ---
function makeTenantSchemaWithExclusions(
  excludedOperations: NonNullable<ModuleDefinitionSchema['excludedOperations']>,
): ModuleDefinitionSchema {
  return makeTenantPropertyMissingSchema({
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { name: 'tenantId', nullable: false, type: 'id' },
    ],
    excludedOperations,
  });
}

describe('backend codegen — aggregation @api layer', () => {
  describe('count resolver', () => {
    it('injects the Count handler, exposes the Query, returns number', () => {
      const out = render(R_COUNT, { schema: TENANT_SCHEMA });
      expect(out).to.contain('export class MessageCountMessageResolver');
      expect(out).to.contain('private readonly handler: MessageCountMessageHandler');
      expect(out).to.contain("@Query('messageCountMessage')");
      expect(out).to.contain('): Promise<number>');
      expect(out).to.contain("@Auth('message.message.get')");
    });

    it('threads tenant account into the dispatch (tenant module)', () => {
      const out = render(R_COUNT, { schema: TENANT_SCHEMA });
      expect(out).to.contain(
        "@TenantConstraint({ accountIndex: 0, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: 1, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
      );
      expect(out).to.contain('@CurrentAccount() account: IamAccount');
    });

    it('imports the tenant decorator from the core package, never the broken legacy paths', () => {
      const out = render(R_COUNT, { schema: TENANT_SCHEMA });
      expect(out).to.contain("'@aurorajs.dev/core-back'");
      expect(out).to.not.contain('@api/iam/shared');
      expect(out).to.not.contain('IamAccountResponse');
    });

    // item B: a nullable tenant column (the real message.module.yaml shape)
    // must emit `nullable: true`, threaded through by getTenantProperty.
    it('threads nullable: true for a nullable tenant column (the real message.module.yaml shape)', () => {
      const out = render(R_COUNT, { schema: NULLABLE_TENANT_SCHEMA });
      expect(out).to.contain(
        "@TenantConstraint({ accountIndex: 0, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: true, queryStatementIndex: 1, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
      );
    });

    it('emits no account for a non-tenant module', () => {
      const out = render(R_COUNT, { schema: NON_TENANT_SCHEMA });
      expect(out).to.not.contain('@CurrentAccount()');
      expect(out).to.not.contain('@TenantConstraint()');
      expect(out).to.not.contain('IamAccountResponse');
      expect(out).to.not.contain('IamAccount');
    });
  });

  describe('sum resolver', () => {
    it('accepts a field arg and dispatches it FIRST (non-tenant)', () => {
      const out = render(R_SUM, { schema: NON_TENANT_SCHEMA });
      expect(out).to.contain("@Args('field') field: string");
      expect(out).to.contain("@Query('iamSumTag')");
      // dispatch: field is the first argument to handler.main(...)
      assertOrder(out, 'this.handler.main(', 'field,', 'sum dispatch');
    });

    it('places field BEFORE account in the tenant dispatch', () => {
      const out = render(R_SUM, { schema: TENANT_SCHEMA });
      assertOrder(out, 'field,', 'account,', 'sum tenant dispatch');
    });

    it('carries accountIndex/constraintIndex shifted by the field argument — DIFFERENT from count', () => {
      const out = render(R_SUM, { schema: TENANT_SCHEMA });
      expect(out).to.contain(
        "@TenantConstraint({ accountIndex: 1, constraintIndex: 3, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: 2, aggregateFieldIndex: 0, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
      );
      // count's signature has no leading `field` arg, so its indices are NOT
      // the same as sum's — pin both so a regression collapsing them to a
      // single shared default would fail here.
      const countOut = render(R_COUNT, { schema: TENANT_SCHEMA });
      expect(countOut).to.contain('accountIndex: 0, constraintIndex: 2');
      expect(out).to.not.contain('accountIndex: 0, constraintIndex: 2');
    });
  });

  // Item 1 (row-takeover hole): @TenantPolicy alone validates the tenant VALUE the caller SENDS
  // in the payload — it says nothing about the tenant of the ROW the id targets. Without
  // @TenantConstraint beside it, a caller scoped to tenant A can send `updateById(id: <a tenant B
  // row>, payload: { tenantId: A, … })`: the policy passes (A is in scope) and the B row is
  // updated AND moved into A. Both decorators are required on every update vertical.
  describe('update-by-id vertical — both TenantPolicy (payload) and TenantConstraint (row) are emitted', () => {
    it('resolver: carries TenantPolicy on the payload AND TenantConstraint on the row, with the update-by-id signature indices', () => {
      const out = render(R_UPDATE_BY_ID, { schema: TENANT_SCHEMA });
      // main(payload[0], account[1], constraint?[2], timezone?[3], auditing?[4])
      expect(out).to.contain(
        "@TenantPolicy({ payloadIndex: 0, accountIndex: 1, targetProperty: 'tenantIds', isArray: true, requireProperty: false })",
      );
      expect(out).to.contain(
        "@TenantConstraint({ accountIndex: 1, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: null, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
      );
    });

    // VULN1 (security review, add-tenant-scope-decorators): a write's row-selection constraint
    // becomes the LITERAL WHERE of the update/delete itself, so nullable widening must NEVER
    // apply here — unlike a read, where `nullable: true` correctly makes a NULL-tenant row
    // visible to everyone. update-by-id hardcodes `nullable: false` regardless of the column's
    // declared nullability.
    it('resolver: hardcodes nullable: false even for a nullable tenant column (never widens a write)', () => {
      const out = render(R_UPDATE_BY_ID, { schema: NULLABLE_TENANT_SCHEMA });
      expect(out).to.contain(
        "@TenantConstraint({ accountIndex: 1, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: null, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
      );
      expect(out).to.not.contain('nullable: true');
    });

    it('resolver: emits neither decorator for a non-tenant module', () => {
      const out = render(R_UPDATE_BY_ID, { schema: NON_TENANT_SCHEMA });
      expect(out).to.not.contain('@TenantPolicy(');
      expect(out).to.not.contain('@TenantConstraint(');
    });

    it('controller: carries TenantPolicy on the payload AND TenantConstraint on the row, with the same indices as the resolver', () => {
      const out = render(C_UPDATE_BY_ID, { schema: TENANT_SCHEMA });
      expect(out).to.contain(
        "@TenantPolicy({ payloadIndex: 0, accountIndex: 1, targetProperty: 'tenantIds', isArray: true, requireProperty: false })",
      );
      expect(out).to.contain(
        "@TenantConstraint({ accountIndex: 1, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: null, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
      );
    });
  });

  // Bulk update inserts `queryStatement` between `account` and `constraint`
  // (`main(payload[0], account[1], queryStatement?[2], constraint?[3], …)`), so its
  // constraintIndex is DIFFERENT from update-by-id's — pin both so a regression collapsing them
  // to a shared default would fail here.
  describe('update (bulk) vertical — both TenantPolicy and TenantConstraint are emitted, with the bulk signature indices', () => {
    it('resolver: carries both decorators with constraintIndex shifted by queryStatement', () => {
      const out = render(R_UPDATE_BULK, { schema: TENANT_SCHEMA });
      expect(out).to.contain(
        "@TenantPolicy({ payloadIndex: 0, accountIndex: 1, targetProperty: 'tenantIds', isArray: true, requireProperty: false })",
      );
      expect(out).to.contain(
        "@TenantConstraint({ accountIndex: 1, constraintIndex: 3, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: 2, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
      );
      // DIFFERENT from update-by-id's constraintIndex: 2.
      expect(out).to.not.contain('constraintIndex: 2');
    });

    it('controller: carries both decorators with constraintIndex shifted by queryStatement', () => {
      const out = render(C_UPDATE_BULK, { schema: TENANT_SCHEMA });
      expect(out).to.contain(
        "@TenantPolicy({ payloadIndex: 0, accountIndex: 1, targetProperty: 'tenantIds', isArray: true, requireProperty: false })",
      );
      expect(out).to.contain(
        "@TenantConstraint({ accountIndex: 1, constraintIndex: 3, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: 2, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
      );
      expect(out).to.not.contain('constraintIndex: 2');
    });

    it('emits neither decorator for a non-tenant module', () => {
      const out = render(R_UPDATE_BULK, { schema: NON_TENANT_SCHEMA });
      expect(out).to.not.contain('@TenantPolicy(');
      expect(out).to.not.contain('@TenantConstraint(');
    });
  });

  describe('controllers', () => {
    it('count controller maps POST <bc>/<module>/count', () => {
      const out = render(C_COUNT, { schema: NON_TENANT_SCHEMA });
      expect(out).to.contain("@Controller('iam/tag/count')");
      expect(out).to.contain('private readonly handler: IamCountTagHandler');
    });

    it('tenant-aware count controller imports from the core package and carries the decorator arguments', () => {
      const out = render(C_COUNT, { schema: TENANT_SCHEMA });
      expect(out).to.contain("'@aurorajs.dev/core-back'");
      expect(out).to.not.contain('@api/iam/shared');
      expect(out).to.not.contain('IamAccountResponse');
      expect(out).to.contain(
        "@TenantConstraint({ accountIndex: 0, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: 1, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
      );
      expect(out).to.contain('@CurrentAccount() account: IamAccount');
    });

    it('sum controller takes a body field and dispatches it first', () => {
      const out = render(C_SUM, { schema: NON_TENANT_SCHEMA });
      expect(out).to.contain("@Controller('iam/tag/sum')");
      expect(out).to.contain("@Body('field') field: string");
      assertOrder(out, 'this.handler.main(', 'field,', 'sum controller dispatch');
    });

    it('tenant-aware sum controller carries indices shifted by field, DIFFERENT from count', () => {
      const out = render(C_SUM, { schema: TENANT_SCHEMA });
      expect(out).to.contain(
        "@TenantConstraint({ accountIndex: 1, constraintIndex: 3, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: 2, aggregateFieldIndex: 0, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
      );
    });
  });

  describe('@app handlers for sum/max/min', () => {
    for (const [label, tpl, klass, svc] of [
      ['sum', H_SUM, 'IamSumTagHandler', 'sumService'],
      ['max', H_MAX, 'IamMaxTagHandler', 'maxService'],
      ['min', H_MIN, 'IamMinTagHandler', 'minService'],
    ] as const) {
      it(`${label} handler takes column first and delegates to the service`, () => {
        const out = render(tpl, { schema: NON_TENANT_SCHEMA });
        expect(out).to.contain(`export class ${klass}`);
        expect(out).to.contain('async main(\n    column: string,');
        expect(out).to.contain(`this.${svc}.main(\n      column,`);
      });

      it(`${label} handler adds account AFTER column for a tenant module`, () => {
        const out = render(tpl, { schema: TENANT_SCHEMA });
        assertOrder(out, 'column: string,', 'account: IamAccount', `${label} handler param order`);
        expect(out).to.not.contain('IamAccountResponse');
        // account is NOT forwarded to the service
        expect(out).to.not.contain(`this.${svc.replace('Service', '')}Service.main(\n      column,\n      account`);
      });
    }
  });

  describe('GraphQL SDL', () => {
    it('declares count as Int and sum/max/min as Float with a field arg', () => {
      const out = render(GRAPHQL, { schema: NON_TENANT_SCHEMA, ...ENUMS });
      expect(out).to.match(/iamCountTag\([\s\S]*?\): Int/);
      expect(out).to.match(/iamSumTag\(\s*field: String!/);
      expect(out).to.contain('): Float');
      expect(out).to.contain('iamMaxTag(');
      expect(out).to.contain('iamMinTag(');
    });

    it('omits an excluded aggregation field', () => {
      const out = render(GRAPHQL, { schema: { ...NON_TENANT_SCHEMA, excludedOperations: ['count'] }, ...ENUMS });
      expect(out).to.not.contain('iamCountTag(');
      // siblings remain
      expect(out).to.contain('iamSumTag(');
    });
  });

  describe('barrel registration', () => {
    it('registers the four resolvers and controllers', () => {
      const out = render(INDEX, { schema: NON_TENANT_SCHEMA });
      for (const klass of [
        'IamCountTagResolver', 'IamSumTagResolver', 'IamMaxTagResolver', 'IamMinTagResolver',
        'IamCountTagController', 'IamSumTagController', 'IamMaxTagController', 'IamMinTagController',
      ]) {
        expect(out, `barrel must register ${klass}`).to.contain(klass);
      }
    });

    it('drops an excluded operation from the barrel', () => {
      const out = render(INDEX, { schema: { ...NON_TENANT_SCHEMA, excludedOperations: ['count'] } });
      expect(out).to.not.contain('IamCountTagResolver');
      expect(out).to.not.contain('IamCountTagController');
      expect(out).to.contain('IamSumTagResolver');
    });
  });

  // design D8 (add-tenant-scope-decorators): the generator resolves the
  // aggregate's tenant column by EXACT name, never by prefix.
  describe('getTenantProperty — tenant property resolution (design D8)', () => {
    it('resolves a scalar tenantId (type: id) with the scalar shape', () => {
      const result = getTenantProperty([
        { name: 'id', nullable: false, type: 'id' },
        { name: 'tenantId', nullable: false, type: 'id' },
      ]);
      expect(result).to.deep.equal({ isArray: false, name: 'tenantId', nullable: false });
    });

    it('resolves an array tenantIds (type: array) with the multi-valued shape', () => {
      const result = getTenantProperty([
        { name: 'id', nullable: false, type: 'id' },
        { name: 'tenantIds', nullable: false, type: 'array' },
      ]);
      expect(result).to.deep.equal({ isArray: true, name: 'tenantIds', nullable: false });
    });

    it('resolves tenantIds, NOT tenantRecipientIds, when both are declared (the real message.module.yaml shape)', () => {
      const result = getTenantProperty([
        { name: 'id', nullable: false, type: 'id' },
        { name: 'tenantIds', nullable: false, type: 'array' },
        { name: 'tenantRecipientIds', nullable: false, type: 'array' },
      ]);
      expect(result).to.deep.equal({ isArray: true, name: 'tenantIds', nullable: false });
    });

    it('resolves to undefined when no tenant property is declared', () => {
      const result = getTenantProperty([
        { name: 'id', nullable: false, type: 'id' },
        { name: 'name', nullable: false, type: 'varchar' },
      ]);
      expect(result).to.equal(undefined);
    });

    // item B: blueprint/message/{inbox,message}.module.yaml both declare
    // `tenantIds` as `nullable: true` — the real shape design.md D4 claimed
    // did not exist. The generator must surface that flag, not silently drop it.
    it('resolves nullable: true for a nullable tenant column (the real message/inbox.module.yaml shape)', () => {
      const result = getTenantProperty([
        { name: 'id', nullable: false, type: 'id' },
        { name: 'tenantIds', nullable: true, type: 'array' },
      ]);
      expect(result).to.deep.equal({ isArray: true, name: 'tenantIds', nullable: true });
    });

    it('resolves nullable: false for a non-nullable scalar tenant column', () => {
      const result = getTenantProperty([
        { name: 'id', nullable: false, type: 'id' },
        { name: 'tenantId', nullable: false, type: 'id' },
      ]);
      expect(result).to.deep.equal({ isArray: false, name: 'tenantId', nullable: false });
    });
  });

  // design D8: the abort lives in the generation step that composes template
  // data (back.handler.ts), NEVER inside property-filters.ts — a file of pure
  // predicates must never throw mid-render.
  describe('validateTenantPropertyExists — hasTenant with no tenant property aborts (design D8)', () => {
    it('throws, naming the bounded context, module and expected property, when hasTenant is true and no tenant property is declared', () => {
      const schema = makeTenantPropertyMissingSchema();
      expect(() => validateTenantPropertyExists(schema)).to.throw(/message\/message/);
      expect(() => validateTenantPropertyExists(schema)).to.throw(/tenantId/);
    });

    it('does NOT throw when hasTenant is true and tenantId is declared', () => {
      const schema = makeTenantPropertyMissingSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { name: 'tenantId', nullable: false, type: 'id' },
        ],
      });
      expect(() => validateTenantPropertyExists(schema)).to.not.throw();
    });

    it('does NOT throw when hasTenant is false regardless of properties', () => {
      const schema = makeTenantPropertyMissingSchema({ hasTenant: false });
      expect(() => validateTenantPropertyExists(schema)).to.not.throw();
    });

    describe('generateBackModule — the abort runs BEFORE any file is written', () => {
      let tempDir: string;
      let originalCwd: string;

      beforeEach(() => {
        originalCwd = process.cwd();
        tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-back-module-tenant-property-missing-'));
        process.chdir(tempDir);
      });

      afterEach(() => {
        process.chdir(originalCwd);
        fs.rmSync(tempDir, { force: true, recursive: true });
      });

      it('throws AND writes no @app files for a hasTenant: true module with no tenant property', async () => {
        const schema = makeTenantPropertyMissingSchema();

        let thrown: Error | undefined;
        try {
          await generateBackModule(makeTenantPropertyMissingCtx(schema));
        } catch (error) {
          thrown = error as Error;
        }

        expect(thrown, 'generateBackModule must throw for hasTenant: true with no tenant property').to.exist;
        expect(thrown!.message).to.match(/message\/message/);
        expect(fs.existsSync(path.join('src', '@app'))).to.equal(false);
      });
    });
  });

  // add-tenant-scope-decorators, item A (extended to upsert): both `getRaw`
  // and `upsert` generate a signature with NO `constraint` argument — so
  // phase 6 stripped tenant plumbing from getRaw entirely, and upsert only
  // ever carries `@TenantPolicy()` over the incoming payload, never a
  // `@TenantConstraint()` over the row it resolves to. A `hasTenant: true`
  // module that does NOT exclude one of them would therefore ship a
  // completely unscoped operation. Mirrors `validateMaskedPropertyGetRawExclusion`
  // exactly: a pure function over the schema, called BEFORE any file is written.
  describe('validateTenantAwareNoConstraintOperationsExclusion — hasTenant with getRaw or upsert not excluded aborts', () => {
    it('throws, naming the bounded context, module, tenant column and operation, when hasTenant is true, a tenant property is declared, and getRaw is NOT excluded', () => {
      const schema = makeTenantSchemaWithExclusions([]);
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.throw(/message\/message/);
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.throw(/tenantId/);
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.throw(/getRaw/);
    });

    it('throws, naming the operation as upsert, when getRaw IS excluded but upsert is NOT', () => {
      const schema = makeTenantSchemaWithExclusions(['getRaw']);
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.throw(/message\/message/);
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.throw(/tenantId/);
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.throw(/upsert/);
    });

    it('does NOT throw when BOTH getRaw and upsert ARE excluded', () => {
      const schema = makeTenantSchemaWithExclusions(['getRaw', 'upsert']);
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.not.throw();
    });

    // add-excluded-operation-layers, design D6: the guard needs the operation gone from
    // EVERY layer — a partial exclusion leaves part of the unscoped endpoint emitted.
    it('throws when getRaw is excluded only from the api layer', () => {
      const schema = makeTenantSchemaWithExclusions([{ layers: ['api'], operation: 'getRaw' }, 'upsert']);
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.throw(/getRaw/);
    });

    it('throws when upsert is excluded only from the app layer', () => {
      const schema = makeTenantSchemaWithExclusions(['getRaw', { layers: ['app'], operation: 'upsert' }]);
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.throw(/upsert/);
    });

    it('does NOT throw when getRaw and upsert are excluded from every layer by qualified entries', () => {
      const schema = makeTenantSchemaWithExclusions([
        { layers: ['api', 'app'], operation: 'getRaw' },
        { layers: ['api'], operation: 'upsert' },
        { layers: ['app'], operation: 'upsert' },
      ]);
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.not.throw();
    });

    it('does NOT throw when hasTenant is false regardless of getRaw/upsert exclusion', () => {
      const schema = makeTenantPropertyMissingSchema({
        excludedOperations: [],
        hasTenant: false,
      });
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.not.throw();
    });

    it('does NOT throw when hasTenant is true but no tenant property is declared (validateTenantPropertyExists already covers that abort)', () => {
      const schema = makeTenantPropertyMissingSchema({ excludedOperations: [] });
      expect(() => validateTenantAwareNoConstraintOperationsExclusion(schema)).to.not.throw();
    });

    describe('generateBackModule — the abort runs BEFORE any file is written', () => {
      let tempDir: string;
      let originalCwd: string;

      beforeEach(() => {
        originalCwd = process.cwd();
        tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-back-module-tenant-getraw-'));
        process.chdir(tempDir);
      });

      afterEach(() => {
        process.chdir(originalCwd);
        fs.rmSync(tempDir, { force: true, recursive: true });
      });

      it('throws AND writes no @app files for a hasTenant: true module with a tenant property that does not exclude getRaw', async () => {
        const schema = makeTenantSchemaWithExclusions([]);

        let thrown: Error | undefined;
        try {
          await generateBackModule(makeTenantPropertyMissingCtx(schema));
        } catch (error) {
          thrown = error as Error;
        }

        expect(thrown, 'generateBackModule must throw for hasTenant: true with getRaw not excluded').to.exist;
        expect(thrown!.message).to.match(/message\/message/);
        expect(fs.existsSync(path.join('src', '@app'))).to.equal(false);
      });

      it('throws AND writes no @app files for a hasTenant: true module that excludes getRaw but not upsert', async () => {
        const schema = makeTenantSchemaWithExclusions(['getRaw']);

        let thrown: Error | undefined;
        try {
          await generateBackModule(makeTenantPropertyMissingCtx(schema));
        } catch (error) {
          thrown = error as Error;
        }

        expect(thrown, 'generateBackModule must throw for hasTenant: true with upsert not excluded').to.exist;
        expect(thrown!.message).to.match(/message\/message/);
        expect(thrown!.message).to.match(/upsert/);
        expect(fs.existsSync(path.join('src', '@app'))).to.equal(false);
      });

    });
  });

  // Judgment-day round 1 (WARNING, both judges agreed): hasTenant: true unconditionally emits
  // @CurrentAccount() with no @Auth(...) guard to populate it when hasOAuth is false, and this
  // project wires no global APP_GUARD — every request would 500. Mirrors
  // validateTenantPropertyExists exactly: a pure function over the schema, called BEFORE any
  // file is written.
  describe('validateTenantRequiresOAuth — hasTenant: true with hasOAuth: false aborts', () => {
    it('throws, naming the bounded context and module, when hasTenant is true and hasOAuth is false', () => {
      const schema = makeTenantPropertyMissingSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { name: 'tenantId', nullable: false, type: 'id' },
        ],
        hasOAuth: false,
      });
      expect(() => validateTenantRequiresOAuth(schema)).to.throw(/message\/message/);
      expect(() => validateTenantRequiresOAuth(schema)).to.throw(/hasOAuth/);
    });

    it('does NOT throw when hasTenant is true and hasOAuth is true', () => {
      const schema = makeTenantPropertyMissingSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          { name: 'tenantId', nullable: false, type: 'id' },
        ],
        hasOAuth: true,
      });
      expect(() => validateTenantRequiresOAuth(schema)).to.not.throw();
    });

    it('does NOT throw when hasTenant is false regardless of hasOAuth', () => {
      const schema = makeTenantPropertyMissingSchema({ hasOAuth: false, hasTenant: false });
      expect(() => validateTenantRequiresOAuth(schema)).to.not.throw();
    });

    describe('generateBackModule — the abort runs BEFORE any file is written', () => {
      let tempDir: string;
      let originalCwd: string;

      beforeEach(() => {
        originalCwd = process.cwd();
        tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-back-module-tenant-requires-oauth-'));
        process.chdir(tempDir);
      });

      afterEach(() => {
        process.chdir(originalCwd);
        fs.rmSync(tempDir, { force: true, recursive: true });
      });

      it('throws AND writes no @app files for a hasTenant: true, hasOAuth: false module', async () => {
        const schema = makeTenantSchemaWithExclusions(['getRaw', 'upsert']);
        schema.hasOAuth = false;

        let thrown: Error | undefined;
        try {
          await generateBackModule(makeTenantPropertyMissingCtx(schema));
        } catch (error) {
          thrown = error as Error;
        }

        expect(thrown, 'generateBackModule must throw for hasTenant: true with hasOAuth: false').to.exist;
        // Pins the `[tenant-requires-oauth ERROR]` tag, not just a module-path substring that any
        // unrelated earlier failure sharing the same `message/message` fixture could also satisfy.
        expect(thrown!.message).to.match(/\[tenant-requires-oauth ERROR\]/);
        expect(thrown!.message).to.match(/message\/message/);
        expect(fs.existsSync(path.join('src', '@app'))).to.equal(false);
      });
    });
  });
});
