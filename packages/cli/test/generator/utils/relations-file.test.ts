/**
 * Per-BC Drizzle relations assembly file — idempotent incremental update
 * (tasks.md group 13, design.md D12).
 *
 * RQB v2 (`defineRelations`) requires every module's relations declared in a
 * SINGLE assembly per bounded context. `upsertBcRelationsFile` is the
 * ts-morph AST-based upsert that lets regenerating ONE module update only
 * that module's property inside the `<bc>Schema` object literal, the
 * `defineRelations` callback's returned object literal, and the barrel
 * import — leaving every other module's property untouched — and produces
 * byte-identical output when run twice with the same input (idempotent).
 *
 * Amendment group 13 (user rationale): the previous `// AURORA:*` text
 * markers were removed ("no aportan nada, el código es suficientemente
 * semántico") — the anchors are now structural (AST nodes), not comments.
 */

import { expect } from 'chai';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { BcRelationsModuleEntry } from '../../../src/generator/utils/relations-file.js';

import {
  emptyBcRelationsSkeleton,
  upsertBcRelationsFile,
} from '../../../src/generator/utils/relations-file.js';

const SKELETON = emptyBcRelationsSkeleton('iam');

// Mirrors CodeWriter's own ts-morph Project manipulationSettings
// (code-writer.ts constructor) — single quotes, 2-space indent, no forced
// trailing commas. The final on-disk shape is normalized by the consumer's
// own Prettier pass (`saveAndTrack`), so exact whitespace here is
// representative, not load-bearing.
function makeSourceFile(content: string) {
  const project = new Project({
    manipulationSettings: {
      indentationText: IndentationText.TwoSpaces,
      newLineKind: NewLineKind.LineFeed,
      quoteKind: QuoteKind.Single,
      usePrefixAndSuffixTextForRename: false,
      useTrailingCommas: false,
    },
    useInMemoryFileSystem: true,
  });
  return project.createSourceFile('iam.relations.ts', content);
}

const ROLE_ENTRY: BcRelationsModuleEntry = {
  importPath: '@app/iam/role',
  key: 'iamRole',
  relations: [],
  tableSymbol: 'iamRoleTable',
};

describe('upsertBcRelationsFile', () => {
  it('inserts a module entry into an empty skeleton', () => {
    const sourceFile = makeSourceFile(SKELETON);

    upsertBcRelationsFile(sourceFile, 'iam', {
      importPath: '@app/iam/drizzle-showcase',
      key: 'iamDrizzleShowcase',
      relations: [],
      tableSymbol: 'iamDrizzleShowcaseTable',
    });

    const written = sourceFile.getFullText();
    expect(written).to.match(
      /import \{ iamDrizzleShowcaseTable \} from '@app\/iam\/drizzle-showcase';/,
    );
    expect(written).to.contain('iamDrizzleShowcase: iamDrizzleShowcaseTable');
    expect(written).to.contain('iamDrizzleShowcase: {}');
  });

  it('does NOT emit any AURORA marker comments', () => {
    const sourceFile = makeSourceFile(SKELETON);

    upsertBcRelationsFile(sourceFile, 'iam', ROLE_ENTRY);

    expect(sourceFile.getFullText()).to.not.contain('AURORA:');
  });

  it('adding a second module does not remove the first module entry', () => {
    const sourceFile = makeSourceFile(SKELETON);

    upsertBcRelationsFile(sourceFile, 'iam', ROLE_ENTRY);
    upsertBcRelationsFile(sourceFile, 'iam', {
      importPath: '@app/iam/tag',
      key: 'iamTag',
      relations: [],
      tableSymbol: 'iamTagTable',
    });

    const written = sourceFile.getFullText();
    // first module's entries survive
    expect(written).to.contain('iamRole: iamRoleTable');
    expect(written).to.match(/import \{ iamRoleTable \} from '@app\/iam\/role';/);
    // second module's entries are present too
    expect(written).to.contain('iamTag: iamTagTable');
    expect(written).to.match(/import \{ iamTagTable \} from '@app\/iam\/tag';/);
  });

  it('re-upserting the SAME module updates only that module property (no duplication)', () => {
    const sourceFile = makeSourceFile(SKELETON);

    upsertBcRelationsFile(sourceFile, 'iam', ROLE_ENTRY);
    upsertBcRelationsFile(sourceFile, 'iam', {
      ...ROLE_ENTRY,
      relations: [{ expression: 'r.many.iamPermission()', label: 'permissions' }],
    });

    const written = sourceFile.getFullText();
    expect((written.match(/iamRole: iamRoleTable/g) ?? []).length).to.equal(1);
    expect((written.match(/import \{ iamRoleTable \}/g) ?? []).length).to.equal(1);
    expect(written).to.match(/iamRole:\s*\{\s*\n\s*permissions:\s*r\.many\.iamPermission\(\),/);
    expect(written).to.not.contain('iamRole: {}');
  });

  it('is idempotent — running the same upsert twice yields identical output', () => {
    const sourceFile = makeSourceFile(SKELETON);

    upsertBcRelationsFile(sourceFile, 'iam', ROLE_ENTRY);
    const once = sourceFile.getFullText();

    upsertBcRelationsFile(sourceFile, 'iam', ROLE_ENTRY);
    const twice = sourceFile.getFullText();

    expect(twice).to.equal(once);
  });

  it('preserves a relation-less module as an empty object property (never removes the property)', () => {
    const sourceFile = makeSourceFile(SKELETON);

    upsertBcRelationsFile(sourceFile, 'iam', {
      importPath: '@app/iam/tag',
      key: 'iamTag',
      relations: [{ expression: 'r.one.iamAccount()', label: 'account' }],
      tableSymbol: 'iamTagTable',
    });
    upsertBcRelationsFile(sourceFile, 'iam', {
      importPath: '@app/iam/tag',
      key: 'iamTag',
      relations: [],
      tableSymbol: 'iamTagTable',
    });

    const written = sourceFile.getFullText();
    expect(written).to.match(/iamTag:\s*\{\}/);
    expect(written).to.not.contain('account: r.one.iamAccount()');
  });

  it('emits the callback with NO parameter when every module has empty relations (nothing reads `r`)', () => {
    const sourceFile = makeSourceFile(SKELETON);

    upsertBcRelationsFile(sourceFile, 'iam', ROLE_ENTRY);

    const written = sourceFile.getFullText();
    expect(written).to.match(/defineRelations\(iamSchema,\s*\(\)\s*=>\s*\(\{/);
    expect(written).to.not.match(/defineRelations\(iamSchema,\s*\(r\)/);
  });

  it('emits the callback WITH the `r` parameter once a module declares a relation', () => {
    const sourceFile = makeSourceFile(SKELETON);

    upsertBcRelationsFile(sourceFile, 'iam', {
      ...ROLE_ENTRY,
      relations: [{ expression: 'r.many.iamPermission()', label: 'permissions' }],
    });

    const written = sourceFile.getFullText();
    expect(written).to.match(/defineRelations\(iamSchema,\s*\(r\)\s*=>\s*\(\{/);
  });

  it('drops the `r` parameter again once the only relation-carrying module is cleared back to empty', () => {
    const sourceFile = makeSourceFile(SKELETON);

    upsertBcRelationsFile(sourceFile, 'iam', {
      ...ROLE_ENTRY,
      relations: [{ expression: 'r.many.iamPermission()', label: 'permissions' }],
    });
    upsertBcRelationsFile(sourceFile, 'iam', { ...ROLE_ENTRY, relations: [] });

    const written = sourceFile.getFullText();
    expect(written).to.match(/defineRelations\(iamSchema,\s*\(\)\s*=>\s*\(\{/);
  });

  it('keeps the `r` parameter when a SECOND module still carries a relation after the first is cleared', () => {
    const sourceFile = makeSourceFile(SKELETON);

    upsertBcRelationsFile(sourceFile, 'iam', {
      ...ROLE_ENTRY,
      relations: [{ expression: 'r.many.iamPermission()', label: 'permissions' }],
    });
    upsertBcRelationsFile(sourceFile, 'iam', {
      importPath: '@app/iam/tag',
      key: 'iamTag',
      relations: [{ expression: 'r.one.iamAccount()', label: 'account' }],
      tableSymbol: 'iamTagTable',
    });
    upsertBcRelationsFile(sourceFile, 'iam', { ...ROLE_ENTRY, relations: [] });

    const written = sourceFile.getFullText();
    expect(written).to.match(/defineRelations\(iamSchema,\s*\(r\)\s*=>\s*\(\{/);
  });

  it('keeps the `r` parameter when a hand-written spread element reads `r` (golden rule 1: read the fact, never infer from shape)', () => {
    const sourceFile = makeSourceFile(
      `/**
* @aurora-catalyst-generated
* @source blueprint/iam
*/
import { defineRelations } from 'drizzle-orm';

export const iamSchema = {
};

export const iamRelations = defineRelations(iamSchema, (r) => ({
  ...customRelations(r),
}));
`,
    );

    // Upsert an UNRELATED module with empty relations — the shape-based heuristic this
    // fix replaces would see only empty `{}` object literals among the GENERATED
    // properties and drop `r`, breaking the hand-written spread that still reads it.
    upsertBcRelationsFile(sourceFile, 'iam', { ...ROLE_ENTRY, relations: [] });

    const written = sourceFile.getFullText();
    expect(written).to.match(/defineRelations\(iamSchema,\s*\(r\)\s*=>\s*\(\{/);
    expect(written).to.contain('...customRelations(r)');
  });

  it('keeps the `r` parameter when a hand-written property initializer is a call expression reading `r`', () => {
    const sourceFile = makeSourceFile(
      `/**
* @aurora-catalyst-generated
* @source blueprint/iam
*/
import { defineRelations } from 'drizzle-orm';

export const iamSchema = {
};

export const iamRelations = defineRelations(iamSchema, (r) => ({
  legacyManual: buildLegacyManualRelations(r),
}));
`,
    );

    upsertBcRelationsFile(sourceFile, 'iam', { ...ROLE_ENTRY, relations: [] });

    const written = sourceFile.getFullText();
    expect(written).to.match(/defineRelations\(iamSchema,\s*\(r\)\s*=>\s*\(\{/);
    expect(written).to.contain('legacyManual: buildLegacyManualRelations(r)');
  });

  it('removes the `r` parameter when every property is an empty object literal, spreads and calls included', () => {
    const sourceFile = makeSourceFile(
      `/**
* @aurora-catalyst-generated
* @source blueprint/iam
*/
import { defineRelations } from 'drizzle-orm';

export const iamSchema = {
};

export const iamRelations = defineRelations(iamSchema, (r) => ({
  iamRole: {},
}));
`,
    );

    upsertBcRelationsFile(sourceFile, 'iam', { ...ROLE_ENTRY, relations: [] });

    const written = sourceFile.getFullText();
    expect(written).to.match(/defineRelations\(iamSchema,\s*\(\)\s*=>\s*\(\{/);
  });

  it('emptyBcRelationsSkeleton names the schema/relations exports after the BC (camelCase), marker-free', () => {
    expect(SKELETON).to.contain('export const iamSchema');
    expect(SKELETON).to.contain('export const iamRelations');
    expect(SKELETON).to.contain("import { defineRelations } from 'drizzle-orm';");
    expect(SKELETON).to.not.contain('AURORA:');
  });

  it('throws a descriptive error when the `<bc>Schema` object literal cannot be located', () => {
    const sourceFile = makeSourceFile('// not a relations file\n');

    expect(() => upsertBcRelationsFile(sourceFile, 'iam', ROLE_ENTRY)).to.throw(/iamSchema/);
  });

  it('throws a descriptive error when the `defineRelations` call cannot be located', () => {
    const sourceFile = makeSourceFile('export const iamSchema = {};\n');

    expect(() => upsertBcRelationsFile(sourceFile, 'iam', ROLE_ENTRY)).to.throw(/defineRelations/);
  });
});
