/**
 * Builds the per-module entry (barrel import path/symbol, schema-map key,
 * per-relation `{ label, expression }` pairs) fed into
 * `upsertBcRelationsFile` (tasks.md §5.3/5.4, group 13, design.md D12).
 *
 * Scope decision (documented, not escalated): RQB v2's `defineRelations`
 * resolves `r.<key>` against the SAME schema map passed to it. A relation
 * whose target lives in a DIFFERENT bounded context cannot be expressed
 * there (the target key does not exist in this BC's schema map) — only the
 * physical FK column + `.references()` is emitted (already covered by the
 * pgTable schema template, group 5.1/5.2). Cross-BC relation traversal via
 * `with:` is out of scope; the column data is still queryable.
 *
 * NOTE on exact RQB v2 syntax (`r.one.<table>({ from, to })`,
 * `r.many.<table>()`, `.through(...)` for many-to-many via pivot): this is a
 * bleeding-edge, still-moving API (design.md flags "rc.4: API en
 * movimiento"). The shape below is the best-effort mapping from Aurora's
 * relationship metadata; verify the exact method names against the installed
 * `drizzle-orm` version during the group 12 sandbox regen.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { buildBcRelationsModuleEntry } from '../../../src/generator/domain/relations-builder.js';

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
  hasAuditing: false,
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
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

describe('buildBcRelationsModuleEntry', () => {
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
    expect(entry.importPath).to.equal('@app/iam/drizzle-showcase');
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

  it('does NOT emit a relation entry for a cross-BC target (client -> o-auth/client)', () => {
    expect(entry.relations.find((r) => r.label === 'client')).to.be.undefined;
  });

  it('emits exactly the two same-BC relations (applications, roles) — no more, no less', () => {
    expect(entry.relations.map((r) => r.label).sort()).to.deep.equal(['applications', 'roles']);
  });

  it('returns an empty relations array for a module with no relationship properties', () => {
    const tagEntry = buildBcRelationsModuleEntry(TAG_SCHEMA);
    expect(tagEntry.relations).to.deep.equal([]);
    expect(tagEntry.key).to.equal('iamTag');
    expect(tagEntry.tableSymbol).to.equal('iamTagTable');
  });
});
