/**
 * Backend codegen — the add-translation probe in the create handler (T-163
 * round-2 finding 7; complete-custom-fields-capability, group 1, task 1.6,
 * design.md D1) must scope its existence check by the caller's tenant, the
 * same way the update-by-id handler already scopes every `findByIdService`
 * call it makes.
 *
 * The probe (`hasCustomFields && i18nStrategy: table` only — it exists to
 * detect whether a translation is landing on an already-persisted base row)
 * previously read `findByIdService.main(payload.id, {}, handlerMeta)`: an
 * EMPTY constraint. For a `hasTenant: true` module this would let the probe
 * read — and the write plan validate against — another tenant's persisted
 * row. The fix threads a real `constraint: QueryStatement` from resolver/
 * controller through the handler into the probe, gated to the exact case
 * the risk applies to (`hasCustomFields && i18nStrategy: table && hasTenant`)
 * — every other create stays byte-identical to round 1.
 *
 * The probe is a READ (an existence check), not a write target, so the
 * `@TenantConstraint` nullable option passes the schema's REAL
 * `tenantProperty.nullable` through — never a hardcoded `false`. Hardcoding
 * `false` is reserved for operations that reuse the same constraint object
 * as the literal WHERE of a write (update-by-id, delete-by-id — see
 * `tenant-write-nullable-guard.test.ts`, VULN1/VULN2); widening a READ's
 * NULL-tenant visibility is correct, current behavior for every other read
 * template in this generator (find-by-id, paginate, get).
 */

import { expect } from 'chai';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const CREATE_HANDLER = templatePath(
  'backend', '@app', '__module_name__', 'application', 'create',
  '__bounded_context_name__-create-__module_name__.handler.ts.eta',
);
const CREATE_RESOLVER = templatePath(
  'backend', '@api', '__module_name__', 'resolvers',
  '__bounded_context_name__-create-__module_name__.resolver.ts.eta',
);
const CREATE_CONTROLLER = templatePath(
  'backend', '@api', '__module_name__', 'controllers',
  '__bounded_context_name__-create-__module_name__.controller.ts.eta',
);
const GRAPHQL_TEMPLATE = templatePath(
  'backend', '@api', '__module_name__', 'graphql',
  '__bounded_context_name__-__module_name__.graphql.eta',
);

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

// The exact case the probe exists for AND the tenant-leak risk applies to.
const TABLE_I18N_TENANT_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamCustomFieldsTenantSample',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
    { isI18n: true, maxLength: 255, name: 'label', nullable: false, type: 'varchar' },
    { name: 'tenantId', nullable: false, type: 'id' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: true,
  i18nStrategy: 'table',
  moduleName: 'custom-fields-tenant-sample',
  moduleNames: 'custom-fields-tenant-samples',
};

// Same shape, no tenant — the probe exists (isI18nTable && hasCustomFields)
// but there is no other tenant to leak into, so this must stay byte-identical
// to round 1 (`{}`, no new constraint plumbing anywhere).
const TABLE_I18N_NO_TENANT_SCHEMA: ModuleDefinitionSchema = {
  ...TABLE_I18N_TENANT_SCHEMA,
  aggregateProperties: TABLE_I18N_TENANT_SCHEMA.aggregateProperties.filter((p) => p.name !== 'tenantId'),
  hasTenant: false,
};

// hasTenant, but the probe does not exist at all (no isI18n property) —
// this finding's fix must not leak a constraint arg onto an unrelated
// tenant-scoped create.
const TENANT_NO_I18N_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTenantSample',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
    { name: 'tenantId', nullable: false, type: 'id' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: true,
  moduleName: 'tenant-sample',
  moduleNames: 'tenant-samples',
};

const EXPECTED_TENANT_CONSTRAINT_LINE =
  "@TenantConstraint({ accountIndex: 1, constraintIndex: 2, targetProperty: 'tenantId', isArray: false, nullable: false, queryStatementIndex: null, fieldSchema: IamCustomFieldsTenantSampleFieldSchema, allowedRelations: [] })";

// A NULLABLE tenant property — the device from `tenant-write-nullable-guard.test.ts`: a
// `nullable: false` fixture (TABLE_I18N_TENANT_SCHEMA above) passes a pass-through assertion
// EITHER WAY (real value or a hardcoded `false` both render `nullable: false`), so it cannot
// prove the doc-comment's "never a hardcoded false" claim. This is the only fixture that
// distinguishes the two.
const TABLE_I18N_TENANT_NULLABLE_SCHEMA: ModuleDefinitionSchema = {
  ...TABLE_I18N_TENANT_SCHEMA,
  aggregateProperties: TABLE_I18N_TENANT_SCHEMA.aggregateProperties.map((p) =>
    p.name === 'tenantId' ? { ...p, nullable: true } : p,
  ),
};

const EXPECTED_TENANT_CONSTRAINT_LINE_NULLABLE =
  "@TenantConstraint({ accountIndex: 1, constraintIndex: 2, targetProperty: 'tenantId', isArray: false, nullable: true, queryStatementIndex: null, fieldSchema: IamCustomFieldsTenantSampleFieldSchema, allowedRelations: [] })";

describe('backend codegen — create handler add-translation probe tenant scoping (T-163 finding 7)', () => {
  describe('create handler', () => {
    it('threads a real constraint into the probe for hasCustomFields + table i18n + hasTenant', () => {
      const rendered = render(CREATE_HANDLER, buildTemplateData(TABLE_I18N_TENANT_SCHEMA));
      expect(rendered).to.match(/this\.findByIdService\.main\(\s*payload\.id,\s*constraint,\s*handlerMeta,\s*\)/);
      expect(rendered).to.not.match(/this\.findByIdService\.main\(\s*payload\.id,\s*\{\},\s*handlerMeta,\s*\)/);
      expect(rendered).to.contain('constraint?: QueryStatement,');
    });

    it('keeps the round-1 empty-constraint probe for hasCustomFields + table i18n WITHOUT hasTenant', () => {
      const rendered = render(CREATE_HANDLER, buildTemplateData(TABLE_I18N_NO_TENANT_SCHEMA));
      expect(rendered).to.match(/this\.findByIdService\.main\(\s*payload\.id,\s*\{\},\s*handlerMeta,\s*\)/);
      expect(rendered).to.not.contain('constraint?: QueryStatement');
      expect(rendered).to.not.contain('QueryStatement');
    });

    it('always reads its own just-written row back with an EMPTY i18n constraint, tenant-scoped probe or not — the caller-supplied `constraint` must never reach this join', () => {
      const tenantRendered = render(CREATE_HANDLER, buildTemplateData(TABLE_I18N_TENANT_SCHEMA));
      expect(tenantRendered).to.match(/this\.coreAddI18nConstraintService\.add\(\s*\{\},\s*'customFieldsTenantSampleI18n',\s*lang\.iso6392,?\s*\)/);
      expect(tenantRendered).to.not.contain('add(constraint ?? {}');

      const noTenantRendered = render(CREATE_HANDLER, buildTemplateData(TABLE_I18N_NO_TENANT_SCHEMA));
      expect(noTenantRendered).to.match(/this\.coreAddI18nConstraintService\.add\(\s*\{\},\s*'customFieldsTenantSampleI18n',\s*lang\.iso6392,?\s*\)/);
    });
  });

  describe('create resolver', () => {
    it('emits @TenantConstraint (real nullable, not hardcoded false-for-write) and threads constraint into handler.main', () => {
      const rendered = render(CREATE_RESOLVER, buildTemplateData(TABLE_I18N_TENANT_SCHEMA));
      expect(rendered).to.contain(EXPECTED_TENANT_CONSTRAINT_LINE);
      expect(rendered).to.contain("@Args('constraint') constraint?: QueryStatement,");
      const handlerCallIndex = rendered.indexOf('this.handler.main(');
      const constraintArgIndex = rendered.indexOf('constraint,', handlerCallIndex);
      expect(handlerCallIndex).to.be.greaterThan(-1);
      expect(constraintArgIndex).to.be.greaterThan(handlerCallIndex);
    });

    it('does not add a constraint arg without hasTenant', () => {
      const rendered = render(CREATE_RESOLVER, buildTemplateData(TABLE_I18N_NO_TENANT_SCHEMA));
      expect(rendered).to.not.contain('TenantConstraint');
      expect(rendered).to.not.contain("@Args('constraint')");
    });

    it('does not add a constraint arg for a plain hasTenant module without the probe (no isI18n)', () => {
      const rendered = render(CREATE_RESOLVER, buildTemplateData(TENANT_NO_I18N_SCHEMA));
      expect(rendered).to.not.contain('TenantConstraint');
      expect(rendered).to.not.contain("@Args('constraint')");
    });

    it('emits @TenantConstraint with nullable: true for a NULLABLE tenant property (real pass-through, never hardcoded false)', () => {
      const rendered = render(CREATE_RESOLVER, buildTemplateData(TABLE_I18N_TENANT_NULLABLE_SCHEMA));
      expect(rendered).to.contain(EXPECTED_TENANT_CONSTRAINT_LINE_NULLABLE);
    });
  });

  describe('create controller', () => {
    it('emits @TenantConstraint and threads constraint into handler.main', () => {
      const rendered = render(CREATE_CONTROLLER, buildTemplateData(TABLE_I18N_TENANT_SCHEMA));
      expect(rendered).to.contain(EXPECTED_TENANT_CONSTRAINT_LINE);
      expect(rendered).to.contain("@Body('constraint') constraint?: QueryStatement,");
      const handlerCallIndex = rendered.indexOf('this.handler.main(');
      const constraintArgIndex = rendered.indexOf('constraint,', handlerCallIndex);
      expect(handlerCallIndex).to.be.greaterThan(-1);
      expect(constraintArgIndex).to.be.greaterThan(handlerCallIndex);
    });

    it('emits @TenantConstraint with nullable: true for a NULLABLE tenant property (real pass-through, never hardcoded false)', () => {
      const rendered = render(CREATE_CONTROLLER, buildTemplateData(TABLE_I18N_TENANT_NULLABLE_SCHEMA));
      expect(rendered).to.contain(EXPECTED_TENANT_CONSTRAINT_LINE_NULLABLE);
    });

    it('does not add a constraint arg without hasTenant', () => {
      const rendered = render(CREATE_CONTROLLER, buildTemplateData(TABLE_I18N_NO_TENANT_SCHEMA));
      expect(rendered).to.not.contain('TenantConstraint');
      expect(rendered).to.not.contain("@Body('constraint')");
    });
  });

  describe('GraphQL SDL', () => {
    it('adds constraint: QueryStatementInput to the create mutation for hasCustomFields + table i18n + hasTenant', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(TABLE_I18N_TENANT_SCHEMA));
      expect(rendered).to.match(
        /iamCreateCustomFieldsTenantSample\(\s*payload: IamCreateCustomFieldsTenantSampleInput!\s*constraint: QueryStatementInput\s*\): IamCustomFieldsTenantSample/,
      );
    });

    it('does not add it to the create mutation without hasTenant', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(TABLE_I18N_NO_TENANT_SCHEMA));
      expect(rendered).to.match(
        /iamCreateCustomFieldsTenantSample\(\s*payload: IamCreateCustomFieldsTenantSampleInput!\s*\): IamCustomFieldsTenantSample/,
      );
    });

    it('does not add it to the create mutation for a plain hasTenant module without the probe', () => {
      const rendered = render(GRAPHQL_TEMPLATE, buildTemplateData(TENANT_NO_I18N_SCHEMA));
      expect(rendered).to.match(
        /iamCreateTenantSample\(\s*payload: IamCreateTenantSampleInput!\s*\): IamTenantSample/,
      );
    });
  });
});
