/**
 * `static-graphql-documents` D3 — clean break of the runtime `fields`
 * composition across the scaffold `src/templates/frontend/application/`
 * (files copied verbatim into freshly-initialized projects, hand-authored,
 * never regenerated). These are DRIFT-GUARD tests over the scaffold read
 * from disk (mirrors the established pattern in
 * `aggregate-shell-scaffold-headers.test.ts`) — the scaffold is plain
 * TypeScript, not an `.eta` template, so there is nothing to `render()`.
 *
 * Scope note: tasks.md §4 names `use-graphql-list.ts` / `use-graphql-detail.ts`
 * / `use-aggregate-shell.ts` / `use-graphql-paginate.ts` /
 * `use-graphql-find-by-id.ts` explicitly. This file ALSO covers
 * `use-graphql-find.ts` / `use-graphql-get.ts` (siblings of the two named
 * atoms, wrapping the same fetchers, same `fields?` param) and
 * `use-pivot-membership.ts` / `use-async-search-list.ts` (both consume a
 * `fields?` config field forwarded into `useGraphqlGet`/`useGraphqlPaginate`)
 * — left out of the task list but structurally required for the scaffold to
 * stay internally consistent once the fetchers drop `fields`.
 */

import { expect } from 'chai';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = join(TEST_DIR, '../../../src/templates/frontend/application');
const GRAPHQL_MODULE = join(APP_ROOT, 'src/@aurora/modules/graphql');
const ATOMS_DIR = join(APP_ROOT, 'src/@aurora/composables/atoms/graphql');
const PRESETS_DIR = join(APP_ROOT, 'src/@aurora/composables/presets');

function read(path: string): string {
  return readFileSync(path, 'utf8');
}

/**
 * Strips `/* ... *\/` block comments and `// ...` line comments before
 * checking for the vestigial `fields` param/field — several files
 * legitimately MENTION "fields" in prose (e.g. explaining what changed),
 * which must not trip a drift-guard aimed at actual code.
 */
function stripComments(source: string): string {
  return source.replaceAll(/\/\*[\s\S]*?\*\//g, '').replaceAll(/\/\/.*$/gm, '');
}

describe('frontend scaffold — clean break of runtime `fields` composition (D3)', () => {
  it('parse-gql-fields.ts is deleted', () => {
    expect(existsSync(join(GRAPHQL_MODULE, 'parse-gql-fields.ts'))).to.equal(false);
  });

  it('the @aurora/modules/graphql barrel does not re-export parseGqlFields', () => {
    const barrel = read(join(GRAPHQL_MODULE, 'index.ts'));
    expect(barrel).to.not.include('parseGqlFields');
    expect(barrel).to.not.include('parse-gql-fields');
  });

  describe('query fetchers', () => {
    for (const file of ['query-find.ts', 'query-get.ts', 'query-find-by-id.ts', 'query-paginate.ts']) {
      it(`${file}: no fields param, no parseGqlFields, imports TypedDocumentNode`, () => {
        const src = stripComments(read(join(GRAPHQL_MODULE, 'fetchers', file)));
        expect(src, `${file} must not reference fields`).to.not.match(/\bfields\b/);
        expect(src, `${file} must not call parseGqlFields`).to.not.include('parseGqlFields');
        expect(src, `${file} must import TypedDocumentNode`).to.include('TypedDocumentNode');
      });
    }
  });

  describe('mutation fetchers', () => {
    for (const file of [
      'mutate-create.ts',
      'mutate-update.ts',
      'mutate-delete-by-id.ts',
      'mutate-delete-by-keys.ts',
      'mutate-delete.ts',
      'mutate-insert.ts',
    ]) {
      it(`${file}: typed from the document, no Record<string, unknown> escape hatch`, () => {
        const src = read(join(GRAPHQL_MODULE, 'fetchers', file));
        expect(src, `${file} must import TypedDocumentNode`).to.include('TypedDocumentNode');
        expect(src, `${file} must not fall back to Record<string, unknown> mutation result typing`).to.not.include(
          'apollo.mutate<Record<string, unknown>>',
        );
      });
    }
  });

  describe('composables/atoms (task 4.4 + siblings)', () => {
    for (const file of ['use-graphql-paginate.ts', 'use-graphql-find-by-id.ts', 'use-graphql-find.ts', 'use-graphql-get.ts']) {
      it(`${file}: no fields param forwarded to the fetcher`, () => {
        const src = stripComments(read(join(ATOMS_DIR, file)));
        expect(src, `${file} must not reference fields`).to.not.match(/\bfields\b/);
      });
    }
  });

  describe('composables/presets (task 4.4)', () => {
    it('use-graphql-list.ts: GraphqlListConfig drops fields', () => {
      const src = stripComments(read(join(PRESETS_DIR, 'use-graphql-list.ts')));
      expect(src).to.not.match(/\bfields\b/);
    });

    it('use-graphql-detail.ts: GraphqlDetailConfig drops fields', () => {
      const src = stripComments(read(join(PRESETS_DIR, 'use-graphql-detail.ts')));
      expect(src).to.not.match(/\bfields\b/);
    });

    it('use-aggregate-shell.ts: no fields reference', () => {
      const src = stripComments(read(join(PRESETS_DIR, 'use-aggregate-shell.ts')));
      expect(src).to.not.match(/\bfields\b/);
    });

    it('use-pivot-membership.ts: PivotMembershipConfig.pivotConfig drops fields (dead field, never forwarded)', () => {
      const src = stripComments(read(join(PRESETS_DIR, 'use-pivot-membership.ts')));
      expect(src).to.not.match(/\bfields\b/);
    });
  });

  it('use-async-search-list.ts (lib): UseAsyncSearchListConfig.listConfig drops fields', () => {
    const src = stripComments(read(join(APP_ROOT, 'src/@aurora/lib/use-async-search-list.ts')));
    expect(src).to.not.match(/\bfields\b/);
  });

  it('graphql.types.ts: GraphQLStatements has no fields field', () => {
    const src = stripComments(read(join(GRAPHQL_MODULE, 'graphql.types.ts')));
    expect(src).to.not.match(/\bfields\b/);
  });

  describe('codegen.ts (task 4.1)', () => {
    it('adds a documents glob and the typescript-operations plugin', () => {
      const src = read(join(APP_ROOT, 'codegen.ts'));
      expect(src).to.match(/documents:\s*\[/);
      expect(src).to.include("'src/**/*.{graphql,widgets}.ts'");
    });

    it('splits schema types and operation types into two outputs', () => {
      const src = read(join(APP_ROOT, 'codegen.ts'));
      expect(src).to.match(
        /'\.\/src\/app\/aurora\.types\.ts': \{\s*plugins: \[\s*'typescript',\s*\{ add: \{ placement: 'append', content: "export type \* from '\.\/aurora\.operations';" \} \},?\s*\]/,
      );
      expect(src).to.match(
        /'\.\/src\/app\/aurora\.operations\.ts': \{\s*plugins: \['typescript-operations'\],\s*config: \{ \.\.\.typesConfig, importSchemaTypesFrom: '\.\/src\/app\/aurora\.types\.ts' \}/,
      );
    });
  });
});
