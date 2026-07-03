/**
 * Builds the per-module entry (import line, schema map entry, relations
 * callback block) fed into `upsertBcRelationsFile` (tasks.md §5.3/5.4).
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

describe('buildBcRelationsModuleEntry', () => {
  const entry = buildBcRelationsModuleEntry(SHOWCASE_SCHEMA);

  it('uses the camelCase module name as the stable marker key', () => {
    expect(entry.moduleKey).to.equal('drizzleShowcase');
  });

  it('imports the pgTable symbol from the @app module barrel (the relations file lives under @api/<bc>/)', () => {
    expect(entry.importLine).to.contain('iamDrizzleShowcaseTable');
    // Barrel import, NOT a relative deep path: the relations file is emitted
    // to @api/<bc>/ while the schema lives in @app/<bc>/<mod>/infrastructure/
    // — a './<mod>/…' relative import would not resolve (HR-BARRELS-002).
    expect(entry.importLine).to.match(/from\s+'@app\/iam\/drizzle-showcase'/);
  });

  it('adds a schema-map entry pointing the module key at its table symbol', () => {
    expect(entry.schemaEntryLine).to.contain('iamDrizzleShowcase: iamDrizzleShowcaseTable,');
  });

  it('emits a same-BC one-to-many relation as r.many.<target>({ from, to }) — explicit, self-contained', () => {
    // RQB v2 RUNTIME finding (sandbox, drizzle-orm 1.0.0-rc.4): a bare
    // `r.many.<target>()` throws "not enough data provided to build the
    // relation" unless the TARGET module declares the reverse `r.one` —
    // coupling this module's correctness to a sibling's regen state. The
    // schema already carries the FK field (`relationship.key`), so the
    // builder emits `from`/`to` explicitly and stays self-contained.
    // Anchored to the applications block specifically — a loose substring
    // would false-positive against the m2m entry's own from/to lines.
    expect(entry.relationsEntryBlock).to.match(
      /applications:\s*r\.many\.iamApplication\(\{\s*\n\s*from:\s*r\.iamDrizzleShowcase\.id,\s*\n\s*to:\s*r\.iamApplication\.drizzleShowcaseId,/,
    );
  });

  it('emits a same-BC many-to-many relation as r.many.<target>(...) with .through(...)', () => {
    expect(entry.relationsEntryBlock).to.match(/roles:\s*r\.many\.iamRole\(/);
    expect(entry.relationsEntryBlock).to.contain('.through(');
  });

  it('does NOT emit a relation entry for a cross-BC target (client -> o-auth/client)', () => {
    expect(entry.relationsEntryBlock).to.not.match(/client:\s*r\.one/);
  });

  it('wraps the module entry under its own schema-map key', () => {
    expect(entry.relationsEntryBlock).to.match(/^\s*iamDrizzleShowcase:\s*\{/);
  });
});
