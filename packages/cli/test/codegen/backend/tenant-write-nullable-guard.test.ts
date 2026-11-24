/**
 * Backend codegen — VULN1/VULN2 security-review fix: a nullable tenant column must NEVER widen
 * a WRITE operation's row selection.
 *
 * `@TenantConstraint({ nullable: true })` emits `{ or: [{ isNull: true }, <tenant predicate>] }`
 * — correct for READS (a NULL-tenant row is a global record, visible to everyone), but on a
 * WRITE the SAME constraint object becomes the literal `WHERE` of the actual UPDATE/DELETE SQL
 * (`drizzle.repository.ts` reuses the merged `findStatement` for both the existence check and the
 * translated write). Widening it means "visible to everyone" silently becomes "writable/deletable
 * by everyone" for every globally-visible row — and there is no soft delete in this project, so a
 * wrongly-scoped `deleteById` is unrecoverable.
 *
 * Fix: the four core write operations that carry `@TenantConstraint` for row-level scoping
 * (delete-by-id, delete bulk, update-by-id, update bulk — resolver AND controller, 8 files) and
 * the additional-api mutation branch (VULN2's fix, 2 more files) hardcode `nullable: false`,
 * NEVER pass-through the schema's actual `tenantProperty.nullable`. Read operations are
 * unaffected and keep passing the real value through — proven by the negative case below, so a
 * future author cannot "fix" a write template by copying a read template's line verbatim.
 */

import { expect } from 'chai';
import path from 'node:path';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

// A schema whose tenant column IS nullable — the only case that distinguishes "hardcoded false"
// from "pass-through of the schema value". `partner-contact.tenantId` is notNull, so testing
// against it would pass either way; this fixture mirrors `blueprint/message/message.module.yaml`'s
// nullable `tenantIds` EXACTLY (FIX 9, judgment-day round 1: a scalar `tenantId`/`type: 'id'`
// fixture here previously claimed the same thing in its comment but declared a SCALAR — so
// `getTenantProperty` resolved `isArray: false` and the multi-valued write path (`Arr.contained`
// over `@TenantConstraint`'s `isArray: true` branch) was never actually rendered by this suite).
// `id` also mirrors the real yaml's `primaryKey: true` (`blueprint/message/message.module.yaml:20-22`)
// — load-bearing for delete-by-id's `constraintIndex`, which the template computes as
// `1 + getPrimaryKeyProperties(...).length`, not a fixed number (see WRITE_TEMPLATES below). A
// fixture with no primary key renders `constraintIndex: 1` and would pin that value even if the
// template regressed to leaving every real module's delete-by-id row selection unscoped.
const NULLABLE_TENANT_SCHEMA = {
  aggregateName: 'MessageMessage',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'subject', nullable: false, type: 'varchar' },
    { arrayOptions: { type: 'id' }, name: 'tenantIds', nullable: true, type: 'array' },
  ],
  boundedContextName: 'message',
  hasTenant: true,
  moduleName: 'message',
  moduleNames: 'messages',
};

// --- Write templates (8): delete-by-id, delete-bulk, update-by-id, update-bulk × resolver+controller ---
// `expectedConstraintLine` pins the FULL `@TenantConstraint(...)` line, not a loose `isArray: true`
// substring — `@TenantPolicy(...)` (emitted on the same method, see the .eta source) ALSO carries
// `isArray: <%= tenantProperty.isArray %>`, so a substring check on `isArray: true` alone is
// satisfied by the TenantPolicy line even if TenantConstraint's own `isArray` regressed to a
// hardcoded `false`. Pinning the full line makes the two decorators independently verifiable.
const WRITE_TEMPLATES: Array<{ expectedConstraintLine: string; label: string; tpl: string }> = [
  {
    expectedConstraintLine:
      "@TenantConstraint({ accountIndex: 0, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: null, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
    label: 'delete-by-id resolver',
    tpl: templatePath(
      'backend', '@api', '__module_name__', 'resolvers',
      '__bounded_context_name__-delete-__module_name__-by-id.resolver.ts.eta',
    ),
  },
  {
    expectedConstraintLine:
      "@TenantConstraint({ accountIndex: 0, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: null, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
    label: 'delete-by-id controller',
    tpl: templatePath(
      'backend', '@api', '__module_name__', 'controllers',
      '__bounded_context_name__-delete-__module_name__-by-id.controller.ts.eta',
    ),
  },
  {
    expectedConstraintLine:
      "@TenantConstraint({ accountIndex: 0, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: 1, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
    label: 'delete-bulk resolver',
    tpl: templatePath(
      'backend', '@api', '__module_name__', 'resolvers',
      '__bounded_context_name__-delete-__module_names__.resolver.ts.eta',
    ),
  },
  {
    expectedConstraintLine:
      "@TenantConstraint({ accountIndex: 0, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: 1, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
    label: 'delete-bulk controller',
    tpl: templatePath(
      'backend', '@api', '__module_name__', 'controllers',
      '__bounded_context_name__-delete-__module_names__.controller.ts.eta',
    ),
  },
  {
    expectedConstraintLine:
      "@TenantConstraint({ accountIndex: 1, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: null, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
    label: 'update-by-id resolver',
    tpl: templatePath(
      'backend', '@api', '__module_name__', 'resolvers',
      '__bounded_context_name__-update-__module_name__-by-id.resolver.ts.eta',
    ),
  },
  {
    expectedConstraintLine:
      "@TenantConstraint({ accountIndex: 1, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: null, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
    label: 'update-by-id controller',
    tpl: templatePath(
      'backend', '@api', '__module_name__', 'controllers',
      '__bounded_context_name__-update-__module_name__-by-id.controller.ts.eta',
    ),
  },
  {
    expectedConstraintLine:
      "@TenantConstraint({ accountIndex: 1, constraintIndex: 3, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: 2, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
    label: 'update-bulk resolver',
    tpl: templatePath(
      'backend', '@api', '__module_name__', 'resolvers',
      '__bounded_context_name__-update-__module_names__.resolver.ts.eta',
    ),
  },
  {
    expectedConstraintLine:
      "@TenantConstraint({ accountIndex: 1, constraintIndex: 3, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: 2, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })",
    label: 'update-bulk controller',
    tpl: templatePath(
      'backend', '@api', '__module_name__', 'controllers',
      '__bounded_context_name__-update-__module_names__.controller.ts.eta',
    ),
  },
];

// --- Additional-api mutation branch (VULN2): resolver + controller ---
const AA_RESOLVER = templatePath(
  'backend', 'additional-@api', '__module_name__', 'resolvers',
  '__additional_api_name__.resolver.ts.eta',
);
const AA_CONTROLLER = templatePath(
  'backend', 'additional-@api', '__module_name__', 'controllers',
  '__additional_api_name__.controller.ts.eta',
);
const MUTATION_API = {
  httpMethod: 'post',
  path: '/message/message/process/single',
  resolverType: 'mutation',
} as const;

// --- Read templates: prove the negative — read paths still pass the real nullable value through ---
const READ_TEMPLATES: Array<{ label: string; tpl: string }> = [
  {
    label: 'paginate resolver',
    tpl: templatePath(
      'backend', '@api', '__module_name__', 'resolvers',
      '__bounded_context_name__-paginate-__module_names__.resolver.ts.eta',
    ),
  },
  {
    label: 'find-by-id resolver',
    tpl: templatePath(
      'backend', '@api', '__module_name__', 'resolvers',
      '__bounded_context_name__-find-__module_name__-by-id.resolver.ts.eta',
    ),
  },
  {
    label: 'get resolver',
    tpl: templatePath(
      'backend', '@api', '__module_name__', 'resolvers',
      '__bounded_context_name__-get-__module_names__.resolver.ts.eta',
    ),
  },
];

describe('backend codegen — tenant write operations never widen via nullable (VULN1/VULN2)', () => {
  describe('write templates hardcode nullable: false, regardless of the schema', () => {
    for (const { expectedConstraintLine, label, tpl } of WRITE_TEMPLATES) {
      it(`${label}: emits the exact @TenantConstraint(...) line even for a NULLABLE, multi-valued tenant column`, () => {
        const out = render(tpl, { schema: NULLABLE_TENANT_SCHEMA });
        // Pins the FULL line — see the comment on WRITE_TEMPLATES for why a loose `isArray: true`
        // substring check is not enough (it is also satisfied by the co-located @TenantPolicy line).
        expect(out, `${label} must emit the exact hardened @TenantConstraint line`).to.include(
          expectedConstraintLine,
        );
        expect(out, `${label} must NEVER emit nullable: true`).to.not.include('nullable: true');
      });
    }

    const AA_MUTATION_CONSTRAINT_LINE =
      "@TenantConstraint({ accountIndex: 1, constraintIndex: 2, targetProperty: 'tenantIds', isArray: true, nullable: false, queryStatementIndex: null, fieldSchema: MessageMessageFieldSchema, allowedRelations: [] })";

    it('additional-api mutation resolver: exact @TenantConstraint line alongside @TenantPolicy', () => {
      const out = render(AA_RESOLVER, {
        currentAdditionalApi: MUTATION_API,
        schema: NULLABLE_TENANT_SCHEMA,
      });
      expect(out).to.include('@TenantPolicy(');
      expect(out).to.include(AA_MUTATION_CONSTRAINT_LINE);
      expect(out).to.not.include('nullable: true');
    });

    it('additional-api mutation controller: exact @TenantConstraint line alongside @TenantPolicy', () => {
      const out = render(AA_CONTROLLER, {
        currentAdditionalApi: MUTATION_API,
        schema: NULLABLE_TENANT_SCHEMA,
      });
      expect(out).to.include('@TenantPolicy(');
      expect(out).to.include(AA_MUTATION_CONSTRAINT_LINE);
      expect(out).to.not.include('nullable: true');
    });
  });

  describe('read templates keep passing the schema\'s real nullable value through (negative control)', () => {
    for (const { label, tpl } of READ_TEMPLATES) {
      it(`${label}: emits isArray: true and nullable: true for a NULLABLE, multi-valued tenant column (widening intact on reads)`, () => {
        const out = render(tpl, { schema: NULLABLE_TENANT_SCHEMA });
        expect(out, `${label} must resolve the multi-valued shape`).to.include('isArray: true');
        expect(out, `${label} must still widen on reads`).to.include('nullable: true');
      });
    }
  });
});
