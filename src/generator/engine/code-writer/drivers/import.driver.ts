import type { SourceFile } from 'ts-morph';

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

  /** Return all named import identifiers. */
  getImportedDeclarations(sourceFile: SourceFile): string[] {
    return sourceFile
      .getImportDeclarations()
      .flatMap((i) => i.getNamedImports().map((ni) => ni.getName()));
  },

  /** Return all module specifier paths from imports. */
  getImportPaths(sourceFile: SourceFile): string[] {
    return sourceFile
      .getImportDeclarations()
      .map((i) => i.getModuleSpecifier().getLiteralValue());
  },

  /** Return items not yet imported in the source file. */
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

  /** Check if a specific declaration is already imported. */
  hasImportDeclaration(
    sourceFile: SourceFile,
    declaration: string,
  ): boolean {
    return ImportDriver.getImportedDeclarations(sourceFile).includes(
      declaration,
    );
  },
};
