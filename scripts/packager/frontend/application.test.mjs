/**
 * Tests for `applyAuroraProviderClean` (complete-custom-fields-capability, task 3.5) — the
 * `aurora.provider.ts` scaffold edit `application.mjs`'s packaging pipeline applies before
 * publishing the frontend application template.
 *
 * Drives the packager's own exported function over an IN-MEMORY copy of the REAL source file
 * (`frontend/src/app/aurora.provider.ts`), the same "real input, not a fabricated fixture"
 * philosophy `monorepo.test.mjs` documents: a fabricated fixture would only prove the transform
 * works on input someone invented, not that it still matches what the dev app actually ships.
 * `applyAuroraProviderClean` is exported specifically so this test can call it directly —
 * `application.mjs`'s top-level pipeline is guarded behind `invokedDirectly` (mirroring
 * `monorepo.mjs`), so importing this module for its function never runs the whole publish
 * pipeline, which would otherwise write into the committed CLI mirror
 * (`packages/cli/src/templates/frontend/application` — out of this task's scope, task 6.5's job).
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { IndentationText, NewLineKind, Project, QuoteKind } from 'ts-morph';
import { applyAuroraProviderClean, applyLayoutClean } from './application.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const REAL_SOURCE_PATH = path.join(REPO_ROOT, 'frontend', 'src', 'app', 'aurora.provider.ts');

function cleanedRealSource() {
  const realContent = fs.readFileSync(REAL_SOURCE_PATH, 'utf8');
  const project = new Project({
    useInMemoryFileSystem: true,
    manipulationSettings: {
      indentationText: IndentationText.FourSpaces,
      newLineKind: NewLineKind.LineFeed,
      quoteKind: QuoteKind.Single,
      useTrailingCommas: false,
    },
  });
  const sourceFile = project.createSourceFile('aurora.provider.ts', realContent);

  applyAuroraProviderClean(sourceFile);

  return sourceFile.getFullText();
}

describe('applyAuroraProviderClean — CustomFieldCatalogService strip (task 3.5)', () => {
  it('removes the tools adapter import', () => {
    const cleaned = cleanedRealSource();
    // Non-tautological: if the strip were missing, the real source's import line survives verbatim.
    assert.ok(
      !cleaned.includes('CustomFieldCatalogToolsAdapter'),
      'expected the tools adapter class name to be gone from the cleaned source',
    );
    assert.ok(
      !cleaned.includes('custom-field-catalog.adapter'),
      'expected the tools adapter import specifier to be gone from the cleaned source',
    );
  });

  it('removes the CustomFieldCatalogService port import', () => {
    const cleaned = cleanedRealSource();
    assert.ok(
      !cleaned.includes('CustomFieldCatalogService'),
      'expected every reference to the port (import + provider entry) to be gone',
    );
  });

  it('removes the { provide: CustomFieldCatalogService, useClass: ... } provider entry', () => {
    const cleaned = cleanedRealSource();
    assert.ok(
      !cleaned.includes('provide: CustomFieldCatalogService'),
      'expected the provider array entry to be removed',
    );
  });

  it('leaves no "apps/tools" reference behind (matches the packager\'s own post-clean guard)', () => {
    const cleaned = cleanedRealSource();
    assert.ok(
      !cleaned.includes('apps/tools'),
      'a leftover apps/tools reference would dangle in a scaffold with no tools bounded context',
    );
  });

  it('removes the explanatory comment ABOVE the port import together with the import itself (T-163 fix 8)', () => {
    // The comment explains why the port is imported from the file-level tsconfig alias instead of
    // the folder barrel. Once the import is stripped, the comment has nothing left to explain and
    // must not survive as an orphan above an unrelated import in the scaffold.
    const cleaned = cleanedRealSource();
    assert.ok(
      !cleaned.includes('File-level alias (HR-BARRELS-004 case 9'),
      'the CustomFieldCatalogService import comment must be removed together with that import',
    );
    assert.ok(
      !cleaned.includes("NOT the folder's `custom-field-capture-form` barrel"),
      'the CustomFieldCatalogService import comment must be removed together with that import',
    );
  });
});

describe('applyAuroraProviderClean — CurrentAccountService swap keeps working (pre-existing behavior)', () => {
  it('still swaps CurrentAccountIamAdapter for AnonymousCurrentAccountAdapter', () => {
    const cleaned = cleanedRealSource();
    assert.ok(
      !cleaned.includes('CurrentAccountIamAdapter'),
      'the refactor into applyAuroraProviderClean must not regress the existing IAM-adapter strip',
    );
    assert.ok(
      cleaned.includes('AnonymousCurrentAccountAdapter'),
      'the anonymous default adapter must still be wired in',
    );
    assert.ok(
      cleaned.includes('provide: CurrentAccountService'),
      'CurrentAccountService itself must stay bound (to the anonymous adapter)',
    );
  });
});

describe('the scaffold frontend dependency floor', () => {
  it('requires a core-front that exports the Query DSL (2.0.1 or higher)', () => {
    const mirrorPackageJson = path.join(
      REPO_ROOT,
      'packages',
      'cli',
      'src',
      'templates',
      'frontend',
      'application',
      'package.json',
    );
    const range = JSON.parse(fs.readFileSync(mirrorPackageJson, 'utf8')).dependencies['@aurorajs.dev/core-front'];
    const match = /^[\^~]?(\d+)\.(\d+)\.(\d+)$/.exec(range);
    assert.ok(match, `unexpected core-front range '${range}'`);
    const [major, minor, patch] = match.slice(1).map(Number);
    // Query DSL symbols (QueryStatement, WHERE_OPERATOR, ...) arrive with 2.0.1; the 1.x line lacks them.
    const atLeast201 = major > 2 || (major === 2 && (minor > 0 || patch >= 1));
    assert.ok(atLeast201, `core-front floor '${range}' resolves a version without the Query DSL`);
  });
});

describe('applyLayoutClean — the tools assistant chat mount is stripped (task 2.15)', () => {
  const LAYOUT_PATH = path.join(
    REPO_ROOT,
    'frontend',
    'src',
    'app',
    'domains',
    'admin',
    'layout',
    'layout.component.ts',
  );

  function cleanedLayout() {
    const project = new Project({
      useInMemoryFileSystem: true,
      manipulationSettings: {
        indentationText: IndentationText.TwoSpaces,
        newLineKind: NewLineKind.LineFeed,
        quoteKind: QuoteKind.Single,
        useTrailingCommas: true,
      },
    });
    const sourceFile = project.createSourceFile(
      'layout.component.ts',
      fs.readFileSync(LAYOUT_PATH, 'utf8'),
    );
    applyLayoutClean(sourceFile);
    return sourceFile.getFullText();
  }

  it('the real layout mounts the chat (otherwise the strip would prove nothing)', () => {
    const real = fs.readFileSync(LAYOUT_PATH, 'utf8');
    assert.ok(real.includes('<au-tools-assistant-chat />'));
    assert.ok(real.includes('ToolsAssistantChat'));
  });

  it('removes the import, the imports-array entry and the template element', () => {
    const cleaned = cleanedLayout();
    assert.ok(!cleaned.includes('ToolsAssistantChat'), 'class reference left behind');
    assert.ok(!cleaned.includes('au-tools-assistant-chat'), 'template element left behind');
    assert.ok(!cleaned.includes('apps/tools'), 'dangling apps/tools import left behind');
  });

  it('keeps the manual help panel and the rest of the layout', () => {
    const cleaned = cleanedLayout();
    assert.ok(cleaned.includes('<au-manual-help-panel />'));
    assert.ok(cleaned.includes('ManualHelpPanel,'));
    assert.ok(cleaned.includes('<hlm-toaster />'));
    assert.ok(cleaned.includes("import { AppSidebar } from './sidebar/app-sidebar';"));
  });
});
