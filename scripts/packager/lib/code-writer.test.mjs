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
