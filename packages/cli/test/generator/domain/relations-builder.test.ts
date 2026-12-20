/**
 * Builds the per-module entry (barrel import path/symbol, schema-map key,
 * per-relation `{ label, expression }` pairs) fed into
 * `upsertBcRelationsFile` (tasks.md §5.3/5.4, group 13, design.md D12).
 *
 * SUPERSEDED scope decision, kept because the suite below is what overturned
 * it: RQB v2's `defineRelations` resolves `r.<key>` against the SAME schema
 * map passed to it, so a relation whose target lives in a DIFFERENT bounded
 * context cannot be expressed in the per-BC file — from which this file used
 * to conclude that cross-BC traversal via `with:` was out of scope, physical
 * FK column only. `generate-cross-bc-drizzle-relations` closed that gap: the
 * per-BC file still cannot hold such an entry, but the builder now emits one
 * (tagged `isCrossBc`, always with explicit `from`/`to`) for the MERGED
 * assembly point at `@config/drizzle/aurora-drizzle-schema.ts` to carry. The
 * `cross-BC relations` group below is the coverage for that behaviour.
 *
 * NOTE on exact RQB v2 syntax (`r.one.<table>({ from, to })`,
 * `r.many.<table>()`, `.through(...)` for many-to-many via pivot): this is a
 * bleeding-edge, still-moving API (design.md flags "rc.4: API en
 * movimiento"). The shape below is the best-effort mapping from Aurora's
 * relationship metadata; verify the exact method names against the installed
 * `drizzle-orm` version during the group 12 sandbox regen.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { buildBcRelationsModuleEntry } from '../../../src/generator/domain/relations-builder.ts';

const SHOWCASE_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamDrizzleShowcase',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      name: 'clientId',
      nullable: false,
      relationship: {
        aggregateName: 'OAuthClient',
        avoidConstraint: false,
        field: 'client',
        modulePath: 'o-auth/client',
        type: 'many-to-one',
      },
      type: 'id',
    },
    {
      name: 'applications',
      nullable: true,
      relationship: {
        aggregateName: 'IamApplication',
        avoidConstraint: true,
        field: '',
        key: 'drizzleShowcaseId',
        modulePath: 'iam/application',
        type: 'one-to-many',
      },
      type: 'relationship',
    },
    {
      name: 'roles',
      nullable: true,
      relationship: {
        aggregateName: 'IamRole',
        avoidConstraint: false,
        field: '',
        isDenormalized: true,
        modulePath: 'iam/role',
        pivot: {
          aggregateName: 'IamRoleDrizzleShowcase',
          aggregateProperties: [],
          boundedContextName: 'iam',
          moduleName: 'role-drizzle-showcase',
          moduleNames: 'roles-drizzle-showcases',
        },
        singularName: 'role',
        type: 'many-to-many',
      },
      type: 'relationship',
    },
  ],
  boundedContextName: 'iam',
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'drizzle-showcase',
  moduleNames: 'drizzle-showcases',
};

const TAG_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

// NOTE (task 1.2/2.2 history): a dedicated characterisation test lived here,
// asserting that a property whose `relationship.modulePath` names another
// bounded context produced NO relation entry. It was removed in the SAME
// change that opened the gate for the one-relation-owner case (tasks.md
// 2.2) below, because at that point its assertion became false BY DESIGN —
// keeping a permanently-failing test around would be noise, not
// documentation. The characterisation is preserved in
// `openspec/changes/generate-cross-bc-drizzle-relations/notes.md` (task
// 1.1) and in this file's git history.

/**
 * Real measured shape (`blueprint/hub/app.module.yaml`): `hub.app.applicationId`
 * is a one-to-one OWNER relation to `o-auth/application` — one of the 30
 * declared cross-BC references T-4.1 measured (proposal.md, "Why"), and the
 * exact scenario `specs/backend-module-generator/spec.md` names ("a cross-BC
 * one-relation owner gets an entry").
 */
const CROSS_BC_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'HubApp',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      name: 'applicationId',
      nullable: false,
      relationship: {
        aggregateName: 'OAuthApplication',
        avoidConstraint: true,
        field: 'application',
        modulePath: 'o-auth/application',
        type: 'one-to-one',
      },
      type: 'id',
    },
    {
      // Hypothetical (no cross-BC one-to-many exists in blueprint/ today, per
      // the 2026-09-08 sweep) — exercises the many-relation entry shape,
      // tasks.md 2.3, for the case that DOES declare `relationship.key`.
      name: 'invoices',
      nullable: true,
      relationship: {
        aggregateName: 'BillerInvoice',
        avoidConstraint: true,
        field: '',
        key: 'hubAppId',
        modulePath: 'biller/invoice',
        type: 'one-to-many',
      },
      type: 'relationship',
    },
    {
      // Real measured shape (`blueprint/hub/app.module.yaml`): `hub.app.accounts`
      // is a cross-BC many-to-many via the `hub/app-account` pivot to
      // `iam/account` — one of the two measured runtime failures
      // (proposal.md "Why"), and task 6's end-to-end scenario.
      name: 'accounts',
      nullable: true,
      relationship: {
        aggregateName: 'IamAccount',
        avoidConstraint: true,
        field: '',
        modulePath: 'iam/account',
        pivot: {
          aggregateName: 'HubAppAccount',
          aggregateProperties: [],
          boundedContextName: 'hub',
          moduleName: 'app-account',
          moduleNames: 'apps-accounts',
        },
        singularName: 'account',
        type: 'many-to-many',
      },
      type: 'relationship',
    },
  ],
  boundedContextName: 'hub',
  auditing: { excludedFields: [], isActive: true, maskedFields: [] },
  hasOAuth: true,
  hasTenant: false,
  moduleName: 'app',
  moduleNames: 'apps',
};

/**
 * Real measured shape (`blueprint/reporting/report.module.yaml`):
 * `reporting.report.favorites` is a cross-BC many-to-many to `iam/account`
 * through the `reporting/report-favorite` pivot, and it declares
 * `singularName: favorite` — a name that appears NOWHERE among the pivot's
 * columns (`reportId`, `accountId`). It is the only real relation whose
 * singular name diverges from the target module name, which is exactly why
 * `CROSS_BC_SCHEMA.accounts` above (`singularName: 'account'` targeting
 * module `account`) cannot catch a derivation that reads the wrong source:
 * there the two strings coincide.
 */
const REPORT_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'ReportingReport',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      name: 'favorites',
      nullable: true,
      relationship: {
        aggregateName: 'IamAccount',
        avoidConstraint: true,
        field: '',
        modulePath: 'iam/account',
        pivot: {
          aggregateName: 'ReportingReportFavorite',
          aggregateProperties: [
            {
              name: 'reportId',
              nullable: false,
              primaryKey: true,
              relationship: {
                aggregateName: 'ReportingReport',
                avoidConstraint: true,
                field: 'report',
                modulePath: 'reporting/report',
                type: 'many-to-one',
              },
              type: 'id',
            },
            {
              name: 'accountId',
              nullable: false,
              primaryKey: true,
              relationship: {
                aggregateName: 'IamAccount',
                avoidConstraint: true,
                field: 'account',
                modulePath: 'iam/account',
                type: 'many-to-one',
              },
              type: 'id',
            },
            { name: 'isFavorite', nullable: false, type: 'boolean' },
          ],
          boundedContextName: 'reporting',
          moduleName: 'report-favorite',
          moduleNames: 'reports-favorites',
        },
        singularName: 'favorite',
        type: 'many-to-many',
      },
      type: 'relationship',
    },
  ],
  boundedContextName: 'reporting',
  hasOAuth: true,
  hasTenant: false,
  moduleName: 'report',
  moduleNames: 'reports',
};

/**
 * Real measured shape (`blueprint/production-planning/production-order-position
 * .module.yaml`): the pivot declares the TARGET's FK (`accountId`) FIRST and
 * the owner's (`productionOrderPositionId`) second, so it also proves the
 * derivation matches on `modulePath` rather than on declaration order.
 */
const PRODUCTION_ORDER_POSITION_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'ProductionPlanningProductionOrderPosition',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      name: 'accounts',
      nullable: true,
      relationship: {
        aggregateName: 'IamAccount',
        avoidConstraint: true,
        field: '',
        modulePath: 'iam/account',
        pivot: {
          aggregateName: 'ProductionPlanningAccountProductionOrderPosition',
          aggregateProperties: [
            {
              name: 'accountId',
              nullable: false,
              primaryKey: true,
              relationship: {
                aggregateName: 'IamAccount',
                avoidConstraint: true,
                field: 'account',
                modulePath: 'iam/account',
                type: 'many-to-one',
              },
              type: 'id',
            },
            {
              name: 'productionOrderPositionId',
              nullable: false,
              primaryKey: true,
              relationship: {
                aggregateName: 'ProductionPlanningProductionOrderPosition',
                avoidConstraint: true,
                field: 'productionOrderPosition',
                modulePath: 'production-planning/production-order-position',
                type: 'many-to-one',
              },
              type: 'id',
            },
          ],
          boundedContextName: 'production-planning',
          moduleName: 'account-production-order-position',
          moduleNames: 'accounts-production-order-positions',
        },
        singularName: 'account',
        type: 'many-to-many',
      },
      type: 'relationship',
    },
  ],
  boundedContextName: 'production-planning',
  auditing: { excludedFields: [], isActive: true, maskedFields: [] },
  hasOAuth: true,
  hasTenant: false,
  moduleName: 'production-order-position',
  moduleNames: 'production-order-positions',
};

// NOTE: a single top-level `describe` per file (mocha/max-top-level-suites,
// enforced by `pnpm cli:test`'s `posttest` lint pass) — the cross-BC group
// below nests inside this one rather than sitting beside it.
describe('buildBcRelationsModuleEntry', () => {
  describe('cross-BC relations (tasks.md group 2)', () => {
    const entry = buildBcRelationsModuleEntry(CROSS_BC_SCHEMA);

    it('emits an entry for a cross-BC one-relation owner (hub.app.applicationId -> o-auth/application), labelled by relationship.field, with explicit from/to (tasks.md 2.1/2.2)', () => {
      const application = entry.relations.find((r) => r.label === 'application');
      expect(application).to.exist;
      expect(application!.expression).to.equal(
        ['r.one.oAuthApplication({', '  from: r.hubApp.applicationId,', '  to: r.oAuthApplication.id,', '})'].join(
          '\n',
        ),
      );
    });

    it('emits an entry for a cross-BC one-to-many relation, with explicit from/to rather than a bare accessor (tasks.md 2.3/2.4)', () => {
      const invoices = entry.relations.find((r) => r.label === 'invoices');
      expect(invoices).to.exist;
      expect(invoices!.expression).to.equal(
        ['r.many.billerInvoice({', '  from: r.hubApp.id,', '  to: r.billerInvoice.hubAppId,', '})'].join('\n'),
      );
    });

    it('emits an entry for a cross-BC many-to-many relation (hub.app.accounts -> iam/account through hub/app-account), with explicit from/to (tasks.md 2.3/2.4)', () => {
      const accounts = entry.relations.find((r) => r.label === 'accounts');
      expect(accounts).to.exist;
      expect(accounts!.expression).to.equal(
        [
          'r.many.iamAccount({',
          '  from: r.hubApp.id.through(r.hubAppAccount.appId),',
          '  to: r.iamAccount.id.through(r.hubAppAccount.accountId),',
          '})',
        ].join('\n'),
      );
    });

    it('derives BOTH pivot FK columns from the PIVOT, not from relationship.singularName (reporting.report.favorites -> iam/account through reporting/report-favorite)', () => {
      // The regression this pins: `singularName: 'favorite'` produced
      // `through(r.reportingReportFavorite.favoriteId)` — a column the pivot
      // never declares. Byte-for-byte identical to the hand-written entry at
      // `backend/src/@config/drizzle/aurora-drizzle-schema.ts`, which is what
      // a regen must not overwrite (`upsertPropertySorted` REPLACES in place).
      const favorites = buildBcRelationsModuleEntry(REPORT_SCHEMA).relations.find(
        (relation) => relation.label === 'favorites',
      );

      expect(favorites).to.exist;
      expect(favorites!.expression).to.equal(
        [
          'r.many.iamAccount({',
          '  from: r.reportingReport.id.through(r.reportingReportFavorite.reportId),',
          '  to: r.iamAccount.id.through(r.reportingReportFavorite.accountId),',
          '})',
        ].join('\n'),
      );
    });

    it('matches the pivot FK columns by modulePath, not by declaration order (productionPlanning.productionOrderPosition.accounts)', () => {
      const accounts = buildBcRelationsModuleEntry(PRODUCTION_ORDER_POSITION_SCHEMA).relations.find(
        (relation) => relation.label === 'accounts',
      );

      expect(accounts).to.exist;
      expect(accounts!.expression).to.equal(
        [
          'r.many.iamAccount({',
          '  from: r.productionPlanningProductionOrderPosition.id.through(r.productionPlanningAccountProductionOrderPosition.productionOrderPositionId),',
          '  to: r.iamAccount.id.through(r.productionPlanningAccountProductionOrderPosition.accountId),',
          '})',
        ].join('\n'),
      );
    });

    it('a cross-BC one-to-many relation with NO relationship.key throws rather than emitting a bare, non-self-contained accessor', () => {
      const noKeySchema: ModuleDefinitionSchema = {
        ...CROSS_BC_SCHEMA,
        aggregateProperties: [
          CROSS_BC_SCHEMA.aggregateProperties[0],
          {
            name: 'widgets',
            nullable: true,
            relationship: {
              aggregateName: 'BillerWidget',
              avoidConstraint: true,
              field: '',
              modulePath: 'biller/widget',
              type: 'one-to-many',
            },
            type: 'relationship',
          },
        ],
      };

      expect(() => buildBcRelationsModuleEntry(noKeySchema)).to.throw(/relationship\.key/);
    });

    // The other branch that could emit a bare accessor. Found by the spec
    // conformity gate, which read requirement 1's blanket "MUST carry an
    // explicit from/to" against every emitting branch rather than only the
    // ones the tasks named. No YAML in `blueprint/` declares this shape today —
    // every cross-BC one-to-one and many-to-one carries `field` — so this
    // guards a latent case, not a live one.
    it('a cross-BC one-to-one INVERSE relation throws too: owning no FK, it cannot carry an explicit from/to either', () => {
      const inverseSchema: ModuleDefinitionSchema = {
        ...CROSS_BC_SCHEMA,
        aggregateProperties: [
          CROSS_BC_SCHEMA.aggregateProperties[0],
          {
            name: 'widget',
            nullable: true,
            relationship: {
              aggregateName: 'BillerWidget',
              avoidConstraint: true,
              // No `field` — that is what makes it the INVERSE side.
              field: '',
              modulePath: 'biller/widget',
              type: 'one-to-one',
            },
            type: 'relationship',
          },
        ],
      };

      expect(() => buildBcRelationsModuleEntry(inverseSchema)).to.throw(/owns no foreign key/);
    });

    it('the SAME one-to-one inverse shape inside its OWN bounded context still emits a bare accessor, unchanged', () => {
      const sameBcInverseSchema: ModuleDefinitionSchema = {
        ...CROSS_BC_SCHEMA,
        aggregateProperties: [
          CROSS_BC_SCHEMA.aggregateProperties[0],
          {
            name: 'widget',
            nullable: true,
            relationship: {
              aggregateName: 'HubWidget',
              avoidConstraint: true,
              field: '',
              modulePath: `${CROSS_BC_SCHEMA.boundedContextName}/widget`,
              type: 'one-to-one',
            },
            type: 'relationship',
          },
        ],
      };

      const { relations } = buildBcRelationsModuleEntry(sameBcInverseSchema);
      const widget = relations.find((relation) => relation.label === 'widget');

      expect(widget).to.exist;
      expect(widget!.expression).to.equal('r.one.hubWidget()');
      expect(widget!.isCrossBc).to.equal(false);
    });
  });

  const entry = buildBcRelationsModuleEntry(SHOWCASE_SCHEMA);

  it('uses the BC-prefixed schema-map key (also the defineRelations property key)', () => {
    expect(entry.key).to.equal('iamDrizzleShowcase');
  });

  it('imports the pgTable symbol from the @app module barrel (F5 group 12.1: the relations file itself now lives under @app/<bc>/)', () => {
    expect(entry.tableSymbol).to.equal('iamDrizzleShowcaseTable');
    // Barrel import, NOT a relative deep path: even though the relations file
    // and the module's schema now share the SAME @app/<bc>/ tree, the module
    // barrel is still the public surface to import from — not a reach-in
    // relative path to the module's internal infrastructure/ subdir
    // (HR-BARRELS-002).
    expect(entry.importPath).to.equal('@app/iam/drizzle-showcase/index.js');
  });

  it('emits a same-BC one-to-many relation as r.many.<target>({ from, to }) — explicit, self-contained', () => {
    // RQB v2 RUNTIME finding (sandbox, drizzle-orm 1.0.0-rc.4): a bare
    // `r.many.<target>()` throws "not enough data provided to build the
    // relation" unless the TARGET module declares the reverse `r.one` —
    // coupling this module's correctness to a sibling's regen state. The
    // schema already carries the FK field (`relationship.key`), so the
    // builder emits `from`/`to` explicitly and stays self-contained.
    const applications = entry.relations.find((r) => r.label === 'applications');
    expect(applications).to.exist;
    expect(applications!.expression).to.match(
      /^r\.many\.iamApplication\(\{\s*\n\s*from:\s*r\.iamDrizzleShowcase\.id,\s*\n\s*to:\s*r\.iamApplication\.drizzleShowcaseId,/,
    );
  });

  it('emits a same-BC many-to-many relation as r.many.<target>(...) with .through(...)', () => {
    const roles = entry.relations.find((r) => r.label === 'roles');
    expect(roles).to.exist;
    expect(roles!.expression).to.match(/^r\.many\.iamRole\(/);
    expect(roles!.expression).to.contain('.through(');
  });

  it('emits a relation entry for a cross-BC one-relation-owner target too (client -> o-auth/client) — `generate-cross-bc-drizzle-relations` tasks.md 2.2 opened this gate; this assertion used to be the opposite ("does NOT emit")', () => {
    const client = entry.relations.find((r) => r.label === 'client');
    expect(client).to.exist;
    expect(client!.expression).to.equal(
      ['r.one.oAuthClient({', '  from: r.iamDrizzleShowcase.clientId,', '  to: r.oAuthClient.id,', '})'].join('\n'),
    );
  });

  it('emits exactly the three relations (applications, roles, client) — client is cross-BC and now emitted too (tasks.md 2.2)', () => {
    expect(entry.relations.map((r) => r.label).sort()).to.deep.equal(['applications', 'client', 'roles']);
  });

  it('returns an empty relations array for a module with no relationship properties', () => {
    const tagEntry = buildBcRelationsModuleEntry(TAG_SCHEMA);
    expect(tagEntry.relations).to.deep.equal([]);
    expect(tagEntry.key).to.equal('iamTag');
    expect(tagEntry.tableSymbol).to.equal('iamTagTable');
  });
});
