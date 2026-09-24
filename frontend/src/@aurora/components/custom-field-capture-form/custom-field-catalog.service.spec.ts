/**
 * Tests for the `CustomFieldCatalogService` port (complete-custom-fields-capability, task 3.1).
 *
 * HR-PORTS-001: `@aurora` may declare the abstract contract, but must stay free of any
 * `tools`-domain coupling — no import of `app/domains/admin/apps/tools`, no `Tools*` GraphQL
 * type. The concrete adapter (task 3.2) lives in the `tools` domain instead.
 */
import { of, type Observable } from 'rxjs';
import { CustomFieldCatalogService, type CustomFieldCatalog } from './index';

/**
 * Minimal duck-typed surface of `node:fs`'s `readFileSync` this spec needs. The module is
 * imported dynamically below via a CONCATENATED specifier (`['node', 'fs'].join(':')`), never
 * the literal `'node:fs'` — this browser-targeted test bundle has no `@types/node` (not a
 * frontend devDependency), and a literal specifier would fail TypeScript's module resolution at
 * compile time. The concatenation defeats static analysis, so TS types the dynamic `import()` as
 * `any` and skips resolution entirely. It still resolves at RUNTIME: `ng test` executes specs in
 * a real Node.js process (jsdom only adds `window`/`document` on top of it).
 */
interface MinimalNodeFs {
  readFileSync(path: string, encoding: string): string;
}

async function readNodeFs(): Promise<MinimalNodeFs> {
  const specifier = ['node', 'fs'].join(':');
  return (await import(specifier)) as unknown as MinimalNodeFs;
}

// Relative to the Vitest process cwd (the `frontend/` project root, per `ng test`) — avoids
// `import.meta.url`, which esbuild rewrites to point at the bundled chunk rather than this
// source file once the spec is bundled for execution.
const FOLDER = 'src/@aurora/components/custom-field-capture-form/';
/** Every source file this port's folder owns — a future file added here must be added to this list too. */
const SOURCE_FILES = [
  'index.ts',
  'custom-field-catalog.service.ts',
  'lib/custom-field-catalog.types.ts',
  'lib/custom-field-capture-layout.ts',
];

/** Minimal concrete subclass — proves the abstract signature is `fetch(entityType: string): Observable<CustomFieldCatalog>`. */
class FakeCustomFieldCatalogService extends CustomFieldCatalogService {
  fetch(entityType: string): Observable<CustomFieldCatalog> {
    return of({
      groups:
        entityType === 'Known'
          ? [{ groupId: 'g1', rowId: 1, label: 'Group', definitions: [] }]
          : [],
    });
  }
}

describe('CustomFieldCatalogService (custom-field-value-frontend, task 3.1)', () => {
  it('is exported from the component barrel', () => {
    expect(typeof CustomFieldCatalogService).toBe('function');
  });

  it('a concrete subclass can implement fetch(entityType): Observable<CustomFieldCatalog>', () => {
    const service = new FakeCustomFieldCatalogService();
    let result: CustomFieldCatalog | undefined;
    service.fetch('Known').subscribe((catalog) => (result = catalog));

    // Non-tautological: a wrong signature (extra required arg, different return shape) fails to
    // compile; a wrong runtime wiring leaves `result` undefined or mismatched.
    expect(result).toEqual({
      groups: [{ groupId: 'g1', rowId: 1, label: 'Group', definitions: [] }],
    });
  });

  it('no file in this folder imports the tools domain or a Tools* GraphQL type (HR-PORTS-001)', async () => {
    const fs = await readNodeFs();

    for (const relativePath of SOURCE_FILES) {
      const content = fs.readFileSync(FOLDER + relativePath, 'utf-8');
      // Matches only an actual import/export specifier naming the tools domain — not prose
      // (this file's own JSDoc mentions "apps/tools" as documentation, not as an import).
      expect(content, `${relativePath} must not import from the tools domain`).not.toMatch(
        /from\s+['"][^'"]*apps\/tools[^'"]*['"]/,
      );
      expect(content, `${relativePath} must not reference a Tools* GraphQL type`).not.toMatch(
        /\bTools[A-Z]\w*/,
      );
    }
  });
});
