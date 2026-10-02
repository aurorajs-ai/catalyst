/**
 * Behavior contract tests for the AST helpers exported from `./code-writer.mjs` — every test runs
 * against the REAL helper (no re-implementation), so a regression in a helper makes its test fail.
 *
 * Runner: Node's built-in test runner (`node --test`) — ESM-native, so it can import the
 * `.mjs` helper directly, which the backend Jest runner (rootDir `src`, CJS) cannot.
 * Invoke via `pnpm test:packager`.
 *
 * Helpers covered: `addDecoratorPropertyItem`, `removeSpreadAssignmentsFromObjectLiteral`,
 * `removeProviderFromArray`, `removeObjectItemsByPropertyValue`, `removeBcEntriesFromNavObject`,
 * `removeAppsImports`, `removeAppsReferencingElements`, and the missing-element contract of
 * `removeDecoratorProperty`, `changeProviderUseClass`, `removeCallExpressionArgument`,
 * `removeObjectProperty` and `removeArrayItemsByValue`.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { IndentationText, NewLineKind, Project, QuoteKind, SyntaxKind } from 'ts-morph';
import {
  addDecoratorPropertyItem,
  changeProviderUseClass,
  removeAppsImports,
  removeAppsReferencingElements,
  removeArrayItemsByValue,
  removeBcEntriesFromNavObject,
  removeCallExpressionArgument,
  removeDecoratorProperty,
  removeImport,
  removeObjectItemsByPropertyValue,
  removeObjectProperty,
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

  it('throws, naming the file and the spread, when a requested spread is not there', () => {
    const sf = createObjLiteralFile();
    const obj = getObjLiteral(sf);

    assert.throws(
      () => removeSpreadAssignmentsFromObjectLiteral(obj, ['iamIcons', 'unknownIcons']),
      /removeSpreadAssignmentsFromObjectLiteral.*unknownIcons.*in-memory\.ts/s,
    );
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

  it('throws, naming the file and the token, when no element matches', () => {
    const sf = createProviderArrayFile();
    const arr = getProviderArray(sf);
    const before = arr.getElements().length;

    assert.throws(
      () => removeProviderFromArray(arr, 'NonExistentService'),
      /removeProviderFromArray.*NonExistentService.*in-memory\.ts/s,
    );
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

  it('throws, naming the file and the value, when no object matches', () => {
    const sf = createMixedNavArray();
    const arr = getMixedNavArray(sf);

    assert.throws(
      () => removeObjectItemsByPropertyValue(arr, 'url', ['/nonexistent']),
      /removeObjectItemsByPropertyValue.*\/nonexistent.*in-memory\.ts/s,
    );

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

describe('removeBcEntriesFromNavObject (missing names)', () => {
  it('does not throw when a spread lives in only one of the arrays', () => {
    const returnObj = getNavigationDataReturnObject(createNavigationDataFile());
    assert.doesNotThrow(() =>
      removeBcEntriesFromNavObject(returnObj, { spreadNames: ['bazNavigation'] }),
    );
    assert.ok(!returnObj.getText().includes('bazNavigation'));
    assert.ok(returnObj.getText().includes('fooNavigation'), 'spreads in other arrays stay');
  });

  it('throws, naming the file and the spread, when no array holds it', () => {
    const returnObj = getNavigationDataReturnObject(createNavigationDataFile());
    assert.throws(
      () => removeBcEntriesFromNavObject(returnObj, { spreadNames: ['fooNavigation', 'ghostNavigation'] }),
      /removeBcEntriesFromNavObject.*\.\.\.ghostNavigation.*in-memory\.ts/s,
    );
  });

  it('throws, naming the file and the url, when no array holds it', () => {
    const returnObj = getNavigationDataReturnObject(createNavigationDataFile());
    assert.throws(
      () =>
        removeBcEntriesFromNavObject(returnObj, {
          spreadNames: [],
          urlsToRemove: ['/ghost'],
        }),
      /removeBcEntriesFromNavObject.*\/ghost.*in-memory\.ts/s,
    );
  });
});

// ── removeAppsImports / removeAppsReferencingElements ────────────────────────
//
// Deriving what to strip from a BC's directory name is not safe: a nested BC
// (`nested-bc/workbench`) owns a route path and a navigation spread name that do NOT match its
// parent BC's name, so a name-derived removal leaves them behind and the packager's own
// `FORBIDDEN_SUBSTRING = 'apps'` guard aborts the run.
//
// These two helpers key off an `apps/` path reference instead of guessing identifiers from a
// name. That makes every clean-step correct for ANY BC shape, nested or not, with no per-BC
// enumeration required.

describe('removeAppsImports (real helper)', () => {
  it('removes import declarations whose specifier references an apps/ path, returning their named imports', () => {
    const code =
      "import { iamNavigation } from './apps/iam';\n" +
      "import { nestedBcWorkbenchNavigation } from './apps/nested-bc/workbench';\n" +
      "import type { NavItem } from './layout/sidebar/types';\n";
    const sf = createInMemorySourceFile(code);

    const removedNames = removeAppsImports(sf);

    assert.deepEqual(removedNames.sort(), ['nestedBcWorkbenchNavigation', 'iamNavigation'].sort());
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

  it('returns the LOCAL alias, not the imported name, for an aliased named import', () => {
    // Regression: `namedImport.getName()` returns the imported name ('iamNavigation'), but the
    // binding usages elsewhere in the file (spreads, array items) reference the LOCAL alias
    // ('iamNav'). Returning the wrong name leaves an orphaned `...iamNav` reference behind.
    const code = "import { iamNavigation as iamNav } from './apps/iam';\n";
    const sf = createInMemorySourceFile(code);

    const removedNames = removeAppsImports(sf);

    assert.deepEqual(removedNames, ['iamNav']);
  });

  it('returns the local binding for a default import', () => {
    const code = "import iamNav from './apps/iam';\n";
    const sf = createInMemorySourceFile(code);

    const removedNames = removeAppsImports(sf);

    assert.deepEqual(removedNames, ['iamNav']);
    assert.equal(sf.getImportDeclarations().length, 0);
  });

  it('returns the local binding for a namespace import', () => {
    const code = "import * as iamNs from './apps/iam';\n";
    const sf = createInMemorySourceFile(code);

    const removedNames = removeAppsImports(sf);

    assert.deepEqual(removedNames, ['iamNs']);
    assert.equal(sf.getImportDeclarations().length, 0);
  });

  it('matches a bare barrel specifier with no trailing segment (./apps)', () => {
    const code = "import { iamNavigation } from './apps';\n";
    const sf = createInMemorySourceFile(code);

    const removedNames = removeAppsImports(sf);

    assert.deepEqual(removedNames, ['iamNavigation']);
    assert.equal(sf.getImportDeclarations().length, 0);
  });

  it('removes a re-export declaration referencing apps/, aliased and namespaced', () => {
    const code =
      "export { iamNavigation, nestedBcNavigation as nbNav } from './apps/iam';\n" +
      "export * as iamNs from './apps/iam/ns';\n" +
      "export type { NavItem } from './layout/sidebar/types';\n";
    const sf = createInMemorySourceFile(code);

    const removedNames = removeAppsImports(sf);

    assert.deepEqual(
      removedNames.sort(),
      ['nbNav', 'iamNavigation', 'iamNs'].sort(),
    );
    assert.equal(sf.getExportDeclarations().length, 1, 'only the unrelated re-export survives');
    assert.ok(sf.getFullText().includes('NavItem'), 'non-apps re-export must be untouched');
  });
});

describe('removeAppsReferencingElements (real helper)', () => {
  function createRoutesArrayFile() {
    const code =
      'const routes = [\n' +
      "  { path: '', redirectTo: 'hub/launchpad', pathMatch: 'full' },\n" +
      "  { path: 'iam', loadChildren: () => import('./apps/iam/iam.routes').then((m) => m.iamRoutes) },\n" +
      "  {\n" +
      "    path: 'nested-bc/workbench',\n" +
      "    loadChildren: () =>\n" +
      "      import('./apps/nested-bc/workbench/workbench.routes').then((m) => m.nestedBcWorkbenchRoutes),\n" +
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

  it('only prunes the BC child, keeping a non-BC container and its non-BC siblings', () => {
    // Regression: a container element (`path: 'admin'`) whose OWN loadComponent does not
    // reference apps/ must survive even though one of its `children` does. The old
    // implementation scanned the whole subtree (getDescendantsOfKind on the element itself),
    // so finding the BC import anywhere inside `children` deleted the entire container —
    // taking its non-BC siblings (`profile`) down with it.
    const code =
      'const routes = [\n' +
      "  { path: 'settings', loadComponent: () => import('./settings/settings.component') },\n" +
      "  {\n" +
      "    path: 'admin',\n" +
      "    loadComponent: () => import('./admin/shell.component'),\n" +
      "    children: [\n" +
      "      { path: 'iam', loadChildren: () => import('./apps/iam/iam.routes').then((m) => m.iamRoutes) },\n" +
      "      { path: 'profile', loadComponent: () => import('./admin/profile.component') },\n" +
      "    ],\n" +
      "  },\n" +
      '];\n';
    const sf = createInMemorySourceFile(code);
    const decl = sf.getVariableDeclarationOrThrow('routes');
    const arr = decl.getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);

    removeAppsReferencingElements(arr);

    assert.equal(arr.getElements().length, 2, 'settings and admin containers must both survive');
    const text = arr.getText();
    assert.ok(text.includes("path: 'settings'"), 'settings sibling must remain');
    assert.ok(text.includes("path: 'admin'"), 'admin container must remain');
    assert.ok(text.includes("path: 'profile'"), 'profile non-BC child must remain');
    assert.ok(!text.includes('./apps/iam'), 'the BC child itself must be pruned');

    const adminElement = arr.getElements().find((e) => e.getText().includes("path: 'admin'"));
    const childrenArray = adminElement
      .asKindOrThrow(SyntaxKind.ObjectLiteralExpression)
      .getPropertyOrThrow('children')
      .getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);
    assert.equal(childrenArray.getElements().length, 1, 'only the profile child remains');
  });

  it('detects an apps/ reference in a non-import call argument (kills the ImportKeyword-guard mutant)', () => {
    // Deleting the `call.getExpression().getKind() !== SyntaxKind.ImportKeyword` guard does not
    // fail any pre-existing test: the fixtures above only ever pair a `data:`/`loadChildren:`
    // string with a real dynamic `import(...)`, so removing the guard changes nothing there. A
    // call whose first argument is an apps/ string but is NOT `import(...)` is required to prove
    // the guard actually does something (only import() calls are inspected — not, say, a
    // `resolve('./apps/iam/icon.svg')` helper call that shares the same string shape).
    const code =
      'const routes = [\n' +
      "  { path: 'home', data: { icon: resolve('./apps/iam/icon.svg') } },\n" +
      '];\n';
    const sf = createInMemorySourceFile(code);
    const decl = sf.getVariableDeclarationOrThrow('routes');
    const arr = decl.getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);

    removeAppsReferencingElements(arr);

    assert.equal(arr.getElements().length, 1, 'a non-import call referencing apps/ must survive');
  });
});

describe('removeImport (real helper)', () => {
  it('removes the import declaration whose specifier matches exactly', () => {
    const sf = createInMemorySourceFile("import { Foo } from '@app/iam/index.js';\n");

    removeImport(sf, '@app/iam/index.js');

    assert.equal(sf.getImportDeclarations().length, 0);
  });

  it('throws, naming the file and the specifier, when nothing matches', () => {
    // The defect this guards: a caller passing the pre-sweep extensionless form
    // ('@app/iam') against a source file whose specifier is now explicit
    // ('@app/iam/index.js') must not silently do nothing — the packager would ship a
    // scaffold with a dangling import and nobody would see the miss.
    const sf = createInMemorySourceFile("import { Foo } from '@app/iam/index.js';\n");

    assert.throws(
      () => removeImport(sf, '@app/iam'),
      (error) => {
        assert.match(error.message, /@app\/iam/);
        assert.match(error.message, /in-memory\.ts/);
        return true;
      },
    );
  });

  it('does not silently no-op when the specifier extension differs from the source', () => {
    // Same defect, phrased as the exact regression this task fixes: the sweep rewrote
    // '@app/iam/iam.module' to '@app/iam/iam.module.js'; a call site still passing the
    // extensionless form must fail loudly instead of leaving the import in place.
    const sf = createInMemorySourceFile("import { IamModule } from '@app/iam/iam.module.js';\n");

    assert.throws(() => removeImport(sf, '@app/iam/iam.module'));
    assert.equal(sf.getImportDeclarations().length, 1, 'the import must still be there — untouched');
  });
});

// ── Missing-element contract: helpers that receive a named element must not ignore it ────────

const MODULE_SOURCE =
  "@Module({ imports: [AModule, BModule], providers: [{ provide: TOKEN, useClass: OldImpl }] })\n" +
  'class AppModule {}\n' +
  "@UseGuards(GuardA, GuardB)\n" +
  'class Controller {}\n' +
  "export const environment = { api: 'x', msEntraId: { id: 1 } };\n" +
  "const list = [...aSpread, ...bSpread, plain];\n";

describe('removeDecoratorProperty (real helper)', () => {
  it('removes the named element and keeps its siblings', () => {
    const sf = createInMemorySourceFile(MODULE_SOURCE);
    removeDecoratorProperty(sf, 'AppModule', 'Module', 'imports', 'AModule');
    const text = sf.getClassOrThrow('AppModule').getText();
    assert.ok(!text.includes('AModule'));
    assert.ok(text.includes('BModule'));
  });

  it('throws, naming the file, the property and the element, when it is not there', () => {
    const sf = createInMemorySourceFile(MODULE_SOURCE);
    assert.throws(
      () => removeDecoratorProperty(sf, 'AppModule', 'Module', 'imports', 'GhostModule'),
      /removeDecoratorProperty.*GhostModule.*imports.*in-memory\.ts/s,
    );
    assert.ok(sf.getClassOrThrow('AppModule').getText().includes('AModule'));
  });
});

describe('changeProviderUseClass (real helper)', () => {
  it('rewrites useClass of the provider whose provide matches', () => {
    const sf = createInMemorySourceFile(MODULE_SOURCE);
    changeProviderUseClass(sf, 'AppModule', 'Module', 'providers', 'TOKEN', 'NewImpl');
    const text = sf.getClassOrThrow('AppModule').getText();
    assert.ok(text.includes('useClass: NewImpl'));
    assert.ok(!text.includes('OldImpl'));
  });

  it('throws, naming the file and the token, when no provider matches', () => {
    const sf = createInMemorySourceFile(MODULE_SOURCE);
    assert.throws(
      () => changeProviderUseClass(sf, 'AppModule', 'Module', 'providers', 'GHOST', 'NewImpl'),
      /changeProviderUseClass.*GHOST.*in-memory\.ts/s,
    );
    assert.ok(sf.getClassOrThrow('AppModule').getText().includes('OldImpl'));
  });
});

describe('removeCallExpressionArgument (real helper)', () => {
  it('removes the named argument from the call', () => {
    const sf = createInMemorySourceFile(MODULE_SOURCE);
    removeCallExpressionArgument(sf, 'UseGuards', 'GuardA');
    const text = sf.getClassOrThrow('Controller').getText();
    assert.ok(!text.includes('GuardA'));
    assert.ok(text.includes('GuardB'));
  });

  it('throws, naming the file, the call and the argument, when it is not there', () => {
    const sf = createInMemorySourceFile(MODULE_SOURCE);
    assert.throws(
      () => removeCallExpressionArgument(sf, 'UseGuards', 'GhostGuard'),
      /removeCallExpressionArgument.*GhostGuard.*UseGuards.*in-memory\.ts/s,
    );
  });
});

describe('removeObjectProperty (real helper)', () => {
  it('removes the named property and keeps its siblings', () => {
    const sf = createInMemorySourceFile(MODULE_SOURCE);
    removeObjectProperty(sf, 'environment', 'msEntraId');
    const text = sf.getVariableDeclarationOrThrow('environment').getText();
    assert.ok(!text.includes('msEntraId'));
    assert.ok(text.includes("api: 'x'"));
  });

  it('throws, naming the file and the property, when it is not there', () => {
    const sf = createInMemorySourceFile(MODULE_SOURCE);
    assert.throws(
      () => removeObjectProperty(sf, 'environment', 'ghost'),
      /removeObjectProperty.*ghost.*in-memory\.ts/s,
    );
  });
});

describe('removeArrayItemsByValue (real helper)', () => {
  const getList = (sf) =>
    sf.getVariableDeclarationOrThrow('list').getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression);

  it('removes every requested element and keeps the others', () => {
    const sf = createInMemorySourceFile(MODULE_SOURCE);
    const list = getList(sf);
    removeArrayItemsByValue(list, ['...aSpread', '...bSpread']);
    assert.equal(list.getText().replace(/\s/g, ''), '[plain]');
  });

  it('throws, naming the file and the element, when one requested element is not there', () => {
    const sf = createInMemorySourceFile(MODULE_SOURCE);
    assert.throws(
      () => removeArrayItemsByValue(getList(sf), ['...aSpread', '...ghostSpread']),
      /removeArrayItemsByValue.*\.\.\.ghostSpread.*in-memory\.ts/s,
    );
  });
});
