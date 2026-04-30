import type { InterfaceDeclaration, SourceFile } from 'ts-morph';

export const InterfaceDriver = {
  /** Add an exported interface to a source file. Skips if it already exists (unless overwrite). */
  addInterface(
    sourceFile: SourceFile,
    interfaceName: string,
    properties: { name: string; type: string }[],
    options: { overwrite?: boolean } = {},
  ): InterfaceDeclaration | undefined {
    const existing = sourceFile.getInterface(interfaceName);
    if (existing) {
      if (options.overwrite) existing.remove();
      else return;
    }

    const declaration = sourceFile.addInterface({ name: interfaceName });
    declaration.addProperties(properties);
    declaration.setIsExported(true);

    return declaration;
  },

  addProperty(
    declaration: InterfaceDeclaration,
    property: { name: string; type: string },
  ): InterfaceDeclaration {
    declaration.addProperty(property);
    return declaration;
  },

  getInterface(
    sourceFile: SourceFile,
    interfaceName: string,
  ): InterfaceDeclaration | undefined {
    return sourceFile.getInterface(interfaceName);
  },
};
