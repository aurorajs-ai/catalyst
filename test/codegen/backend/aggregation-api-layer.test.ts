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
import path from 'node:path';

import { PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

// The full SDL template walks relationship/property kinds, so it needs the
// enum namespaces that buildOptions injects in real generation.
const ENUMS = { propertyType: PROPERTY_TYPE, relationshipType: RELATIONSHIP_TYPE };

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const TENANT_SCHEMA = {
  aggregateName: 'MessageMessage',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    { maxLength: 255, name: 'subject', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'message',
  hasOAuth: true,
  hasTenant: true,
  moduleName: 'message',
  moduleNames: 'messages',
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
      expect(out).to.contain('@TenantConstraint()');
      expect(out).to.contain('@CurrentAccount() account: IamAccountResponse');
    });

    it('emits no account for a non-tenant module', () => {
      const out = render(R_COUNT, { schema: NON_TENANT_SCHEMA });
      expect(out).to.not.contain('@CurrentAccount()');
      expect(out).to.not.contain('@TenantConstraint()');
      expect(out).to.not.contain('IamAccountResponse');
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
  });

  describe('controllers', () => {
    it('count controller maps POST <bc>/<module>/count', () => {
      const out = render(C_COUNT, { schema: NON_TENANT_SCHEMA });
      expect(out).to.contain("@Controller('iam/tag/count')");
      expect(out).to.contain('private readonly handler: IamCountTagHandler');
    });

    it('sum controller takes a body field and dispatches it first', () => {
      const out = render(C_SUM, { schema: NON_TENANT_SCHEMA });
      expect(out).to.contain("@Controller('iam/tag/sum')");
      expect(out).to.contain("@Body('field') field: string");
      assertOrder(out, 'this.handler.main(', 'field,', 'sum controller dispatch');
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
        assertOrder(out, 'column: string,', 'account: IamAccountResponse', `${label} handler param order`);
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
});
