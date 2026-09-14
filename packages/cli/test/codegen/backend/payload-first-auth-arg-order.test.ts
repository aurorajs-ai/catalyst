/**
 * Backend codegen — payload-first argument order for hasTenant write endpoints.
 *
 * Verifies that, for hasTenant: true modules, every generated write endpoint
 * (create single/bulk, update-by-id, update bulk, upsert, and the additional-api
 * mutation scaffold) places `payload` BEFORE `account`/`@CurrentAccount()` in:
 *   - the `main(...)` parameter list of the resolver/controller/handler
 *   - the `this.handler.main(...)` dispatch call (resolver/controller)
 *
 * Also verifies:
 *   - Handlers emit `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: '...' })` in OBJECT
 *     form (mandatory-schema-decorator-operation), never the array form, and never `payloadIndex`
 *   - hasTenant: false → no `account` parameter emitted at all
 *   - `@TenantPolicy()` is still present on write resolvers/controllers
 *   - Additional-api query branch keeps `account` first (no payload, no @ApplySchema)
 */

import { expect } from 'chai';
import path from 'node:path';

import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.js';

// ---------------------------------------------------------------------------
// Helper: build a minimal hasTenant schema
// ---------------------------------------------------------------------------

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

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
  aggregateName: 'IamTag',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

// ---------------------------------------------------------------------------
// Template paths for the 15 write templates
// ---------------------------------------------------------------------------

// --- Resolvers (5) ---
const R_CREATE = templatePath(
  'backend', '@api', '__module_name__', 'resolvers',
  '__bounded_context_name__-create-__module_name__.resolver.ts.eta',
);
const R_CREATE_BULK = templatePath(
  'backend', '@api', '__module_name__', 'resolvers',
  '__bounded_context_name__-create-__module_names__.resolver.ts.eta',
);
const R_UPDATE_BY_ID = templatePath(
  'backend', '@api', '__module_name__', 'resolvers',
  '__bounded_context_name__-update-__module_name__-by-id.resolver.ts.eta',
);
const R_UPDATE_BULK = templatePath(
  'backend', '@api', '__module_name__', 'resolvers',
  '__bounded_context_name__-update-__module_names__.resolver.ts.eta',
);
const R_UPSERT = templatePath(
  'backend', '@api', '__module_name__', 'resolvers',
  '__bounded_context_name__-upsert-__module_name__.resolver.ts.eta',
);

// --- Controllers (5) ---
const C_CREATE = templatePath(
  'backend', '@api', '__module_name__', 'controllers',
  '__bounded_context_name__-create-__module_name__.controller.ts.eta',
);
const C_CREATE_BULK = templatePath(
  'backend', '@api', '__module_name__', 'controllers',
  '__bounded_context_name__-create-__module_names__.controller.ts.eta',
);
const C_UPDATE_BY_ID = templatePath(
  'backend', '@api', '__module_name__', 'controllers',
  '__bounded_context_name__-update-__module_name__-by-id.controller.ts.eta',
);
const C_UPDATE_BULK = templatePath(
  'backend', '@api', '__module_name__', 'controllers',
  '__bounded_context_name__-update-__module_names__.controller.ts.eta',
);
const C_UPSERT = templatePath(
  'backend', '@api', '__module_name__', 'controllers',
  '__bounded_context_name__-upsert-__module_name__.controller.ts.eta',
);

// --- Handlers (5) ---
const H_CREATE = templatePath(
  'backend', '@app', '__module_name__', 'application', 'create',
  '__bounded_context_name__-create-__module_name__.handler.ts.eta',
);
const H_CREATE_BULK = templatePath(
  'backend', '@app', '__module_name__', 'application', 'create',
  '__bounded_context_name__-create-__module_names__.handler.ts.eta',
);
const H_UPDATE_BY_ID = templatePath(
  'backend', '@app', '__module_name__', 'application', 'update',
  '__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta',
);
const H_UPDATE_BULK = templatePath(
  'backend', '@app', '__module_name__', 'application', 'update',
  '__bounded_context_name__-update-__module_names__.handler.ts.eta',
);
const H_UPSERT = templatePath(
  'backend', '@app', '__module_name__', 'application', 'upsert',
  '__bounded_context_name__-upsert-__module_name__.handler.ts.eta',
);

// --- Additional-api (3) ---
const AA_HANDLER = templatePath(
  'backend', 'additional-@app', '__module_name__', 'application',
  '__additional_api_action__',
  '__additional_api_name__.handler.ts.eta',
);
const AA_RESOLVER = templatePath(
  'backend', 'additional-@api', '__module_name__', 'resolvers',
  '__additional_api_name__.resolver.ts.eta',
);
const AA_CONTROLLER = templatePath(
  'backend', 'additional-@api', '__module_name__', 'controllers',
  '__additional_api_name__.controller.ts.eta',
);

// ---------------------------------------------------------------------------
// Additional-api helpers: two minimal api descriptors
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Helper: assert payload appears before account in a block
// ---------------------------------------------------------------------------

/**
 * Asserts that `payloadToken` appears before `accountToken` inside `text`.
 * Used for both the param list and the handler dispatch call.
 */
function assertPayloadBeforeAccount(
  text: string,
  payloadToken: string,
  accountToken: string,
  context: string,
): void {
  const payloadIdx = text.indexOf(payloadToken);
  const accountIdx = text.indexOf(accountToken);
  expect(payloadIdx, `${context}: payloadToken '${payloadToken}' not found`).to.be.greaterThan(-1);
  expect(accountIdx, `${context}: accountToken '${accountToken}' not found`).to.be.greaterThan(-1);
  expect(
    payloadIdx,
    `${context}: '${payloadToken}' must appear BEFORE '${accountToken}'`,
  ).to.be.lessThan(accountIdx);
}

// ---------------------------------------------------------------------------
// Task 1.2 — Resolvers de escritura (5)
// ---------------------------------------------------------------------------

describe('backend codegen — payload-first auth arg order', () => {
  describe('task 1.2: write resolvers emit payload before account', () => {
    const resolverTemplates: Array<{ label: string; tpl: string }> = [
      { label: 'create-single resolver', tpl: R_CREATE },
      { label: 'create-bulk resolver',   tpl: R_CREATE_BULK },
      { label: 'update-by-id resolver',  tpl: R_UPDATE_BY_ID },
      { label: 'update-bulk resolver',   tpl: R_UPDATE_BULK },
      { label: 'upsert resolver',        tpl: R_UPSERT },
    ];

    for (const { label, tpl } of resolverTemplates) {
      it(`${label}: @Args('payload') payload precedes @CurrentAccount() in main() signature`, () => {
        const out = render(tpl, { schema: TENANT_SCHEMA });
        assertPayloadBeforeAccount(
          out,
          "@Args('payload') payload",
          '@CurrentAccount() account',
          `${label} — main() signature`,
        );
      });

      it(`${label}: this.handler.main(...) lists payload before account`, () => {
        const out = render(tpl, { schema: TENANT_SCHEMA });
        assertPayloadBeforeAccount(
          out,
          'payload,',
          'account,',
          `${label} — handler dispatch call`,
        );
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Task 1.3 — Controllers de escritura (5)
  // ---------------------------------------------------------------------------

  describe('task 1.3: write controllers emit payload before account', () => {
    it('create-single controller: @Body() payload precedes @CurrentAccount() in main() signature', () => {
      const out = render(C_CREATE, { schema: TENANT_SCHEMA });
      assertPayloadBeforeAccount(
        out, '@Body() payload', '@CurrentAccount() account',
        'create-single controller — main() signature',
      );
    });

    it('create-single controller: this.handler.main(...) lists payload before account', () => {
      const out = render(C_CREATE, { schema: TENANT_SCHEMA });
      assertPayloadBeforeAccount(
        out, 'payload,', 'account,',
        'create-single controller — handler dispatch',
      );
    });

    it('create-bulk controller: @Body() payload precedes @CurrentAccount() in main() signature', () => {
      const out = render(C_CREATE_BULK, { schema: TENANT_SCHEMA });
      assertPayloadBeforeAccount(
        out, '@Body() payload', '@CurrentAccount() account',
        'create-bulk controller — main() signature',
      );
    });

    it('create-bulk controller: this.handler.main(...) lists payload before account', () => {
      const out = render(C_CREATE_BULK, { schema: TENANT_SCHEMA });
      assertPayloadBeforeAccount(
        out, 'payload,', 'account,',
        'create-bulk controller — handler dispatch',
      );
    });

    it('update-by-id controller: @Body() payload precedes @CurrentAccount() in main() signature', () => {
      const out = render(C_UPDATE_BY_ID, { schema: TENANT_SCHEMA });
      assertPayloadBeforeAccount(
        out, '@Body() payload', '@CurrentAccount() account',
        'update-by-id controller — main() signature',
      );
    });

    it('update-by-id controller: this.handler.main(...) lists payload before account', () => {
      const out = render(C_UPDATE_BY_ID, { schema: TENANT_SCHEMA });
      assertPayloadBeforeAccount(
        out, 'payload,', 'account,',
        'update-by-id controller — handler dispatch',
      );
    });

    it('update-bulk controller: @Body(\'payload\') payload precedes @CurrentAccount() in main() signature', () => {
      const out = render(C_UPDATE_BULK, { schema: TENANT_SCHEMA });
      assertPayloadBeforeAccount(
        out, "@Body('payload') payload", '@CurrentAccount() account',
        'update-bulk controller — main() signature',
      );
    });

    it('update-bulk controller: this.handler.main(...) lists payload before account', () => {
      const out = render(C_UPDATE_BULK, { schema: TENANT_SCHEMA });
      assertPayloadBeforeAccount(
        out, 'payload,', 'account,',
        'update-bulk controller — handler dispatch',
      );
    });

    it('upsert controller: @Body() payload precedes @CurrentAccount() in main() signature', () => {
      const out = render(C_UPSERT, { schema: TENANT_SCHEMA });
      assertPayloadBeforeAccount(
        out, '@Body() payload', '@CurrentAccount() account',
        'upsert controller — main() signature',
      );
    });

    it('upsert controller: this.handler.main(...) lists payload before account', () => {
      const out = render(C_UPSERT, { schema: TENANT_SCHEMA });
      assertPayloadBeforeAccount(
        out, 'payload,', 'account,',
        'upsert controller — handler dispatch',
      );
    });
  });

  // ---------------------------------------------------------------------------
  // Task 1.4 — Handlers de escritura (5)
  // ---------------------------------------------------------------------------

  describe('task 1.4: write handlers emit payload before account in main() signature', () => {
    const handlerTemplates: Array<{ label: string; tpl: string }> = [
      { label: 'create-single handler', tpl: H_CREATE },
      { label: 'create-bulk handler',   tpl: H_CREATE_BULK },
      { label: 'update-by-id handler',  tpl: H_UPDATE_BY_ID },
      { label: 'update-bulk handler',   tpl: H_UPDATE_BULK },
      { label: 'upsert handler',        tpl: H_UPSERT },
    ];

    for (const { label, tpl } of handlerTemplates) {
      it(`${label}: payload precedes account: IamAccount in main() signature`, () => {
        const out = render(tpl, { schema: TENANT_SCHEMA });
        assertPayloadBeforeAccount(
          out, 'payload:', 'account: IamAccount',
          `${label} — main() signature`,
        );
      });

      it(`${label}: @ApplySchema present in OBJECT form, never the array form`, () => {
        const out = render(tpl, { schema: TENANT_SCHEMA });
        expect(out).to.include('@ApplySchema({ schema: MessageMessageFieldSchema, operation:');
        // Array form no longer compiles against the decorator (mandatory-schema-decorator-operation)
        expect(out).to.not.include('@ApplySchema(MessageMessageFieldSchema)');
      });

      it(`${label}: NO payloadIndex emitted`, () => {
        const out = render(tpl, { schema: TENANT_SCHEMA });
        expect(out).to.not.include('payloadIndex');
      });
    }

    it('create-bulk handler: payload is typed as Input[] (array at index 0)', () => {
      const out = render(H_CREATE_BULK, { schema: TENANT_SCHEMA });
      // The payload param should be Input[] and come before account
      expect(out).to.match(/payload:.*Input\[\]/);
      assertPayloadBeforeAccount(
        out, 'payload:', 'account: IamAccount',
        'create-bulk handler — main() signature (bulk array first)',
      );
    });
  });

  // ---------------------------------------------------------------------------
  // Task 1.5 — Negative gate: hasTenant: false → NO account parameter
  // ---------------------------------------------------------------------------

  describe('task 1.5: hasTenant false → no account or @CurrentAccount emitted', () => {
    const allTemplates: Array<{ label: string; tpl: string }> = [
      { label: 'create resolver',        tpl: R_CREATE },
      { label: 'create-bulk resolver',   tpl: R_CREATE_BULK },
      { label: 'update-by-id resolver',  tpl: R_UPDATE_BY_ID },
      { label: 'update-bulk resolver',   tpl: R_UPDATE_BULK },
      { label: 'upsert resolver',        tpl: R_UPSERT },
      { label: 'create controller',      tpl: C_CREATE },
      { label: 'create-bulk controller', tpl: C_CREATE_BULK },
      { label: 'update-by-id ctrl',      tpl: C_UPDATE_BY_ID },
      { label: 'update-bulk controller', tpl: C_UPDATE_BULK },
      { label: 'upsert controller',      tpl: C_UPSERT },
      { label: 'create handler',         tpl: H_CREATE },
      { label: 'create-bulk handler',    tpl: H_CREATE_BULK },
      { label: 'update-by-id handler',   tpl: H_UPDATE_BY_ID },
      { label: 'update-bulk handler',    tpl: H_UPDATE_BULK },
      { label: 'upsert handler',         tpl: H_UPSERT },
    ];

    for (const { label, tpl } of allTemplates) {
      it(`${label}: no 'account' param when hasTenant: false`, () => {
        const out = render(tpl, { schema: NON_TENANT_SCHEMA });
        expect(out, `${label} must not emit 'account: IamAccount'`).to.not.include('account: IamAccount');
        expect(out, `${label} must not emit '@CurrentAccount()'`).to.not.include('@CurrentAccount()');
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Task 1.6 — Method decorators intact: @TenantPolicy() still present
  // ---------------------------------------------------------------------------

  describe('task 1.6: @TenantPolicy() still present on write resolvers/controllers', () => {
    // CREATE/upsert keep the safe default (requireProperty omitted → true): the tenant value
    // decides where the row is BORN, so its absence is never harmless.
    const createStyleTransports: Array<{ label: string; tpl: string }> = [
      { label: 'create resolver',        tpl: R_CREATE },
      { label: 'create-bulk resolver',   tpl: R_CREATE_BULK },
      { label: 'upsert resolver',        tpl: R_UPSERT },
      { label: 'create controller',      tpl: C_CREATE },
      { label: 'create-bulk controller', tpl: C_CREATE_BULK },
      { label: 'upsert controller',      tpl: C_UPSERT },
    ];

    for (const { label, tpl } of createStyleTransports) {
      it(`${label}: @TenantPolicy(...) emitted for hasTenant: true, carrying explicit indices (design D5)`, () => {
        const out = render(tpl, { schema: TENANT_SCHEMA });
        expect(out, `${label} must emit @TenantPolicy(...)`).to.include(
          "@TenantPolicy({ payloadIndex: 0, accountIndex: 1, targetProperty: 'tenantId', isArray: false })",
        );
      });
    }

    // UPDATE (by-id and bulk) additionally emit `requireProperty: false` (FIX 2, judgment-day
    // round 1): the row is already scoped by @TenantConstraint, so an update that omits the
    // tenant property means "do not touch it" rather than "reject as a bad request".
    const updateStyleTransports: Array<{ label: string; tpl: string }> = [
      { label: 'update-by-id resolver',  tpl: R_UPDATE_BY_ID },
      { label: 'update-bulk resolver',   tpl: R_UPDATE_BULK },
      { label: 'update-by-id ctrl',      tpl: C_UPDATE_BY_ID },
      { label: 'update-bulk controller', tpl: C_UPDATE_BULK },
    ];

    for (const { label, tpl } of updateStyleTransports) {
      it(`${label}: @TenantPolicy(...) emitted with requireProperty: false (an absent tenant property is a no-op, not a rejection)`, () => {
        const out = render(tpl, { schema: TENANT_SCHEMA });
        expect(out, `${label} must emit @TenantPolicy(..., requireProperty: false)`).to.include(
          "@TenantPolicy({ payloadIndex: 0, accountIndex: 1, targetProperty: 'tenantId', isArray: false, requireProperty: false })",
        );
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Task 1.7 — Additional-api dual-branch
  // ---------------------------------------------------------------------------

  describe('task 1.7: additional-api mutation branch is payload-first; query branch keeps account first', () => {
    describe('mutation branch — handler', () => {
      it('payload precedes account: IamAccount in main() signature', () => {
        const out = render(AA_HANDLER, {
          currentAdditionalApi: MUTATION_API,
          schema: TENANT_SCHEMA,
        });
        assertPayloadBeforeAccount(
          out, 'payload:', 'account: IamAccount',
          'additional-api mutation handler — main() signature',
        );
      });
    });

    describe('mutation branch — resolver', () => {
      it('@Args(\'payload\') payload precedes @CurrentAccount() account in main() signature', () => {
        const out = render(AA_RESOLVER, {
          currentAdditionalApi: MUTATION_API,
          schema: TENANT_SCHEMA,
        });
        assertPayloadBeforeAccount(
          out, "@Args('payload') payload", '@CurrentAccount() account',
          'additional-api mutation resolver — main() signature',
        );
      });

      it('this.handler.main(...) lists payload before account', () => {
        const out = render(AA_RESOLVER, {
          currentAdditionalApi: MUTATION_API,
          schema: TENANT_SCHEMA,
        });
        assertPayloadBeforeAccount(
          out, 'payload,', 'account,',
          'additional-api mutation resolver — handler dispatch',
        );
      });
    });

    describe('mutation branch — controller', () => {
      it('@Body() payload precedes @CurrentAccount() account in main() signature', () => {
        const out = render(AA_CONTROLLER, {
          currentAdditionalApi: MUTATION_API,
          schema: TENANT_SCHEMA,
        });
        assertPayloadBeforeAccount(
          out, '@Body() payload', '@CurrentAccount() account',
          'additional-api mutation controller — main() signature',
        );
      });

      it('this.handler.main(...) lists payload before account', () => {
        const out = render(AA_CONTROLLER, {
          currentAdditionalApi: MUTATION_API,
          schema: TENANT_SCHEMA,
        });
        assertPayloadBeforeAccount(
          out, 'payload,', 'account,',
          'additional-api mutation controller — handler dispatch',
        );
      });
    });

    describe('query branch — account must remain first (no payload, no @ApplySchema)', () => {
      it('query handler: account: IamAccount is first arg, no payload param', () => {
        const out = render(AA_HANDLER, {
          currentAdditionalApi: QUERY_API,
          schema: TENANT_SCHEMA,
        });
        expect(out).to.include('account: IamAccount');
        // queryStatement follows account; payload is never emitted in the query branch
        const accountIdx = out.indexOf('account: IamAccount');
        const queryIdx   = out.indexOf('queryStatement');
        expect(accountIdx).to.be.greaterThan(-1);
        expect(queryIdx).to.be.greaterThan(-1);
        expect(accountIdx).to.be.lessThan(queryIdx);
        expect(out).to.not.include('@ApplySchema');
      });

      it('query resolver: @CurrentAccount() account is first arg, no @Args(\'payload\')', () => {
        const out = render(AA_RESOLVER, {
          currentAdditionalApi: QUERY_API,
          schema: TENANT_SCHEMA,
        });
        expect(out).to.include('@CurrentAccount() account');
        expect(out).to.not.include("@Args('payload')");
        const accountIdx = out.indexOf('@CurrentAccount() account');
        const queryIdx   = out.indexOf("@Args('query')");
        expect(accountIdx).to.be.greaterThan(-1);
        expect(queryIdx).to.be.greaterThan(-1);
        expect(accountIdx).to.be.lessThan(queryIdx);
      });

      it('query controller: @CurrentAccount() account is first arg, no @Body() payload', () => {
        const out = render(AA_CONTROLLER, {
          currentAdditionalApi: QUERY_API,
          schema: TENANT_SCHEMA,
        });
        expect(out).to.include('@CurrentAccount() account');
        // query branch emits @Body('query') / @Body('constraint'), never @Body() payload
        expect(out).to.not.include('@Body() payload');
        const accountIdx = out.indexOf('@CurrentAccount() account');
        const queryIdx   = out.indexOf("@Body('query')");
        expect(accountIdx).to.be.greaterThan(-1);
        expect(queryIdx).to.be.greaterThan(-1);
        expect(accountIdx).to.be.lessThan(queryIdx);
      });
    });
  });

  // ---------------------------------------------------------------------------
  // Task 3 adaptation — render()-based verification with a realistic hasTenant schema
  // (Replaces the pnpm build + dev-runner scratch generation from task 3.1–3.2,
  //  to comply with the "Never build after changes" rule in CLAUDE.md.)
  // ---------------------------------------------------------------------------

  describe('task 3 adaptation: realistic hasTenant schema render verification', () => {
    const REALISTIC_TENANT_SCHEMA = {
      aggregateName: 'MessageMessage',
      aggregateProperties: [
        { maxLength: 36, name: 'id', nullable: false, type: 'id' },
        { maxLength: 255, name: 'subject', nullable: false, type: 'varchar' },
        { maxLength: 4096, name: 'body', nullable: true, type: 'text' },
        {
          name: 'tenantId',
          nullable: false,
          relationship: {
            aggregateName: 'IamTenant',
            avoidConstraint: false,
            field: 'tenant',
            modulePath: 'iam/tenant',
            type: 'many-to-one',
          },
          type: 'id',
        },
      ],
      boundedContextName: 'message',
      hasTenant: true,
      moduleName: 'message',
      moduleNames: 'messages',
    };

    it('create handler emits main(payload, account, meta) — payload at index 0', () => {
      const out = render(H_CREATE, { schema: REALISTIC_TENANT_SCHEMA });
      // The full signature line: payload before account
      assertPayloadBeforeAccount(
        out, 'payload:', 'account: IamAccount',
        'realistic hasTenant create handler — main() signature',
      );
      // @ApplySchema in object form with an explicit operation (mandatory-schema-decorator-operation)
      expect(out).to.include("@ApplySchema({ schema: MessageMessageFieldSchema, operation: 'create' })");
      expect(out).to.not.include('payloadIndex');
    });

    it('create resolver calls this.handler.main(payload, account, ...)', () => {
      const out = render(R_CREATE, { schema: REALISTIC_TENANT_SCHEMA });
      // param list: @Args('payload') payload BEFORE @CurrentAccount() account
      assertPayloadBeforeAccount(
        out, "@Args('payload') payload", '@CurrentAccount() account',
        'realistic hasTenant create resolver — param list',
      );
      // dispatch: payload before account
      assertPayloadBeforeAccount(
        out, 'payload,', 'account,',
        'realistic hasTenant create resolver — handler dispatch',
      );
    });

    it('create controller calls this.handler.main(payload, account, ...)', () => {
      const out = render(C_CREATE, { schema: REALISTIC_TENANT_SCHEMA });
      assertPayloadBeforeAccount(
        out, '@Body() payload', '@CurrentAccount() account',
        'realistic hasTenant create controller — param list',
      );
      assertPayloadBeforeAccount(
        out, 'payload,', 'account,',
        'realistic hasTenant create controller — handler dispatch',
      );
    });
  });
});
