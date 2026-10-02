/**
 * Decides what the application template leaves out, from the real tree and the real imports —
 * never from a list of bounded-context names, which leaves one broken import per new BC.
 *
 * The application ships no bounded context. A bounded context is a directory of `backend/src/@app/`:
 *
 *  - R1 (copy)        {@link listBoundedContexts} + {@link applicationCopyExclusions}: the subtrees of
 *                     every BC are not copied, and neither are the specs that import them
 *                     ({@link dropSpecsOfExcludedSubtrees}).
 *  - R2 (composition) {@link pruneCompositionFile}: in a composition file, every import that no longer
 *                     resolves is removed together with the top-level array/object member that uses
 *                     it. A use anywhere else throws: that file is BC code and belongs in R1.
 *  - R3 (relations)   {@link pruneCrossBcRelations}: the `crossBcRelations` entries that name a table
 *                     the pruned schema no longer provides are removed.
 */

import fg from 'fast-glob';
import fs from 'node:fs';
import path from 'node:path';
import { SyntaxKind } from 'ts-morph';

// ============================================================================
// R1. Copy
// ============================================================================

/**
 * The bounded contexts of a tree: the directories of `backend/src/@app/`.
 *
 * @param {string} appDir - Path of the `@app` directory.
 * @returns {string[]} Directory names, sorted.
 */
export function listBoundedContexts(appDir) {
  return fs
    .readdirSync(appDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
}

/**
 * Subtrees (relative to the project root) that never reach the application template. The
 * providers barrel is on the list because the package installers write it.
 *
 * @param {string[]} boundedContexts
 * @returns {string[]}
 */
function excludedSubtrees(boundedContexts) {
  return [
    'src/@app',
    'src/@api',
    'src/@bridges/providers',
    ...boundedContexts.flatMap((bc) => [`src/@bridges/${bc}`, `src/@config/${bc}`]),
  ];
}

/**
 * Negative globs for the copy of the application template.
 *
 * @param {string[]} boundedContexts - From {@link listBoundedContexts}.
 * @returns {string[]} e.g. `['!src/@app/**', '!src/@bridges/iam/**', ...]`.
 */
export function applicationCopyExclusions(boundedContexts) {
  return excludedSubtrees(boundedContexts).map((subtree) => `!${subtree}/**`);
}

// ============================================================================
// Specifier resolution
// ============================================================================

/**
 * `compilerOptions.paths` of a tsconfig as `{ prefix, target }`, `target` relative to the tsconfig
 * directory. Only the `<prefix>/*` -> `<target>/*` form is read; it is the one the backend uses.
 *
 * @param {string} tsconfigPath
 * @returns {{ prefix: string, target: string }[]}
 */
export function readTsconfigAliases(tsconfigPath) {
  const paths = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8')).compilerOptions?.paths ?? {};
  const aliases = [];
  for (const [pattern, targets] of Object.entries(paths)) {
    const target = targets[0];
    if (!pattern.endsWith('/*') || target === undefined || !target.endsWith('/*')) continue;
    aliases.push({
      prefix: pattern.slice(0, -2),
      target: path.posix.normalize(target.slice(0, -2)),
    });
  }
  return aliases;
}

/**
 * Resolver of relative and aliased specifiers against a project tree.
 *
 * @param {{ aliases: { prefix: string, target: string }[], fileExists: (projectRelativePath: string) => boolean }} options
 * @returns {{ resolve: (specifier: string, fromPath: string) => ({ base: string, exists: boolean } | null) }}
 *   `resolve` returns `null` for a bare package specifier (it resolves through `node_modules`, not the
 *   tree); otherwise `base` is the project-relative target as written and `exists` says whether a file
 *   backs it, following the ESM `.js` -> `.ts` and `index.ts` conventions.
 */
export function createSpecifierResolver({ aliases, fileExists }) {
  return {
    resolve(specifier, fromPath) {
      let base;
      if (specifier.startsWith('.')) {
        base = path.posix.join(path.posix.dirname(fromPath), specifier);
      } else {
        const alias = aliases.find((a) => specifier === a.prefix || specifier.startsWith(`${a.prefix}/`));
        if (!alias) return null;
        base = path.posix.join(alias.target, specifier.slice(alias.prefix.length + 1));
      }
      const candidates = base.endsWith('.js')
        ? [base.replace(/\.js$/, '.ts')]
        : path.posix.extname(base)
          ? [base]
          : [`${base}.ts`, path.posix.join(base, 'index.ts')];
      return { base, exists: candidates.some((candidate) => fileExists(candidate)) };
    },
  };
}

/** Matches the specifier of `from '…'`, `import('…')` and `vi.mock('…')` / `jest.mock('…')`. */
const SPECIFIER_PATTERN = /(?:\bfrom\s+|\bimport\(\s*|\b(?:vi|jest)\.mock\(\s*)(['"])([^'"\n]+)\1/g;

/**
 * Delete every `*.spec.ts` under `<rootDir>/src` that imports from a subtree the copy leaves out.
 * Such a spec tests code that does not ship (the aggregator specs pin the reference app's tables);
 * it could never run in the application.
 *
 * @param {{ rootDir: string, boundedContexts: string[], aliases: { prefix: string, target: string }[] }} options
 * @returns {string[]} Project-relative paths of the specs removed.
 */
export function dropSpecsOfExcludedSubtrees({ rootDir, boundedContexts, aliases }) {
  const subtrees = excludedSubtrees(boundedContexts);
  const resolver = createSpecifierResolver({ aliases, fileExists: () => false });
  const dropped = [];

  for (const spec of fg.sync('src/**/*.spec.ts', { cwd: rootDir })) {
    const source = fs.readFileSync(path.join(rootDir, spec), 'utf8');
    const importsExcluded = [...source.matchAll(SPECIFIER_PATTERN)].some((match) => {
      const resolved = resolver.resolve(match[2], spec);
      return resolved !== null && subtrees.some((s) => resolved.base === s || resolved.base.startsWith(`${s}/`));
    });
    if (importsExcluded) {
      fs.rmSync(path.join(rootDir, spec));
      dropped.push(spec);
    }
  }
  return dropped;
}

// ============================================================================
// R2. Composition files
// ============================================================================

/** Strip `as`, `satisfies`, `<T>` and parentheses around an initializer. */
function unwrapExpression(node) {
  let current = node;
  while (
    current &&
    [
      SyntaxKind.AsExpression,
      SyntaxKind.SatisfiesExpression,
      SyntaxKind.ParenthesizedExpression,
      SyntaxKind.TypeAssertionExpression,
    ].includes(current.getKind())
  ) {
    current = current.getExpression();
  }
  return current;
}

/**
 * The members a composition file is made of, the only places a pruned name may be used:
 *  - properties of an object literal, or elements of an array literal, that initializes a top-level
 *    variable (`auroraDrizzleSchema = { ...a, ...b }`);
 *  - elements of an array property of a class decorator argument (`@Module({ imports: [A, B] })`).
 */
function compositionMembers(sourceFile) {
  const members = [];
  const collect = (literal) => {
    if (literal?.getKind() === SyntaxKind.ObjectLiteralExpression) members.push(...literal.getProperties());
    if (literal?.getKind() === SyntaxKind.ArrayLiteralExpression) members.push(...literal.getElements());
  };

  for (const statement of sourceFile.getVariableStatements()) {
    for (const declaration of statement.getDeclarations()) {
      collect(unwrapExpression(declaration.getInitializer()));
    }
  }
  for (const classDeclaration of sourceFile.getClasses()) {
    for (const decorator of classDeclaration.getDecorators()) {
      const options = unwrapExpression(decorator.getArguments()[0]);
      if (options?.getKind() !== SyntaxKind.ObjectLiteralExpression) continue;
      for (const property of options.getProperties()) {
        const array = unwrapExpression(property.getInitializer?.());
        if (array?.getKind() === SyntaxKind.ArrayLiteralExpression) members.push(...array.getElements());
      }
    }
  }
  return members;
}

/** Whether an identifier reads a binding, as opposed to naming a property, a label or a specifier. */
function isReference(identifier) {
  const parent = identifier.getParent();
  const nameOwners = [
    SyntaxKind.PropertyAssignment,
    SyntaxKind.PropertyDeclaration,
    SyntaxKind.PropertySignature,
    SyntaxKind.MethodDeclaration,
    SyntaxKind.MethodSignature,
    SyntaxKind.EnumMember,
  ];
  if (nameOwners.includes(parent.getKind())) return parent.getNameNode() !== identifier;
  if (parent.getKind() === SyntaxKind.PropertyAccessExpression) return parent.getNameNode() !== identifier;
  if (parent.getKind() === SyntaxKind.QualifiedName) return parent.getRight() !== identifier;
  if (parent.getKind() === SyntaxKind.BindingElement) return parent.getPropertyNameNode() !== identifier;
  return ![SyntaxKind.ImportSpecifier, SyntaxKind.ExportSpecifier, SyntaxKind.NamespaceImport, SyntaxKind.ImportClause].includes(
    parent.getKind(),
  );
}

function referencesIn(node) {
  const identifiers = node.getKind() === SyntaxKind.Identifier ? [node] : [];
  identifiers.push(...node.getDescendantsOfKind(SyntaxKind.Identifier));
  return identifiers.filter(isReference);
}

/**
 * Prune a composition file (R2). Four steps, in this order:
 *  1. every import or re-export whose module no longer resolves is removed, and the names it bound
 *     are remembered;
 *  2. every composition member that uses one of those names — or an identifier with no declaration
 *     and no import, such as a bridge constant whose barrel did not ship — is removed;
 *  3. a remaining use of a pruned name (a type, a call argument, a function body) throws, naming
 *     file and identifier. It means the file is code of a bounded context: the fix is the copy (R1),
 *     not a more aggressive pruning.
 * Declarations are never touched, so an aggregator left empty (`auroraDrizzleSchema = {}`) stays the
 * anchor `catalyst generate` registers a bounded context in.
 *
 * @param {import('ts-morph').SourceFile} sourceFile
 * @param {{ rootDir: string, resolver: ReturnType<typeof createSpecifierResolver> }} options
 *   `rootDir` is the project root `sourceFile` lives under.
 * @returns {string[]} The names pruned: those bound by a removed import and the undeclared ones.
 * @throws {Error} When a pruned name is used outside a composition member.
 */
export function pruneCompositionFile(sourceFile, { rootDir, resolver }) {
  const fromPath = path.relative(rootDir, sourceFile.getFilePath());
  const isUnresolved = (specifier) => {
    const resolved = resolver.resolve(specifier, fromPath);
    return resolved !== null && !resolved.exists;
  };

  const prunedNames = new Set();
  for (const declaration of sourceFile.getImportDeclarations()) {
    if (!isUnresolved(declaration.getModuleSpecifierValue())) continue;
    for (const named of declaration.getNamedImports()) {
      prunedNames.add(named.getAliasNode()?.getText() ?? named.getName());
    }
    const defaultImport = declaration.getDefaultImport();
    if (defaultImport) prunedNames.add(defaultImport.getText());
    const namespaceImport = declaration.getNamespaceImport();
    if (namespaceImport) prunedNames.add(namespaceImport.getText());
    declaration.remove();
  }
  for (const declaration of sourceFile.getExportDeclarations()) {
    const specifier = declaration.getModuleSpecifierValue();
    if (specifier && isUnresolved(specifier)) declaration.remove();
  }

  const undeclared = new Set();
  const membersToRemove = compositionMembers(sourceFile).filter((member) => {
    const references = referencesIn(member);
    const unknown = references.filter((id) => !prunedNames.has(id.getText()) && id.getSymbol() === undefined);
    for (const id of unknown) undeclared.add(id.getText());
    return unknown.length > 0 || references.some((id) => prunedNames.has(id.getText()));
  });
  for (const member of membersToRemove) {
    const container = member.getParent();
    if (container.getKind() === SyntaxKind.ArrayLiteralExpression) container.removeElement(member);
    else member.remove();
  }

  for (const identifier of referencesIn(sourceFile)) {
    if (identifier.getFirstAncestor((a) => [SyntaxKind.ImportDeclaration, SyntaxKind.ExportDeclaration].includes(a.getKind()))) {
      continue;
    }
    if (prunedNames.has(identifier.getText())) {
      throw new Error(
        `pruneCompositionFile: '${identifier.getText()}' is used outside a composition member (a type, a call argument or a function body) in ${sourceFile.getFilePath()}; the file is bounded-context code, so leave it out of the copy instead of pruning further`,
      );
    }
  }

  return [...prunedNames, ...undeclared];
}

/**
 * A barrel is an `index.ts` made only of re-exports.
 *
 * @param {import('ts-morph').SourceFile} sourceFile
 * @returns {boolean}
 */
export function isBarrel(sourceFile) {
  const statements = sourceFile.getStatements();
  return (
    sourceFile.getBaseName() === 'index.ts' &&
    statements.length > 0 &&
    statements.every((statement) => statement.getKind() === SyntaxKind.ExportDeclaration)
  );
}

// ============================================================================
// R3. Cross-BC relations
// ============================================================================

/**
 * Remove the entries of `crossBcRelations` that name a table the (already pruned) schema no longer
 * provides. The tables the schema provides are read with the type checker from `auroraDrizzleSchema`,
 * never guessed from a name prefix. An entry names a table through its key and through every
 * `r.<table>`, `r.one.<table>` and `r.many.<table>` it reads.
 *
 * @param {import('ts-morph').SourceFile} sourceFile
 * @param {{ schemaVariable?: string, relationsVariable?: string }} [options]
 * @throws {Error} When the declarations do not have the `defineRelationsPart(schema, (r) => ({ … }))` shape.
 */
export function pruneCrossBcRelations(
  sourceFile,
  { schemaVariable = 'auroraDrizzleSchema', relationsVariable = 'crossBcRelations' } = {},
) {
  const tables = new Set(
    sourceFile
      .getVariableDeclarationOrThrow(schemaVariable)
      .getType()
      .getProperties()
      .map((property) => property.getName()),
  );

  const call = sourceFile
    .getVariableDeclarationOrThrow(relationsVariable)
    .getInitializerIfKindOrThrow(SyntaxKind.CallExpression);
  const builder = call.getArguments()[1];
  if (builder?.getKind() !== SyntaxKind.ArrowFunction) {
    throw new Error(
      `pruneCrossBcRelations: '${relationsVariable}' is not defineRelationsPart(schema, (r) => ({ … })) in ${sourceFile.getFilePath()}`,
    );
  }
  const entries = unwrapExpression(builder.getBody());
  if (entries?.getKind() !== SyntaxKind.ObjectLiteralExpression) {
    throw new Error(
      `pruneCrossBcRelations: the relations builder of '${relationsVariable}' does not return an object literal in ${sourceFile.getFilePath()}`,
    );
  }
  const relationsParameter = builder.getParameters()[0].getName();

  const tablesNamedBy = (entry) => {
    const named = new Set([entry.getName()]);
    for (const access of entry.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression)) {
      if (access.getExpression().getText() !== relationsParameter) continue;
      const member = access.getName();
      if (member === 'one' || member === 'many') {
        const target = access.getParentIfKind(SyntaxKind.PropertyAccessExpression);
        if (target) named.add(target.getName());
      } else {
        named.add(member);
      }
    }
    return named;
  };

  for (const entry of entries.getProperties()) {
    if ([...tablesNamedBy(entry)].some((table) => !tables.has(table))) entry.remove();
  }
}
