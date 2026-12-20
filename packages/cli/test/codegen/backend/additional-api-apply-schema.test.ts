/**
 * Backend codegen — @ApplySchema on additional-API mutation handlers.
 *
 * Verifies that the additional-API handler template emits, on the MUTATION
 * (`!isQuery`) branch only, `@ApplySchema({ schema: <Aggregate>FieldSchema,
 * operation: 'update' })` above `main()`, together with the two imports it
 * requires (`ApplySchema` from the core package, `<Aggregate>FieldSchema`
 * from the module's `domain` sub-barrel) and a guiding comment naming the
 * three edits that belong to the developer. The QUERY branch emits none of
 * it. No `payloadIndex` is ever emitted, and the emitted decorator line is
 * byte-identical whether or not the module declares `hasTenant`.
 */

import { expect } from 'chai';
import path from 'node:path';

import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.ts';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const AA_HANDLER = templatePath(
  'backend', 'additional-@app', '__module_name__', 'application',
  '__additional_api_action__',
  '__additional_api_name__.handler.ts.eta',
);

const TENANT_SCHEMA = {
  aggregateName: 'MessageMessage',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    { maxLength: 255, name: 'subject', nullable: false, type: 'varchar' },
    { name: 'tenantId', nullable: false, type: 'id' },
  ],
  boundedContextName: 'message',
  hasTenant: true,
  moduleName: 'message',
  moduleNames: 'messages',
};

const NON_TENANT_SCHEMA = {
  ...TENANT_SCHEMA,
  hasTenant: false,
};

const MUTATION_API = {
  httpMethod: 'post',
  path: '/message/message/process/single',
  resolverType: 'mutation',
} as const;

const QUERY_API = {
  httpMethod: 'get',
  path: '/message/message/get/summary',
  resolverType: 'query',
} as const;

const EXPECTED_DECORATOR = "@ApplySchema({ schema: MessageMessageFieldSchema, operation: 'update' })";

describe('backend codegen — additional-api @ApplySchema emission', () => {
  describe('mutation branch: decorator, imports and guiding comment', () => {
    it('emits @ApplySchema({ schema, operation: \'update\' }) above main()', () => {
      const out = render(AA_HANDLER, {
        currentAdditionalApi: MUTATION_API,
        schema: TENANT_SCHEMA,
      });
      expect(out).to.include(EXPECTED_DECORATOR);
      const decoratorIdx = out.indexOf(EXPECTED_DECORATOR);
      const mainIdx = out.indexOf('async main(');
      expect(decoratorIdx, 'decorator must be emitted').to.be.greaterThan(-1);
      expect(mainIdx, 'async main( must be emitted').to.be.greaterThan(-1);
      expect(decoratorIdx, 'decorator must sit above main()').to.be.lessThan(mainIdx);
    });

    it('imports ApplySchema from the core package', () => {
      const out = render(AA_HANDLER, {
        currentAdditionalApi: MUTATION_API,
        schema: TENANT_SCHEMA,
      });
      expect(out).to.match(/import\s*\{[^}]*\bApplySchema\b[^}]*\}\s*from\s*'@aurorajs\.dev\/core-back'/);
      const coreBackImportLines = out
        .split('\n')
        .filter((line) => line.includes("from '@aurorajs.dev/core-back'"));
      expect(coreBackImportLines, 'the core-back import must not be duplicated').to.have.lengthOf(1);
    });

    it('imports the aggregate FieldSchema from the module\'s domain sub-barrel', () => {
      const out = render(AA_HANDLER, {
        currentAdditionalApi: MUTATION_API,
        schema: TENANT_SCHEMA,
      });
      expect(out).to.match(/import\s*\{[^}]*\bMessageMessageFieldSchema\b[^}]*\}\s*from\s*'@app\/message\/message\/domain\/index\.js'/);
      const domainImportLines = out.split('\n').filter((line) => line.includes("/domain/index.js'"));
      expect(domainImportLines, 'the module domain import must not be duplicated').to.have.lengthOf(1);
    });

    it('emits a guiding comment immediately above the decorator naming the developer\'s three edits', () => {
      const out = render(AA_HANDLER, {
        currentAdditionalApi: MUTATION_API,
        schema: TENANT_SCHEMA,
      });
      const decoratorIdx = out.indexOf(EXPECTED_DECORATOR);
      expect(decoratorIdx, 'decorator must be emitted').to.be.greaterThan(-1);
      const before = out.slice(0, decoratorIdx);
      const commentLines = before.trimEnd().split('\n').slice(-6).join('\n');
      expect(commentLines).to.include('operation');
      expect(commentLines).to.include("'create'");
      expect(commentLines).to.include('payloadIndex');
      expect(commentLines).to.include('remove the decorator');
    });

    it('emits the decorator with no payloadIndex option, and never the array form', () => {
      const out = render(AA_HANDLER, {
        currentAdditionalApi: MUTATION_API,
        schema: TENANT_SCHEMA,
      });
      // EXPECTED_DECORATOR is the exact object-form string with no payloadIndex —
      // the guiding comment separately names `payloadIndex` as an instructional
      // token for the developer, so the negative check is scoped to the decorator
      // call itself, not the whole rendered output.
      const decoratorLine = out
        .split('\n')
        .find((line) => line.trim().startsWith('@ApplySchema('));
      expect(decoratorLine, 'decorator line must be emitted').to.equal(
        `  ${EXPECTED_DECORATOR}`,
      );
      expect(out).to.not.include('@ApplySchema(MessageMessageFieldSchema)');
    });
  });

  describe('query branch: no @ApplySchema, no @Sanitize, no FieldSchema import', () => {
    it('emits no @ApplySchema and no @Sanitize decorator in any form', () => {
      const out = render(AA_HANDLER, {
        currentAdditionalApi: QUERY_API,
        schema: TENANT_SCHEMA,
      });
      expect(out).to.not.include('@ApplySchema');
      expect(out).to.not.include('@Sanitize');
    });

    it('imports no <Aggregate>FieldSchema', () => {
      const out = render(AA_HANDLER, {
        currentAdditionalApi: QUERY_API,
        schema: TENANT_SCHEMA,
      });
      expect(out).to.not.include('MessageMessageFieldSchema');
    });
  });

  describe('the emitted decorator is identical with and without hasTenant', () => {
    it('the decorator line is byte-identical between hasTenant: true and hasTenant: false', () => {
      const outTenant = render(AA_HANDLER, {
        currentAdditionalApi: MUTATION_API,
        schema: TENANT_SCHEMA,
      });
      const outNonTenant = render(AA_HANDLER, {
        currentAdditionalApi: MUTATION_API,
        schema: NON_TENANT_SCHEMA,
      });
      expect(outTenant).to.include(EXPECTED_DECORATOR);
      expect(outNonTenant).to.include(EXPECTED_DECORATOR);

      const decoratorLineTenant = outTenant
        .split('\n')
        .find((line) => line.trim().startsWith('@ApplySchema('));
      const decoratorLineNonTenant = outNonTenant
        .split('\n')
        .find((line) => line.trim().startsWith('@ApplySchema('));
      expect(decoratorLineTenant, 'tenant decorator line must be emitted').to.be.a('string');
      expect(decoratorLineNonTenant, 'non-tenant decorator line must be emitted').to.be.a('string');
      expect(decoratorLineTenant).to.equal(decoratorLineNonTenant);
    });

    it('payload is the first parameter of main() in both shapes, so payloadIndex default of 0 addresses the payload', () => {
      const outTenant = render(AA_HANDLER, {
        currentAdditionalApi: MUTATION_API,
        schema: TENANT_SCHEMA,
      });
      const outNonTenant = render(AA_HANDLER, {
        currentAdditionalApi: MUTATION_API,
        schema: NON_TENANT_SCHEMA,
      });
      const mainSignatureTenant = outTenant.slice(outTenant.indexOf('async main('));
      const payloadIdx = mainSignatureTenant.indexOf('payload:');
      const accountIdx = mainSignatureTenant.indexOf('account: IamAccount');
      expect(payloadIdx, 'payload: must be present').to.be.greaterThan(-1);
      expect(accountIdx, 'account: IamAccount must be present when hasTenant').to.be.greaterThan(-1);
      expect(payloadIdx).to.be.lessThan(accountIdx);

      const mainSignatureNonTenant = outNonTenant.slice(outNonTenant.indexOf('async main('));
      expect(mainSignatureNonTenant.indexOf('payload:')).to.be.greaterThan(-1);
      expect(mainSignatureNonTenant).to.not.include('account: IamAccount');
    });
  });
});
