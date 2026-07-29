/**
 * Behavior contract test for `addDecoratorPropertyItem` — runs against the REAL helper
 * exported from `./code-writer.mjs` (no re-implementation), so a regression in the helper
 * makes this test fail.
 *
 * Runner: Node's built-in test runner (`node --test`) — ESM-native, so it can import the
 * `.mjs` helper directly, which the backend Jest runner (rootDir `src`, CJS) cannot.
 * Invoke via `pnpm test:packager`.
 *
 * Covers what `cleanAuthenticationModule()` in `../backend/application.mjs` relies on when it
 * injects the anonymous ACCOUNT_LOADER wiring into the published scaffold:
 *   - appends an identifier item to a `@Module` decorator array property
 *   - appends an object-literal string item (`{ provide: TOKEN, useExisting: Bar }`)
 *   - is idempotent (re-adding the same item is a no-op)
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { IndentationText, NewLineKind, Project, QuoteKind, SyntaxKind } from 'ts-morph';
import {
  addDecoratorPropertyItem,
  removeAppsImports,
  removeAppsReferencingElements,
  removeBcEntriesFromNavObject,
  removeObjectItemsByPropertyValue,
  removeProviderFromArray,
  removeSpreadAssignmentsFromObjectLiteral,
} from './code-writer.mjs';

const INITIAL_SOURCE = '@Module({ providers: [Foo] })\nclass SomeModule {}\n';
const OBJECT_ITEM = '{ provide: TOKEN, useExisting: Bar }';

function createInMemorySourceFile(code) {
  const project = new Project({
    useInMemoryFileSystem: true,
    manipulationSettings: {
      indentationText: IndentationText.FourSpaces,
      newLineKind: NewLineKind.LineFeed,
      quoteKind: QuoteKind.Single,
      useTrailingCommas: false,
    },
  });
  return project.createSourceFile('in-memory.ts', code);
}

function getProvidersArray(sourceFile) {
  const decorator = sourceFile.getClassOrThrow('SomeModule').getDecoratorOrThrow('Module');
  const moduleOptions = decorator.getArguments()[0];
  const providers = moduleOptions.getPropertyOrThrow('providers');
  return providers.getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);
}

describe('addDecoratorPropertyItem (real helper)', () => {
  it('appends a plain identifier to the providers array', () => {
    const sf = createInMemorySourceFile(INITIAL_SOURCE);

    addDecoratorPropertyItem(sf, 'SomeModule', 'Module', 'providers', 'Bar');

    const elements = getProvidersArray(sf)
      .getElements()
      .map((e) => e.getText().trim());
    assert.ok(elements.includes('Foo'), 'keeps the existing item');
    assert.ok(elements.includes('Bar'), 'adds the new item');
  });

  it('appends an object-literal string item', () => {
    const sf = createInMemorySourceFile(INITIAL_SOURCE);

    addDecoratorPropertyItem(sf, 'SomeModule', 'Module', 'providers', OBJECT_ITEM);

    const arrayText = getProvidersArray(sf).getText();
    assert.ok(arrayText.includes('provide: TOKEN'));
    assert.ok(arrayText.includes('useExisting: Bar'));
  });

  it('appends both an identifier and an object-literal in sequence', () => {
    const sf = createInMemorySourceFile(INITIAL_SOURCE);

    addDecoratorPropertyItem(sf, 'SomeModule', 'Module', 'providers', 'Bar');
    addDecoratorPropertyItem(sf, 'SomeModule', 'Module', 'providers', OBJECT_ITEM);

    assert.equal(getProvidersArray(sf).getElements().length, 3);
  });

  it('is idempotent: re-adding an existing identifier is a no-op', () => {
    const sf = createInMemorySourceFile(INITIAL_SOURCE);

    addDecoratorPropertyItem(sf, 'SomeModule', 'Module', 'providers', 'Bar');
    addDecoratorPropertyItem(sf, 'SomeModule', 'Module', 'providers', 'Bar');

    const barCount = getProvidersArray(sf)
      .getElements()
      .filter((e) => e.getText().trim() === 'Bar').length;
    assert.equal(barCount, 1);
  });

  it('is idempotent: re-adding an existing object-literal is a no-op', () => {
    const sf = createInMemorySourceFile(INITIAL_SOURCE);

    addDecoratorPropertyItem(sf, 'SomeModule', 'Module', 'providers', OBJECT_ITEM);
    addDecoratorPropertyItem(sf, 'SomeModule', 'Module', 'providers', OBJECT_ITEM);

    const matches = getProvidersArray(sf)
      .getElements()
      .filter((e) => e.getText().replace(/\s+/g, '') === OBJECT_ITEM.replace(/\s+/g, '')).length;
    assert.equal(matches, 1);
  });

  it('keeps the AST traversable after modifications (no structural corruption)', () => {
    const sf = createInMemorySourceFile(INITIAL_SOURCE);

    addDecoratorPropertyItem(sf, 'SomeModule', 'Module', 'providers', 'Bar');
    addDecoratorPropertyItem(sf, 'SomeModule', 'Module', 'providers', OBJECT_ITEM);

    assert.equal(getProvidersArray(sf).getElements().length, 3);
  });
});

// ── Helpers for the two new helper tests ────────────────────────────────────

/**
 * Build a source file containing an ObjectLiteralExpression for
 * removeSpreadAssignmentsFromObjectLiteral tests.
 * Source shape: `const obj = { ...iamIcons, ...oAuthIcons, base: 1 };`
 */
function createObjLiteralFile() {
  const code = 'const obj = { ...iamIcons, ...oAuthIcons, base: 1 };\n';
  return createInMemorySourceFile(code);
}

function getObjLiteral(sf) {
  const decl = sf.getVariableDeclarationOrThrow('obj');
  return decl.getInitializerIfKindOrThrow(SyntaxKind.ObjectLiteralExpression);
}

/**
 * Build a source file containing an ArrayLiteralExpression for
 * removeProviderFromArray tests.
 * Source shape reflects a trimmed aurora.provider.ts return body:
 *   const providers = [
 *     provideAuthentication(),
 *     ...provideApollo(),
 *     { provide: AuthenticationService, useClass: AuthAdapter },
 *     { provide: CurrentAccountService, useClass: IamAdapter },
 *     provideAuthenticatedInitializer(inject(CurrentAccountService)),
 *   ];
 */
function createProviderArrayFile() {
  const code =
    'const providers = [\n' +
    '  provideAuthentication(),\n' +
    '  ...provideApollo(),\n' +
    '  { provide: AuthenticationService, useClass: AuthAdapter },\n' +
    '  { provide: CurrentAccountService, useClass: IamAdapter },\n' +
    '  provideAuthenticatedInitializer(inject(CurrentAccountService)),\n' +
    '];\n';
  return createInMemorySourceFile(code);
}

function getProviderArray(sf) {
  const decl = sf.getVariableDeclarationOrThrow('providers');
  return decl.getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);
}

// ── Tests for removeSpreadAssignmentsFromObjectLiteral ───────────────────────

describe('removeSpreadAssignmentsFromObjectLiteral (real helper)', () => {
  it('removes the named spread entries from the object literal', () => {
    const sf = createObjLiteralFile();
    const obj = getObjLiteral(sf);

    removeSpreadAssignmentsFromObjectLiteral(obj, ['iamIcons', 'oAuthIcons']);

    const text = obj.getText();
    assert.ok(!text.includes('iamIcons'), 'iamIcons spread must be gone');
    assert.ok(!text.includes('oAuthIcons'), 'oAuthIcons spread must be gone');
  });

  it('preserves non-targeted properties', () => {
    const sf = createObjLiteralFile();
    const obj = getObjLiteral(sf);

    removeSpreadAssignmentsFromObjectLiteral(obj, ['iamIcons', 'oAuthIcons']);

    const text = obj.getText();
    assert.ok(text.includes('base'), 'non-targeted property must remain');
  });

  it('is a no-op for spreads not in the list', () => {
    const sf = createObjLiteralFile();
    const obj = getObjLiteral(sf);

    removeSpreadAssignmentsFromObjectLiteral(obj, ['unknownIcons']);

    const text = obj.getText();
    assert.ok(text.includes('iamIcons'), 'untargeted spread must remain');
    assert.ok(text.includes('oAuthIcons'), 'untargeted spread must remain');
  });

  it('handles an empty spreadNames list without throwing', () => {
    const sf = createObjLiteralFile();
    const obj = getObjLiteral(sf);

    assert.doesNotThrow(() => removeSpreadAssignmentsFromObjectLiteral(obj, []));
    assert.equal(obj.getProperties().length, 3);
  });
});

// ── Tests for removeProviderFromArray ───────────────────────────────────────

describe('removeProviderFromArray (real helper)', () => {
  it('removes the provider element whose provide matches', () => {
    const sf = createProviderArrayFile();
    const arr = getProviderArray(sf);

    removeProviderFromArray(arr, 'CurrentAccountService');

    const text = arr.getText();
    assert.ok(!text.includes('IamAdapter'), 'matched provider must be removed');
    // provide: CurrentAccountService still appears in the initializer call expression
    // but the object literal { provide: CurrentAccountService, useClass: IamAdapter } is gone
    assert.ok(
      !text.includes('useClass: IamAdapter'),
      'IamAdapter useClass must be gone',
    );
  });

  it('preserves sibling providers that do not match', () => {
    const sf = createProviderArrayFile();
    const arr = getProviderArray(sf);

    removeProviderFromArray(arr, 'CurrentAccountService');

    const text = arr.getText();
    assert.ok(text.includes('AuthenticationService'), 'AuthenticationService provider must remain');
    assert.ok(text.includes('AuthAdapter'), 'AuthAdapter must remain');
  });

  it('preserves the provideAuthenticatedInitializer CallExpression (not an object literal)', () => {
    const sf = createProviderArrayFile();
    const arr = getProviderArray(sf);

    removeProviderFromArray(arr, 'CurrentAccountService');

    const text = arr.getText();
    assert.ok(text.includes('provideAuthenticatedInitializer'), 'initializer call must remain');
  });

  it('stops after the first match (early-return after first removal)', () => {
    // Two elements with the same provide value — only the first must be removed.
    const code =
      'const providers = [\n' +
      '  { provide: Dup, useClass: A },\n' +
      '  { provide: Dup, useClass: B },\n' +
      '];\n';
    const sf = createInMemorySourceFile(code);
    const arr = sf.getVariableDeclarationOrThrow('providers')
      .getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);

    removeProviderFromArray(arr, 'Dup');

    // One element must remain (the second duplicate)
    assert.equal(arr.getElements().length, 1);
    assert.ok(arr.getText().includes('useClass: B'), 'second duplicate must remain');
  });

  it('is a no-op when no element matches', () => {
    const sf = createProviderArrayFile();
    const arr = getProviderArray(sf);
    const before = arr.getElements().length;

    removeProviderFromArray(arr, 'NonExistentService');

    assert.equal(arr.getElements().length, before, 'array length must be unchanged');
  });

  it('skips elements that lack a provide property (optional-chaining branch)', () => {
    // Array contains a CallExpression and a spread, neither has provide — no crash expected.
    const code =
      'const providers = [\n' +
      '  provideAuthentication(),\n' +
      '  ...provideApollo(),\n' +
      '  { provide: Target, useClass: Impl },\n' +
      '];\n';
    const sf = createInMemorySourceFile(code);
    const arr = sf.getVariableDeclarationOrThrow('providers')
      .getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);

    assert.doesNotThrow(() => removeProviderFromArray(arr, 'Target'));
    assert.equal(arr.getElements().length, 2);
  });
});

// ── Tests for removeObjectItemsByPropertyValue (defensive fix) ───────────────

/**
 * Build a source file containing a mixed array for testing the defensive fix.
 * Array shape: one spread element and two object literals — mirrors the real
 * navigation-data.ts `navMain` which mixes `...queueManagerNavigation` spreads
 * with `{ url: '/dashboard', ... }` hardcoded items.
 */
function createMixedNavArray() {
  const code =
    'const navMain = [\n' +
    '  { url: \'/dashboard\', title: \'Dashboard\' },\n' +
    '  ...fooNavigation,\n' +
    '  { url: \'/hub\', title: \'Hub\' },\n' +
    '];\n';
  return createInMemorySourceFile(code);
}

function getMixedNavArray(sf) {
  const decl = sf.getVariableDeclarationOrThrow('navMain');
  return decl.getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);
}

describe('removeObjectItemsByPropertyValue (defensive: mixed array with spreads)', () => {
  it('removes the matching object without throwing on the spread element', () => {
    const sf = createMixedNavArray();
    const arr = getMixedNavArray(sf);

    // Before: 3 elements — two objects and one spread
    assert.equal(arr.getElements().length, 3);

    // Must NOT throw (the bug: SpreadElement has no .getPropertyOrThrow)
    assert.doesNotThrow(() => removeObjectItemsByPropertyValue(arr, 'url', ['/dashboard']));

    // After: the '/dashboard' object is gone, the spread and '/hub' remain
    const text = arr.getText();
    assert.ok(!text.includes("'/dashboard'"), "dashboard object must be removed");
    assert.ok(text.includes('fooNavigation'), 'spread element must survive');
    assert.ok(text.includes("'/hub'"), "hub object must remain");
  });

  it('does not remove object when no value matches', () => {
    const sf = createMixedNavArray();
    const arr = getMixedNavArray(sf);

    removeObjectItemsByPropertyValue(arr, 'url', ['/nonexistent']);

    assert.equal(arr.getElements().length, 3, 'no elements must be removed');
    // Pin the exact survivors: a wrongly-removed non-matching item would fail here even
    // though the length assertion above might pass after a different element was dropped.
    const text = arr.getText();
    assert.ok(text.includes("'/dashboard'"), 'dashboard object must remain');
    assert.ok(text.includes('fooNavigation'), 'spread element must remain');
    assert.ok(text.includes("'/hub'"), 'hub object must remain');
  });

  it('is a no-op on an empty valuesToDelete list', () => {
    const sf = createMixedNavArray();
    const arr = getMixedNavArray(sf);

    assert.doesNotThrow(() => removeObjectItemsByPropertyValue(arr, 'url', []));
    assert.equal(arr.getElements().length, 3);
  });
});


// ── Tests for removeBcEntriesFromNavObject ───────────────────────────────────

/**
 * Build a source file mimicking the navigationData factory return object: several
 * top-level array properties, each wrapped in `satisfies NavItem[]`, mixing BC nav
 * spreads with hardcoded `{ url }` items.
 */
function createNavigationDataFile() {
  const code =
    'const navigationData = () => ({\n' +
    "  navMain: [...fooNavigation, ...barNavigation] satisfies NavItem[],\n" +
    "  navSecondary: [{ title: 'Support', url: '/support' }] satisfies NavItem[],\n" +
    "  projects: [{ title: 'Dashboard', url: '/dashboard' }, ...bazNavigation] satisfies NavItem[],\n" +
    '});\n';
  return createInMemorySourceFile(code);
}

function getNavigationDataReturnObject(sf) {
  const decl = sf.getVariableDeclarationOrThrow('navigationData');
  const arrowFn = decl.getInitializerIfKindOrThrow(SyntaxKind.ArrowFunction);
  return arrowFn.getDescendantsOfKind(SyntaxKind.ObjectLiteralExpression)[0];
}

describe('removeBcEntriesFromNavObject (real helper)', () => {
  it('removes BC spreads and url-matched items across all arrays without throwing', () => {
    const sf = createNavigationDataFile();
    const returnObj = getNavigationDataReturnObject(sf);

    assert.doesNotThrow(() =>
      removeBcEntriesFromNavObject(returnObj, {
        spreadNames: ['fooNavigation', 'barNavigation', 'bazNavigation'],
        urlsToRemove: ['/dashboard'],
      }),
    );

    const text = returnObj.getText();
    // navMain spreads removed → navMain empty
    assert.ok(!text.includes('fooNavigation'), 'fooNavigation spread must be gone');
    assert.ok(!text.includes('barNavigation'), 'barNavigation spread must be gone');
    // projects: both the /dashboard object AND the ...bazNavigation spread removed
    assert.ok(!text.includes("'/dashboard'"), 'dashboard item must be removed from projects');
    assert.ok(!text.includes('bazNavigation'), 'bazNavigation spread must be gone');
    // navSecondary's support item preserved
    assert.ok(text.includes("'/support'"), 'navSecondary support item must be preserved');
  });
});

// ── removeAppsImports / removeAppsReferencingElements ────────────────────────
//
// `cleanAppRoutes` and `cleanAdminNavigation` used to derive the identifiers/paths to strip from
// the BC's directory NAME (`routePathsInNamespaces`, `${camelName}Navigation`, …). A nested BC
// (`gap-finder/workbench`) broke that convention: its route path and its navigation spread name
// don't match the parent BC's name, so the name-derived removal left them behind, and the
// packager's own `FORBIDDEN_SUBSTRING = 'apps'` guard then aborted every run — which is why the
// CLI template mirror could not be regenerated after 2026-07-14.
//
// These two helpers key off the SAME signal the guard checks — a reference to an `apps/` path —
// instead of guessing identifiers from a name. That makes every clean-step correct for ANY BC
// shape, nested or not, with no per-BC enumeration required.

describe('removeAppsImports (real helper)', () => {
  it('removes import declarations whose specifier references an apps/ path, returning their named imports', () => {
    const code =
      "import { iamNavigation } from './apps/iam';\n" +
      "import { gapFinderWorkbenchNavigation } from './apps/gap-finder/workbench';\n" +
      "import type { NavItem } from './layout/sidebar/types';\n";
    const sf = createInMemorySourceFile(code);

    const removedNames = removeAppsImports(sf);

    assert.deepEqual(removedNames.sort(), ['gapFinderWorkbenchNavigation', 'iamNavigation'].sort());
    assert.equal(sf.getImportDeclarations().length, 1, 'only the unrelated import survives');
    assert.ok(sf.getFullText().includes('NavItem'), 'non-apps import must be untouched');
  });

  it('matches apps/ at any relative depth (../../apps/…, ./domains/admin/apps/…)', () => {
    const code =
      "import { hubIcons } from '../../apps/hub/hub-icons.providers';\n" +
      "import { iamWidgetProviders } from './domains/admin/apps/iam/widgets/iam.widgets';\n";
    const sf = createInMemorySourceFile(code);

    const removedNames = removeAppsImports(sf);

    assert.deepEqual(removedNames.sort(), ['hubIcons', 'iamWidgetProviders'].sort());
    assert.equal(sf.getImportDeclarations().length, 0);
  });

  it('does NOT match a directory whose name merely ends in "apps" (e.g. "my-apps")', () => {
    // A naive `.includes('apps/')` WOULD match './my-apps/thing' — the anchored `/` boundary is
    // what keeps this helper from stripping an unrelated import that shares no BC namespace.
    const code = "import { helper } from './my-apps/thing';\n";
    const sf = createInMemorySourceFile(code);

    const removedNames = removeAppsImports(sf);

    assert.deepEqual(removedNames, []);
    assert.equal(sf.getImportDeclarations().length, 1);
  });

  it('is a no-op on a file with no apps/ imports', () => {
    const code = "import type { NavItem } from './layout/sidebar/types';\n";
    const sf = createInMemorySourceFile(code);

    assert.doesNotThrow(() => removeAppsImports(sf));
    assert.equal(sf.getImportDeclarations().length, 1);
  });
});

describe('removeAppsReferencingElements (real helper)', () => {
  function createRoutesArrayFile() {
    const code =
      'const routes = [\n' +
      "  { path: '', redirectTo: 'hub/launchpad', pathMatch: 'full' },\n" +
      "  { path: 'iam', loadChildren: () => import('./apps/iam/iam.routes').then((m) => m.iamRoutes) },\n" +
      "  {\n" +
      "    path: 'gap-finder/workbench',\n" +
      "    loadChildren: () =>\n" +
      "      import('./apps/gap-finder/workbench/workbench.routes').then((m) => m.gapFinderWorkbenchRoutes),\n" +
      "  },\n" +
      "  { path: 'home', loadComponent: () => import('./home/home.component') },\n" +
      '];\n';
    return createInMemorySourceFile(code);
  }

  function getRoutesArray(sf) {
    const decl = sf.getVariableDeclarationOrThrow('routes');
    return decl.getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);
  }

  it('removes every element with a dynamic import into apps/, regardless of path or nesting', () => {
    const sf = createRoutesArrayFile();
    const arr = getRoutesArray(sf);

    removeAppsReferencingElements(arr);

    const text = arr.getText();
    assert.ok(!text.includes('./apps/'), 'no apps/ import may survive');
    assert.equal(arr.getElements().length, 2, 'redirect and home routes must survive');
    assert.ok(text.includes('redirectTo'), 'redirect route must remain');
    assert.ok(text.includes('./home/home.component'), 'non-apps route must remain');
  });

  it('is a no-op on an array with no apps/ references', () => {
    const code =
      'const routes = [\n' +
      "  { path: '', redirectTo: 'hub/launchpad', pathMatch: 'full' },\n" +
      "  { path: 'home', loadComponent: () => import('./home/home.component') },\n" +
      '];\n';
    const sf = createInMemorySourceFile(code);
    const decl = sf.getVariableDeclarationOrThrow('routes');
    const arr = decl.getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);

    removeAppsReferencingElements(arr);

    assert.equal(arr.getElements().length, 2);
  });
});
