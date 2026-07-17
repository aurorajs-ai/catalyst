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
   * Remove a named import specifier from `modulePath` if present AND unused
   * elsewhere in the file. No-op when the import isn't there, or when
   * something else in the SAME file still references the name (e.g. a
   * hand-written route/guard) — reconciliation must not delete live code.
   * Drops the whole import declaration when it becomes empty. Scoped to the
   * file being edited, not a project-wide unused-symbol check.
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

    const usedElsewhere = sourceFile
      .getDescendantsOfKind(SyntaxKind.Identifier)
      .some(
        (id) =>
          id.getText() === name && !Node.isImportSpecifier(id.getParent()),
      );
    if (usedElsewhere) return;

    specifier.remove();
    if (importDecl.getNamedImports().length === 0) importDecl.remove();
  },
};
