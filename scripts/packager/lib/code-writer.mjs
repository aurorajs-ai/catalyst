/**
 * AST manipulation helpers built on top of ts-morph.
 *
 * The packager installs and uninstalls bounded contexts by editing existing
 * TypeScript source files structurally (never via text replacement): adding a
 * module to an `@NgModule` `imports` array, swapping a Ports & Adapters provider,
 * registering arguments on a standalone `provideX()` factory, removing icon
 * spreads, etc. Operating on the AST keeps edits format-safe and idempotent.
 *
 * Functions are grouped by theme:
 *   1. Project & source-file setup
 *   2. Imports
 *   3. Array-literal helpers (generic)
 *   4. NgModule decorator-property items
 *   5. Provider adapters (Ports & Adapters)
 *   6. Standalone provideX() call arguments
 *   7. Object-literal config mutation
 */

import path from 'node:path';
import {
  IndentationText,
  NewLineKind,
  ObjectLiteralExpression,
  Project,
  QuoteKind,
  SyntaxKind,
} from 'ts-morph';

// ============================================================================
// 1. Project & source-file setup
// ============================================================================

/**
 * Create a ts-morph {@link Project} configured with the repo's formatting rules
 * (4-space indent, LF line endings, single quotes, no trailing commas).
 *
 * @param {string[]} tsconfigPath - Path segments to the tsconfig, resolved against
 *   `process.cwd()`. e.g. `['tsconfig.json']` → `<cwd>/tsconfig.json`.
 * @returns {import('ts-morph').Project} The configured project.
 */
export function createProject(tsconfigPath) {
  return new Project({
    tsConfigFilePath: path.join(process.cwd(), ...tsconfigPath),
    manipulationSettings: {
      indentationText: IndentationText.FourSpaces,
      newLineKind: NewLineKind.LineFeed,
      quoteKind: QuoteKind.Single,
      usePrefixAndSuffixTextForRename: false,
      useTrailingCommas: false,
    },
  });
}

/**
 * Load a source file into the project so it can be inspected and mutated.
 *
 * @param {import('ts-morph').Project} project - The ts-morph project.
 * @param {string[]} filePath - Path segments to the file, resolved against
 *   `process.cwd()`. e.g. `['src', 'app', 'app.module.ts']`.
 * @returns {import('ts-morph').SourceFile} The loaded source file.
 */
export function createSourceFile(project, filePath) {
  return project.addSourceFileAtPath(path.join(process.cwd(), ...filePath));
}

// ============================================================================
// 2. Imports
// ============================================================================

/**
 * Remove the entire import declaration for a given module specifier.
 *
 * Fails loudly instead of silently doing nothing: a caller passing a specifier the source
 * file does not carry (a stale pre-sweep form, e.g., or a target the source stopped importing)
 * is a defect in the CALLER, not an optional condition. Left as a silent no-op, a scaffold
 * ships with the import still in place and nobody sees the miss until the build fails downstream
 * for an unrelated-looking reason.
 *
 * @param {import('ts-morph').SourceFile} sourceFile - File to mutate.
 * @param {string} importPath - Exact module specifier to remove, e.g. `'@app/iam/index.js'`.
 * @throws {Error} When no import declaration carries that exact specifier.
 */
export function removeImport(sourceFile, importPath) {
  const someModuleImport = sourceFile.getImportDeclaration(importPath);
  if (!someModuleImport) {
    throw new Error(
      `removeImport: no import declaration for '${importPath}' in ${sourceFile.getFilePath()}`,
    );
  }
  someModuleImport.remove();
}

/**
 * Same contract as {@link removeImport}, but also deletes any standalone `//` comment block
 * immediately preceding the import (its leading trivia). Plain `.remove()` on an
 * `ImportDeclaration` does NOT drop a preceding `//` comment — it survives as an orphan floating
 * above whatever import happens to follow, still explaining a symbol the file no longer imports
 * (measured in `frontend/src/app/aurora.provider.ts`'s scaffold mirror,
 * complete-custom-fields-capability follow-up). Use this variant whenever the import being
 * stripped owns an explanatory comment that would otherwise dangle; prefer plain
 * {@link removeImport} when the import has no leading comment of its own, or when that comment
 * documents something else that must survive the strip.
 *
 * @param {import('ts-morph').SourceFile} sourceFile - File to mutate.
 * @param {string} importPath - Exact module specifier to remove, e.g. `'@app/iam/index.js'`.
 * @throws {Error} When no import declaration carries that exact specifier.
 */
export function removeImportWithLeadingComment(sourceFile, importPath) {
  const someModuleImport = sourceFile.getImportDeclaration(importPath);
  if (!someModuleImport) {
    throw new Error(
      `removeImportWithLeadingComment: no import declaration for '${importPath}' in ${sourceFile.getFilePath()}`,
    );
  }
  const leadingRanges = someModuleImport.getLeadingCommentRanges();
  const commentRange =
    leadingRanges.length > 0
      ? { pos: leadingRanges[0].getPos(), end: leadingRanges[leadingRanges.length - 1].getEnd() }
      : null;
  someModuleImport.remove();
  if (commentRange) {
    // The import (and its own line break) is already gone; the comment's original absolute
    // positions are still valid because they sit strictly BEFORE the removed range.
    sourceFile.removeText(commentRange.pos, commentRange.end);
  }
}

/** Matches an `apps/` path SEGMENT (bounded by `/` or start/end-of-string) in a module
 * specifier — `'./apps/iam'`, `'../../apps/hub/hub-icons.providers'`,
 * `'./domains/admin/apps/iam/account'`, and a bare barrel `'./apps'` all match; `'./my-apps/thing'`
 * does not (its `apps` is part of the `my-apps` segment, not a boundary-delimited one). Shared by
 * {@link removeAppsImports} and {@link removeAppsReferencingElements} — both key off this exact
 * signal, though the packager's own post-clean guard (`FORBIDDEN_SUBSTRING` in
 * `frontend/application.mjs`) checks a plainer, unanchored substring (`'apps'`) — a broader net,
 * not the same one.
 */
const APPS_PATH_SEGMENT = /(^|\/)apps(\/|$)/;

/**
 * Remove every import AND re-export declaration whose module specifier references a
 * bounded-context `apps/` directory, and return the local names they bound.
 *
 * Keys off the `apps/` path segment instead of deriving the expected import path from a BC's
 * directory name. A BC with a nested module (e.g. `nested-bc/workbench`) has an import path and
 * a bound identifier that don't match the parent BC's name; name-derived removal misses it, this
 * does not. Covers every binding form: named (`{ x }`, with or without `as` alias), default, and
 * namespace (`* as ns`) — for both `import` declarations and `export … from` re-exports.
 *
 * @param {import('ts-morph').SourceFile} sourceFile - File to mutate.
 * @returns {string[]} Local names bound by the removed declarations, e.g.
 *   `['iamNavigation', 'nestedBcWorkbenchNavigation']`. Callers use these to strip the
 *   corresponding usages (spreads, array items) elsewhere in the file.
 */
export function removeAppsImports(sourceFile) {
  const removedNames = [];
  for (const importDeclaration of sourceFile.getImportDeclarations()) {
    if (!APPS_PATH_SEGMENT.test(importDeclaration.getModuleSpecifierValue())) continue;
    for (const namedImport of importDeclaration.getNamedImports()) {
      removedNames.push(namedImport.getAliasNode()?.getText() ?? namedImport.getName());
    }
    const defaultImport = importDeclaration.getDefaultImport();
    if (defaultImport) removedNames.push(defaultImport.getText());
    const namespaceImport = importDeclaration.getNamespaceImport();
    if (namespaceImport) removedNames.push(namespaceImport.getText());
    importDeclaration.remove();
  }
  for (const exportDeclaration of sourceFile.getExportDeclarations()) {
    const moduleSpecifier = exportDeclaration.getModuleSpecifierValue();
    if (!moduleSpecifier || !APPS_PATH_SEGMENT.test(moduleSpecifier)) continue;
    for (const namedExport of exportDeclaration.getNamedExports()) {
      removedNames.push(namedExport.getAliasNode()?.getText() ?? namedExport.getName());
    }
    const namespaceExport = exportDeclaration.getNamespaceExport();
    if (namespaceExport) removedNames.push(namespaceExport.getName());
    exportDeclaration.remove();
  }
  return removedNames;
}

// ============================================================================
// 3. Array-literal helpers (generic)
// ============================================================================

/**
 * Decide whether `item` already exists in an array literal. Comparison ignores
 * whitespace/newlines, so `IamModule` and `Iam Module\n` count as equal.
 *
 * @param {import('ts-morph').ArrayLiteralExpression} [arrayToManage] - Array to scan.
 * @param {string} item - Element text to look for.
 * @param {(item: string, array: import('ts-morph').ArrayLiteralExpression) => boolean} [finder]
 *   Optional custom matcher; when provided it fully decides the result.
 * @returns {boolean} `true` if a duplicate is found (or `finder` returns true).
 */
export function isDuplicateArrayValue(arrayToManage, item, finder) {
  const arrayItems = arrayToManage
    ?.getElements()
    .map((i) => i.getText())
    .map((j) => j.replace(/(\r\n|\n|\r|\s)/gm, ''));

  if (finder) return finder(item, arrayToManage);
  if (Array.isArray(arrayItems)) return arrayItems.includes(item.replace(/(\r\n|\n|\r|\s)/gm, ''));
  return false;
}

/**
 * Append `item` to an array literal unless it is already present (idempotent).
 *
 * @param {import('ts-morph').ArrayLiteralExpression} [arrayToManage] - Target array.
 * @param {string} item - Element text to add, e.g. `'IamModule'`.
 * @param {(item: string, array: import('ts-morph').ArrayLiteralExpression) => boolean} [finder]
 *   Optional custom duplicate matcher forwarded to {@link isDuplicateArrayValue}.
 */
export function addArrayItem(arrayToManage, item, finder) {
  if (!isDuplicateArrayValue(arrayToManage, item, finder)) {
    arrayToManage?.addElement(item, { useNewLines: true });
  }
}

/**
 * Throw when any of the `requested` names was not found. The packager asks for a removal because
 * the source is known to carry the element: a miss means the source drifted from the packager,
 * and silently shipping the element makes the scaffold fail downstream for an unrelated-looking
 * reason.
 *
 * @param {string} helperName - Public helper reporting the miss.
 * @param {import('ts-morph').Node} node - Any node of the file that was searched.
 * @param {string[]} requested - Names the caller asked to remove.
 * @param {Set<string>} found - Names that were actually found and removed.
 * @param {string} [where] - Extra location detail, e.g. the decorator property.
 * @throws {Error} When `requested` holds a name absent from `found`.
 */
function assertAllFound(helperName, node, requested, found, where = '') {
  const missing = requested.filter((name) => !found.has(name));
  if (missing.length > 0) {
    throw new Error(
      `${helperName}: '${missing.join("', '")}' not found${where} in ${node.getSourceFile().getFilePath()}`,
    );
  }
}

/**
 * Remove matching elements and report which of `valuesToDelete` were found. Recursive: it
 * restarts after each removal to sidestep the index shift caused by mutating the array while
 * iterating.
 *
 * @returns {Set<string>} The values that matched at least one element.
 */
function deleteArrayItemsByValue(arrayToManage, valuesToDelete, found = new Set()) {
  for (const [index, value] of arrayToManage.getElements().entries()) {
    const valueName = value.getText().replaceAll("'", '');
    if (valuesToDelete.includes(valueName)) {
      found.add(valueName);
      arrayToManage.removeElement(index);
      return deleteArrayItemsByValue(arrayToManage, valuesToDelete, found);
    }
  }
  return found;
}

/**
 * Remove every array element whose text (stripped of single quotes) is listed in
 * `valuesToDelete`.
 *
 * @param {import('ts-morph').ArrayLiteralExpression} arrayToManage - Target array.
 * @param {string[]} valuesToDelete - Element texts to remove, e.g. `['TagComponent']`.
 * @throws {Error} When a listed value matches no element.
 */
export function removeArrayItemsByValue(arrayToManage, valuesToDelete) {
  const found = deleteArrayItemsByValue(arrayToManage, valuesToDelete);
  assertAllFound('removeArrayItemsByValue', arrayToManage, valuesToDelete, found);
}

/**
 * Remove matching object elements and report which of `valuesToDelete` were found. Recursive for
 * the same reason as {@link deleteArrayItemsByValue}.
 *
 * @returns {Set<string>} The values that matched at least one element.
 */
function deleteObjectItemsByPropertyValue(
  arrayToManage,
  propertyName,
  valuesToDelete,
  found = new Set(),
) {
  for (const [index, value] of arrayToManage.getElements().entries()) {
    // Defense-in-depth: skip spread elements (e.g. `...fooNavigation`) and any
    // non-object-literal element — they have no properties to match. Without this
    // guard, a stray spread causes `value.getPropertyOrThrow` to throw at runtime.
    const objectLiteral = value.asKind(SyntaxKind.ObjectLiteralExpression);
    if (!objectLiteral) continue;

    const prop = objectLiteral.getProperty(propertyName);
    if (!prop) continue;

    const valueName = prop
      .getInitializerIfKindOrThrow(SyntaxKind.StringLiteral)
      .getText();

    if (valuesToDelete.includes(valueName.replaceAll("'", ''))) {
      found.add(valueName.replaceAll("'", ''));
      arrayToManage.removeElement(index);
      return deleteObjectItemsByPropertyValue(arrayToManage, propertyName, valuesToDelete, found);
    }
  }
  return found;
}

/**
 * Remove object elements from an array literal when the string value of one of
 * their properties matches a value to delete.
 *
 * @param {import('ts-morph').ArrayLiteralExpression} arrayToManage - Array of object literals.
 * @param {string} propertyName - Property whose value is matched, e.g. `'path'`.
 * @param {string[]} valuesToDelete - Property values to remove, e.g. `['tags', 'roles']`.
 * @throws {Error} When a listed value matches no element.
 */
export function removeObjectItemsByPropertyValue(arrayToManage, propertyName, valuesToDelete) {
  const found = deleteObjectItemsByPropertyValue(arrayToManage, propertyName, valuesToDelete);
  assertAllFound(
    'removeObjectItemsByPropertyValue',
    arrayToManage,
    valuesToDelete,
    found,
    ` (property '${propertyName}')`,
  );
}

/**
 * Decide whether a single `CallExpression` is a dynamic `import('./apps/…')` call.
 *
 * @param {import('ts-morph').CallExpression} call - Candidate call expression.
 * @returns {boolean} `true` when it is a dynamic import whose string-literal argument
 *   references an `apps/` path.
 */
function isAppsDynamicImport(call) {
  if (call.getExpression().getKind() !== SyntaxKind.ImportKeyword) return false;
  const arg = call.getArguments()[0];
  return arg?.getKind() === SyntaxKind.StringLiteral && APPS_PATH_SEGMENT.test(arg.getLiteralValue());
}

/**
 * Decide whether `element`'s OWN properties (loadChildren, loadComponent, etc.) — excluding its
 * nested `children` array — contain a dynamic `import('./apps/…')` call.
 *
 * Excluding `children` is what makes this "own": a container route (e.g. `path: 'admin'`) whose
 * `children` array happens to hold a BC entry must not itself be flagged, or its non-BC siblings
 * inside `children` would be deleted along with it.
 *
 * @param {import('ts-morph').Node} element - A route (or similar) array element.
 * @returns {boolean} `true` if the element's own properties reference `apps/`.
 */
function elementOwnPropertiesReferenceApps(element) {
  const objectLiteral = element.asKind(SyntaxKind.ObjectLiteralExpression);
  if (!objectLiteral) return false;

  for (const property of objectLiteral.getProperties()) {
    const isChildrenProperty =
      property.asKind(SyntaxKind.PropertyAssignment)?.getName() === 'children';
    if (isChildrenProperty) continue;
    if (property.getDescendantsOfKind(SyntaxKind.CallExpression).some(isAppsDynamicImport)) {
      return true;
    }
  }
  return false;
}

/**
 * Recurse into `element`'s nested `children` array, if any, pruning BC entries from it too.
 *
 * @param {import('ts-morph').Node} element - A route (or similar) array element.
 */
function recurseIntoChildrenArray(element) {
  const objectLiteral = element.asKind(SyntaxKind.ObjectLiteralExpression);
  const childrenProperty = objectLiteral?.getProperty('children');
  const childrenArray = unwrapArrayInitializer(childrenProperty?.getInitializer?.());
  if (childrenArray) removeAppsReferencingElements(childrenArray);
}

/**
 * Remove every array element whose OWN `loadChildren`/`loadComponent` (or any other own
 * property — `children` excluded) carries a dynamic `import('./apps/…')` call — the actual
 * signal a bounded-context route entry carries, independent of its `path` value or nesting
 * depth. A route for a nested BC module (e.g. `path: 'nested-bc/workbench'`) has no `path` that
 * equals any BC's directory name, so matching on `path` misses it; matching on the import it
 * loads does not.
 *
 * A container element that is NOT itself a BC route (its own properties load nothing from
 * `apps/`) is kept even when one of its `children` is a BC route: only that child is pruned, via
 * a recursive walk into `children`, so non-BC siblings inside the same container survive.
 * Recursive over siblings for the same index-shift reason as {@link removeArrayItemsByValue}.
 *
 * @param {import('ts-morph').ArrayLiteralExpression} arrayToManage - Array of route (or similar)
 *   object literals to prune.
 */
export function removeAppsReferencingElements(arrayToManage) {
  for (const [index, element] of arrayToManage.getElements().entries()) {
    if (elementOwnPropertiesReferenceApps(element)) {
      arrayToManage.removeElement(index);
      removeAppsReferencingElements(arrayToManage);
      return;
    }
    recurseIntoChildrenArray(element);
  }
}

/**
 * Unwrap an array-property initializer to its underlying {@link ArrayLiteralExpression}.
 *
 * Navigation/route config arrays are commonly written as `[...] satisfies T[]`, where the
 * initializer node is a `SatisfiesExpression` wrapping the array. This helper returns the
 * inner array in that case, or the node itself when it is already an array literal.
 *
 * @param {import('ts-morph').Expression} [initializer] - The property initializer node.
 * @returns {import('ts-morph').ArrayLiteralExpression | undefined} The array literal, or
 *   `undefined` when the (unwrapped) node is not an array literal.
 */
export function unwrapArrayInitializer(initializer) {
  if (!initializer) return undefined;
  const node =
    initializer.getKind() === SyntaxKind.SatisfiesExpression
      ? initializer.getExpression()
      : initializer;
  return node.getKind() === SyntaxKind.ArrayLiteralExpression ? node : undefined;
}

/**
 * Strip bounded-context entries from a navigation-data factory's return object literal.
 *
 * Iterates every top-level property of `returnObjectLiteral`; for each whose initializer
 * unwraps (via {@link unwrapArrayInitializer}) to an array literal, it removes the BC nav
 * spreads (`...<spreadName>`) and — when `urlsToRemove` is non-empty — the hardcoded items
 * matched by their `url` value. Iterating ALL arrays is the drift-proof choice: arrays with
 * no matching entries are left untouched, and items living outside `navMain` (e.g. the
 * Dashboard entry under `projects`) are still removed.
 *
 * @param {ObjectLiteralExpression} returnObjectLiteral - The `navigationData` return object.
 * @param {{ spreadNames: string[], urlsToRemove?: string[] }} options
 *   `spreadNames` are BC spread identifiers WITHOUT the `...` prefix (e.g. `'iamNavigation'`);
 *   `urlsToRemove` are `url` values of hardcoded items to drop (e.g. `'/dashboard'`).
 * @throws {Error} When a requested spread or url is held by no array of the object.
 */
export function removeBcEntriesFromNavObject(
  returnObjectLiteral,
  { spreadNames, urlsToRemove = [] },
) {
  const spreadElements = spreadNames.map((name) => `...${name}`);
  const foundSpreads = new Set();
  const foundUrls = new Set();

  for (const prop of returnObjectLiteral.getProperties()) {
    const arrayNode = unwrapArrayInitializer(prop.getInitializer?.());
    if (!arrayNode) continue;

    for (const name of deleteArrayItemsByValue(arrayNode, spreadElements)) foundSpreads.add(name);
    if (urlsToRemove.length > 0) {
      for (const url of deleteObjectItemsByPropertyValue(arrayNode, 'url', urlsToRemove)) {
        foundUrls.add(url);
      }
    }
  }

  // A name only has to live in ONE of the arrays, so the check runs after walking all of them.
  assertAllFound('removeBcEntriesFromNavObject', returnObjectLiteral, spreadElements, foundSpreads);
  assertAllFound('removeBcEntriesFromNavObject', returnObjectLiteral, urlsToRemove, foundUrls, ' (url)');
}

// ============================================================================
// 4. NgModule decorator-property items
// ============================================================================

/**
 * Append an item to an array-valued property of a class decorator. Skips duplicates.
 *
 * @param {import('ts-morph').SourceFile} sourceFile - File to mutate.
 * @param {string} moduleName - Class holding the decorator, e.g. `'AppModule'`.
 * @param {string} decoratorName - Decorator name, e.g. `'NgModule'`.
 * @param {string} propertyName - Array property to extend, e.g. `'imports'`.
 * @param {string} item - Element text to add, e.g. `'IamModule'`.
 * @example
 * // @NgModule({ imports: [BrowserModule] })
 * addDecoratorPropertyItem(sf, 'AppModule', 'NgModule', 'imports', 'IamModule');
 * // @NgModule({ imports: [BrowserModule, IamModule] })
 */
export function addDecoratorPropertyItem(
  sourceFile,
  moduleName,
  decoratorName,
  propertyName,
  item,
) {
  const moduleClass = sourceFile.getClass(moduleName);
  const moduleDecorator = moduleClass.getDecorator(decoratorName);
  const moduleDecoratorArguments = moduleDecorator.getArguments()[0];
  const propertyInitializer = moduleDecoratorArguments.getProperty(propertyName);
  const propertyArray = propertyInitializer.getInitializerIfKindOrThrow(
    SyntaxKind.ArrayLiteralExpression,
  );
  addArrayItem(propertyArray, item);
}

/**
 * Remove the element whose exact text matches `valueName` from an array-valued
 * decorator property.
 *
 * @param {import('ts-morph').SourceFile} sourceFile - File to mutate.
 * @param {string} moduleName - Class holding the decorator.
 * @param {string} decoratorName - Decorator name, e.g. `'NgModule'`.
 * @param {string} propertyName - Array property to edit, e.g. `'imports'`.
 * @param {string} valueName - Exact element text to remove, e.g. `'IamModule'`.
 * @throws {Error} When the property array holds no element with that text.
 */
export function removeDecoratorProperty(
  sourceFile,
  moduleName,
  decoratorName,
  propertyName,
  valueName,
) {
  const moduleClass = sourceFile.getClass(moduleName);
  const moduleDecorator = moduleClass.getDecorator(decoratorName);
  const moduleDecoratorArguments = moduleDecorator.getArguments()[0];
  const importsArgument = moduleDecoratorArguments.getProperty(propertyName);
  const importsArray = importsArgument.getInitializerIfKindOrThrow(
    SyntaxKind.ArrayLiteralExpression,
  );

  for (const [index, value] of importsArray.getElements().entries()) {
    if (value.getText() === valueName) {
      importsArray.removeElement(index);
      return;
    }
  }
  throw new Error(
    `removeDecoratorProperty: '${valueName}' not found in ${moduleName} @${decoratorName} '${propertyName}' of ${sourceFile.getFilePath()}`,
  );
}

// ============================================================================
// 5. Provider adapters (Ports & Adapters)
// ============================================================================

/**
 * Within an array-valued decorator property, find the provider object whose
 * `provide` matches and rewrite its `useClass` (swap the adapter).
 *
 * @param {import('ts-morph').SourceFile} sourceFile - File to mutate.
 * @param {string} moduleName - Class holding the decorator.
 * @param {string} decoratorName - Decorator name, e.g. `'NgModule'`.
 * @param {string} propertyName - Array property holding providers, e.g. `'providers'`.
 * @param {string} provide - Text of the `provide` token to match, e.g. `'CurrentAccountService'`.
 * @param {string} adapter - New `useClass` value, e.g. `'IamCurrentAccountAdapter'`.
 * @remarks Assumes `provide` appears before `useClass` in the object's property order.
 * @throws {Error} When no provider with that `provide` and a `useClass` is found.
 */
export function changeProviderUseClass(
  sourceFile,
  moduleName,
  decoratorName,
  propertyName,
  provide,
  adapter,
) {
  const moduleClass = sourceFile.getClass(moduleName);
  const moduleDecorator = moduleClass.getDecorator(decoratorName);
  const moduleDecoratorArguments = moduleDecorator.getArguments()[0];
  const providersArgument = moduleDecoratorArguments.getProperty(propertyName);
  const providersArray = providersArgument.getInitializerIfKindOrThrow(
    SyntaxKind.ArrayLiteralExpression,
  );

  let changed = false;
  for (const value of providersArray.getElements()) {
    if (value instanceof ObjectLiteralExpression) {
      const properties = value.getProperties();
      let isProvideWanted = false;
      for (const property of properties) {
        if (property.getName() === 'provide' && property.getInitializer().getText() === provide) {
          isProvideWanted = true;
        }
        if (isProvideWanted && property.getName() === 'useClass') {
          property.setInitializer(adapter);
          changed = true;
          break;
        }
      }
    }
  }
  if (!changed) {
    throw new Error(
      `changeProviderUseClass: no provider with 'provide: ${provide}' and a useClass in ${moduleName} @${decoratorName} '${propertyName}' of ${sourceFile.getFilePath()}`,
    );
  }
}

/**
 * Remove an element from a standalone array literal where the element is an
 * object literal whose `provide` property matches `provideValue`.
 *
 * Operates on a standalone array (e.g. the array returned from a `provideAurora()`
 * factory) rather than a module decorator property. Removes only the first match.
 *
 * @param {import('ts-morph').ArrayLiteralExpression} arrayToManage - The array to modify.
 * @param {string} provideValue - The text of the `provide` value to match,
 *   e.g. `'CurrentAccountService'` removes `{ provide: CurrentAccountService, ... }`.
 * @throws {Error} When no element provides that token.
 */
export function removeProviderFromArray(arrayToManage, provideValue) {
  for (const [index, element] of arrayToManage.getElements().entries()) {
    if (element instanceof ObjectLiteralExpression) {
      const provideProp = element.getProperty('provide');
      if (provideProp) {
        const initText = provideProp.getInitializer()?.getText();
        if (initText === provideValue) {
          arrayToManage.removeElement(index);
          return;
        }
      }
    }
  }
  throw new Error(
    `removeProviderFromArray: no provider with 'provide: ${provideValue}' in ${arrayToManage.getSourceFile().getFilePath()}`,
  );
}

// ============================================================================
// 6. Standalone provideX() call arguments
// ============================================================================

/**
 * Find the first call to `functionName(...)` and append an argument to it.
 *
 * @param {import('ts-morph').SourceFile} sourceFile - File to mutate.
 * @param {string} functionName - Callee identifier, e.g. `'provideAurora'`.
 * @param {string} argumentName - Argument text to add, e.g. `'withIam()'`.
 * @example
 * // provideAurora(withCore())
 * addCallExpressionArgument(sf, 'provideAurora', 'withIam()');
 * // provideAurora(withCore(), withIam())
 */
export function addCallExpressionArgument(sourceFile, functionName, argumentName) {
  const callExpressions = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression);

  for (const callExpression of callExpressions) {
    if (callExpression.getExpression().getText() === functionName) {
      callExpression.addArgument(argumentName);
      break;
    }
  }
}

/**
 * Find calls to `functionName(...)` and remove the argument whose text matches.
 *
 * @param {import('ts-morph').SourceFile} sourceFile - File to mutate.
 * @param {string} functionName - Callee identifier, e.g. `'provideAurora'`.
 * @param {string} argumentName - Argument text to remove, e.g. `'withIam()'`.
 * @throws {Error} When no call to `functionName` carries that argument.
 */
export function removeCallExpressionArgument(sourceFile, functionName, argumentName) {
  const callExpressions = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression);
  let removed = false;

  for (const callExpression of callExpressions) {
    if (callExpression.getExpression().getText() === functionName) {
      for (const [index, value] of callExpression.getArguments().entries()) {
        if (value.getText() === argumentName) {
          callExpression.removeArgument(index);
          removed = true;
          break;
        }
      }
    }
  }
  if (!removed) {
    throw new Error(
      `removeCallExpressionArgument: argument '${argumentName}' not found in any ${functionName}(...) call of ${sourceFile.getFilePath()}`,
    );
  }
}

// ============================================================================
// 7. Object-literal config mutation
// ============================================================================

/**
 * Walk a variable's object-literal initializer along `propertyPath` and set the
 * final property's initializer to `value`.
 *
 * @param {import('ts-morph').SourceFile} sourceFile - File to mutate.
 * @param {string} variableInitializer - Variable name holding the object, e.g. `'environment'`.
 * @param {string[]} propertyPath - Nested property keys, e.g. `['auth', 'mode']`.
 * @param {string} value - New initializer text, e.g. `"'none'"`.
 * @example
 * // export const environment = { auth: { mode: 'oauth' } };
 * setNestedObjectProperty(sf, 'environment', ['auth', 'mode'], "'none'");
 * // export const environment = { auth: { mode: 'none' } };
 */
export function setNestedObjectProperty(sourceFile, variableInitializer, propertyPath, value) {
  const variable = sourceFile.getVariableDeclarationOrThrow(variableInitializer);
  let obj = variable.getInitializerIfKindOrThrow(SyntaxKind.ObjectLiteralExpression);
  for (let i = 0; i < propertyPath.length - 1; i++) {
    obj = obj
      .getPropertyOrThrow(propertyPath[i])
      .getInitializerIfKindOrThrow(SyntaxKind.ObjectLiteralExpression);
  }
  const targetProp = obj.getPropertyOrThrow(propertyPath[propertyPath.length - 1]);
  targetProp.setInitializer(value);
}

/**
 * Remove a top-level property from a variable's object-literal initializer.
 *
 * @param {import('ts-morph').SourceFile} sourceFile - File to mutate.
 * @param {string} variableInitializer - Variable name holding the object.
 * @param {string} propertyName - Property to remove.
 * @throws {Error} When the object has no such property.
 */
export function removeObjectProperty(sourceFile, variableInitializer, propertyName) {
  const variable = sourceFile.getVariableDeclarationOrThrow(variableInitializer);
  const obj = variable.getInitializerIfKindOrThrow(SyntaxKind.ObjectLiteralExpression);
  const property = obj.getProperty(propertyName);
  if (!property) {
    throw new Error(
      `removeObjectProperty: property '${propertyName}' not found in '${variableInitializer}' of ${sourceFile.getFilePath()}`,
    );
  }
  property.remove();
}

/**
 * Remove named spread assignments (e.g. `...iamIcons`) from an ObjectLiteralExpression.
 * Iterates in reverse so removals don't shift the indices still to be visited.
 *
 * @param {ObjectLiteralExpression} objectLiteral - The object literal to modify.
 * @param {string[]} spreadNames - Names of the spreads to remove (without the `...` prefix).
 *   e.g. `['iamIcons', 'oAuthIcons']` removes `...iamIcons` and `...oAuthIcons`.
 * @throws {Error} When a listed spread is not in the object literal.
 */
export function removeSpreadAssignmentsFromObjectLiteral(objectLiteral, spreadNames) {
  const properties = objectLiteral.getProperties();
  const found = new Set();
  for (let i = properties.length - 1; i >= 0; i--) {
    const prop = properties[i];
    if (prop.getKind() === SyntaxKind.SpreadAssignment) {
      const expressionText = prop.getExpression().getText();
      if (spreadNames.includes(expressionText)) {
        found.add(expressionText);
        prop.remove();
      }
    }
  }
  assertAllFound(
    'removeSpreadAssignmentsFromObjectLiteral',
    objectLiteral,
    spreadNames,
    found,
    ' (spread)',
  );
}
