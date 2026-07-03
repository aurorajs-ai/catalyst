/**
 * Per-BC Drizzle relations assembly file — idempotent incremental update
 * (tasks.md §5.3/5.4, design.md D1).
 *
 * RQB v2 (`defineRelations`) requires every module's relations declared in a
 * SINGLE assembly per bounded context. `upsertBcRelationsFile` is the pure,
 * marker-based text transform that lets regenerating ONE module update only
 * that module's block inside the three marked regions (schema imports, schema
 * entries, relations entries) of the BC's `<bc>.relations.ts` file, leaving
 * every other module's block untouched — and produces byte-identical output
 * when run twice with the same input (idempotent).
 *
 * Deliberately NOT ts-morph/AST-based: the AST anchor strategy (D3) is
 * reserved for the code-writer rewrite in group 8 (out of scope this
 * session). This is a self-contained, plain-text marker upsert.
 */

import { expect } from 'chai';

import {
  emptyBcRelationsSkeleton,
  upsertBcRelationsFile,
} from '../../../src/generator/utils/relations-file.js';

const SKELETON = emptyBcRelationsSkeleton('iam');

describe('upsertBcRelationsFile', () => {
  it('inserts a module entry into an empty skeleton', () => {
    const result = upsertBcRelationsFile(SKELETON, {
      importLine: "import { iamDrizzleShowcaseTable } from './drizzle-showcase/infrastructure/drizzle/iam-drizzle-drizzle-showcase.schema';",
      moduleKey: 'drizzleShowcase',
      relationsEntryBlock: '  iamDrizzleShowcaseTable: {},',
      schemaEntryLine: '  iamDrizzleShowcase: iamDrizzleShowcaseTable,',
    });

    expect(result).to.contain("import { iamDrizzleShowcaseTable } from './drizzle-showcase/infrastructure/drizzle/iam-drizzle-drizzle-showcase.schema';");
    expect(result).to.contain('iamDrizzleShowcase: iamDrizzleShowcaseTable,');
    expect(result).to.contain('iamDrizzleShowcaseTable: {},');
  });

  it('wraps each module entry in a stable per-module marker', () => {
    const result = upsertBcRelationsFile(SKELETON, {
      importLine: "import { iamRoleTable } from './role/infrastructure/drizzle/iam-drizzle-role.schema';",
      moduleKey: 'role',
      relationsEntryBlock: '  iamRoleTable: {},',
      schemaEntryLine: '  iamRole: iamRoleTable,',
    });

    expect(result).to.contain('// AURORA:MODULE:SCHEMA-IMPORTS:role-START');
    expect(result).to.contain('// AURORA:MODULE:SCHEMA-IMPORTS:role-END');
  });

  it('adding a second module does not remove the first module entry', () => {
    const afterFirst = upsertBcRelationsFile(SKELETON, {
      importLine: "import { iamRoleTable } from './role/infrastructure/drizzle/iam-drizzle-role.schema';",
      moduleKey: 'role',
      relationsEntryBlock: '  iamRoleTable: {},',
      schemaEntryLine: '  iamRole: iamRoleTable,',
    });

    const afterSecond = upsertBcRelationsFile(afterFirst, {
      importLine: "import { iamTagTable } from './tag/infrastructure/drizzle/iam-drizzle-tag.schema';",
      moduleKey: 'tag',
      relationsEntryBlock: '  iamTagTable: {},',
      schemaEntryLine: '  iamTag: iamTagTable,',
    });

    // first module's entries survive
    expect(afterSecond).to.contain('iamRole: iamRoleTable,');
    expect(afterSecond).to.contain('iamRoleTable: {},');
    // second module's entries are present too
    expect(afterSecond).to.contain('iamTag: iamTagTable,');
    expect(afterSecond).to.contain('iamTagTable: {},');
  });

  it('re-upserting the SAME module updates only that module block (no duplication)', () => {
    const afterFirst = upsertBcRelationsFile(SKELETON, {
      importLine: "import { iamRoleTable } from './role/infrastructure/drizzle/iam-drizzle-role.schema';",
      moduleKey: 'role',
      relationsEntryBlock: '  iamRoleTable: {},',
      schemaEntryLine: '  iamRole: iamRoleTable,',
    });

    const afterUpdate = upsertBcRelationsFile(afterFirst, {
      importLine: "import { iamRoleTable } from './role/infrastructure/drizzle/iam-drizzle-role.schema';",
      moduleKey: 'role',
      relationsEntryBlock: '  iamRoleTable: { permissions: r.many.iamPermissionTable() },',
      schemaEntryLine: '  iamRole: iamRoleTable,',
    });

    const occurrences = (afterUpdate.match(/iamRoleTable: \{/g) ?? []).length;
    expect(occurrences).to.equal(1);
    expect(afterUpdate).to.contain('iamRoleTable: { permissions: r.many.iamPermissionTable() },');
    expect(afterUpdate).to.not.contain('iamRoleTable: {},');
  });

  it('is idempotent — running the same upsert twice yields identical output', () => {
    const entry = {
      importLine: "import { iamRoleTable } from './role/infrastructure/drizzle/iam-drizzle-role.schema';",
      moduleKey: 'role',
      relationsEntryBlock: '  iamRoleTable: {},',
      schemaEntryLine: '  iamRole: iamRoleTable,',
    };

    const once = upsertBcRelationsFile(SKELETON, entry);
    const twice = upsertBcRelationsFile(once, entry);

    expect(twice).to.equal(once);
  });

  it('emptyBcRelationsSkeleton names the schema/relations exports after the BC (camelCase)', () => {
    expect(SKELETON).to.contain('export const iamSchema');
    expect(SKELETON).to.contain('export const iamRelations');
    expect(SKELETON).to.contain("import { defineRelations } from 'drizzle-orm';");
  });
});
