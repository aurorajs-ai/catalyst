/**
 * Behavior contract tests for the AST helpers exported from `./code-writer.mjs` — every test runs
 * against the REAL helper (no re-implementation), so a regression in a helper makes its test fail.
 *
 * Runner: Node's built-in test runner (`node --test`) — ESM-native, so it can import the
 * `.mjs` helper directly, which the backend Jest runner (rootDir `src`, CJS) cannot.
 * Invoke via `pnpm test:packager`.
 *
 * Helpers covered: `removeProviderFromArray`, `removeObjectItemsByPropertyValue`, `removeImport`,
 * and the missing-element contract of `removeDecoratorProperty`, `changeProviderUseClass`,
 * `removeCallExpressionArgument` and `removeObjectProperty`.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { IndentationText, NewLineKind, Project, QuoteKind, SyntaxKind } from 'ts-morph';
import {
  changeProviderUseClass,
  removeCallExpressionArgument,
  removeDecoratorProperty,
  removeImport,
  removeObjectItemsByPropertyValue,
  removeObjectProperty,
  removeProviderFromArray,
} from './code-writer.mjs';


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

// ── Helpers for the removeProviderFromArray tests ───────────────────────────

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
