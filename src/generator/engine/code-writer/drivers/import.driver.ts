import type { SourceFile } from 'ts-morph';

import { Node, SyntaxKind } from 'ts-morph';

export const ImportDriver = {
  /**
   * Add named imports to a source file.
   * If the module path already exists, appends to the existing import.
   * Avoids duplicates.
   */
  createImportItems(
    sourceFile: SourceFile,
    modulePath: string,
    items: string[],
  ): void {
    const itemsToImport = ImportDriver.getUniqueImportItems(sourceFile, items);
    const existingPaths = ImportDriver.getImportPaths(sourceFile);

    if (itemsToImport.length === 0) return;

    if (existingPaths.includes(modulePath)) {
      const importDecl = sourceFile.getImportDeclaration(modulePath);
      const checked: string[] = [];

      for (const item of itemsToImport) {
        const alreadyImported = importDecl
          ?.getNamedImports()
          .some((ni) => ni.getName() === item);
        if (!alreadyImported) checked.push(item);
      }

      if (checked.length > 0) importDecl?.addNamedImports(checked);
    } else {
      sourceFile.addImportDeclaration({
        moduleSpecifier: modulePath,
        namedImports: itemsToImport,
      });
    }
  },

  getImportedDeclarations(sourceFile: SourceFile): string[] {
    return sourceFile
      .getImportDeclarations()
      .flatMap((i) => i.getNamedImports().map((ni) => ni.getName()));
  },

  getImportPaths(sourceFile: SourceFile): string[] {
    return sourceFile
      .getImportDeclarations()
      .map((i) => i.getModuleSpecifier().getLiteralValue());
  },

  getUniqueImportItems(
    sourceFile: SourceFile,
    items: string[],
  ): string[] {
    const imported = new Set(
      sourceFile
        .getImportDeclarations()
        .flatMap((i) => i.getNamedImports().map((j) => j.getName())),
    );
    return items.filter((item) => !imported.has(item));
  },

  hasImportDeclaration(
    sourceFile: SourceFile,
    declaration: string,
  ): boolean {
    return ImportDriver.getImportedDeclarations(sourceFile).includes(
      declaration,
    );
  },

  /**
   * True if `name` appears as a real value/type reference somewhere in the
   * file — excluding the import specifier that introduces it, and excluding
   * declaration-site property keys (`{ name: value }` key, method name, enum
   * member) which are NOT usages. A `ShorthandPropertyAssignment` (`{ name }`)
   * IS a real usage — it's simultaneously the key and the value reference, so
   * it must NOT be excluded like a regular property-assignment key.
   */
  isIdentifierUsedOutsideImports(
    sourceFile: SourceFile,
    name: string,
  ): boolean {
    return sourceFile
      .getDescendantsOfKind(SyntaxKind.Identifier)
      .some((id) => {
        if (id.getText() !== name) return false;

        const parent = id.getParent();
        if (!parent) return true;
        if (Node.isImportSpecifier(parent)) return false;
        if (Node.isPropertyAssignment(parent) && parent.getNameNode() === id) {
          return false;
        }

        if (Node.isPropertySignature(parent) && parent.getNameNode() === id) {
          return false;
        }

        if (Node.isMethodDeclaration(parent) && parent.getNameNode() === id) {
          return false;
        }

        if (Node.isEnumMember(parent) && parent.getNameNode() === id) {
          return false;
        }

        return true;
      });
  },

  /**
   * Remove a named import specifier from `modulePath` if present AND unused
   * elsewhere in the file. No-op when the import isn't there, or when
   * something else in the SAME file still references it (e.g. a hand-written
   * route/guard) — reconciliation must not delete live code. When the
   * specifier is aliased (`{ userNewResolver as wizardInit }`), usage is
   * checked under the EFFECTIVE local name (the alias), since that's what the
   * rest of the file actually references — scanning for the original exported
   * name would find nothing and wrongly conclude "unused". Drops the whole
   * import declaration when it becomes empty. Scoped to the file being
   * edited, not a project-wide unused-symbol check.
   */
  removeUnusedNamedImport(
    sourceFile: SourceFile,
    modulePath: string,
    name: string,
  ): void {
    const importDecl = sourceFile.getImportDeclaration(modulePath);
    if (!importDecl) return;

    const specifier = importDecl
      .getNamedImports()
      .find((ni) => ni.getName() === name);
    if (!specifier) return;

    const effectiveLocalName = specifier.getAliasNode()?.getText() ?? name;
    if (
      ImportDriver.isIdentifierUsedOutsideImports(
        sourceFile,
        effectiveLocalName,
      )
    ) {
      return;
    }

    specifier.remove();
    if (importDecl.getNamedImports().length === 0) importDecl.remove();
  },
};
