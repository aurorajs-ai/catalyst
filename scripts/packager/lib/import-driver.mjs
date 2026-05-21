export class ImportDriver {
  /**
   * Create import in file
   */
  static createImportItems(sourceFile, path, items) {
    const itemsToImport = ImportDriver.getUniqueImportItems(sourceFile, items);
    const importPaths = ImportDriver.getImportPaths(sourceFile);

    if (itemsToImport.length === 0) return;

    if (importPaths.includes(path)) {
      const importElement = sourceFile.getImportDeclaration(path);
      const itemsToImportChecked = [];

      for (const itemToImport of itemsToImport) {
        let existItem = false;
        for (const importedElement of importElement?.getNamedImports() ?? []) {
          if (importedElement.getName() === itemToImport) existItem = true;
        }
        if (!existItem) itemsToImportChecked.push(itemToImport);
      }

      if (itemsToImportChecked.length > 0) {
        importElement?.addNamedImports(itemsToImportChecked);
      }
    } else {
      sourceFile.addImportDeclaration({
        namedImports: itemsToImport,
        moduleSpecifier: path,
      });
    }
  }

  /**
   * From the items array, only non-repeating items are returned.
   */
  static getUniqueImportItems(sourceFile, items) {
    const imports = sourceFile.getImportDeclarations();
    const itemsImported = new Set(
      imports.flatMap((i) => i.getNamedImports().map((j) => j.getName())),
    );
    return items.filter((item) => !itemsImported.has(item));
  }

  /**
   * Return import paths from source
   */
  static getImportPaths(sourceFile) {
    const imports = sourceFile.getImportDeclarations();
    const paths = [];
    for (const importObj of imports) {
      paths.push(importObj.getModuleSpecifier().getLiteralValue());
    }
    return paths;
  }

  /**
   * Return import items from source
   */
  static getImportedDeclarations(sourceFile) {
    const imports = sourceFile.getImportDeclarations();
    let declarations = [];
    for (const importObj of imports) {
      declarations = [...declarations, ...importObj.getNamedImports().map((i) => i.getName())];
    }
    return declarations;
  }

  static hasImportDeclarations(sourceFile, declaration) {
    const importedDeclarations = ImportDriver.getImportedDeclarations(sourceFile);
    return importedDeclarations.includes(declaration);
  }
}
