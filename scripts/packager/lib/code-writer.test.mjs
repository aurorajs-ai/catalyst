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
import { addDecoratorPropertyItem } from './code-writer.mjs';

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
