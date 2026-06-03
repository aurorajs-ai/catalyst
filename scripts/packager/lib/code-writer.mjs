import path from 'node:path';
import {
  IndentationText,
  NewLineKind,
  ObjectLiteralExpression,
  Project,
  QuoteKind,
  SyntaxKind,
} from 'ts-morph';

export function addArrayItem(arrayToManage, item, finder) {
  if (!isDuplicateArrayValue(arrayToManage, item, finder)) {
    arrayToManage?.addElement(item, { useNewLines: true });
  }
}

export function addCallExpressionArgument(sourceFile, functionName, argumentName) {
  const callExpressions = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression);

  for (const callExpression of callExpressions) {
    if (callExpression.getExpression().getText() === functionName) {
      callExpression.addArgument(argumentName);
      break;
    }
  }
}

export function addDecoratorPropertyAdapter(sourceFile, moduleName, propertyName, item) {
  const moduleClass = sourceFile.getClass(moduleName);
  const moduleDecorator = moduleClass.getDecorator('NgModule');
  const moduleDecoratorArguments = moduleDecorator.getArguments()[0];
  const decoratorProperty = moduleDecoratorArguments.getProperty(propertyName);
  const decoratorArrayProperty = decoratorProperty.getInitializerIfKindOrThrow(
    SyntaxKind.ArrayLiteralExpression,
  );
  addArrayItem(decoratorArrayProperty, item);
}

export function changeDecoratorPropertyAdapter(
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
  const importsArgument = moduleDecoratorArguments.getProperty(propertyName);
  const importsArray = importsArgument.getInitializerIfKindOrThrow(
    SyntaxKind.ArrayLiteralExpression,
  );

  for (const [index, value] of importsArray.getElements().entries()) {
    if (value instanceof ObjectLiteralExpression) {
      const properties = value.getProperties();
      let isProvideWanted = false;
      for (const property of properties) {
        if (property.getName() === 'provide' && property.getInitializer().getText() === provide) {
          isProvideWanted = true;
        }
        if (isProvideWanted && property.getName() === 'useClass') {
          property.setInitializer(adapter);
          break;
        }
      }
    }
  }
}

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

export function createSourceFile(project, filePath) {
  return project.addSourceFileAtPath(path.join(process.cwd(), ...filePath));
}

export function getImportedDeclarations(sourceFile) {
  const imports = sourceFile.getImportDeclarations();
  let declarations = [];
  for (const importObj of imports) {
    declarations = [...declarations, ...importObj.getNamedImports().map((i) => i.getName())];
  }
  return declarations;
}

export function hasImportDecorations(sourceFile, decoratorName) {
  const importedDeclarations = getImportedDeclarations(sourceFile);
  return importedDeclarations.includes(decoratorName);
}

export function isDuplicateArrayValue(arrayToManage, item, finder) {
  const arrayItems = arrayToManage
    ?.getElements()
    .map((i) => i.getText())
    .map((j) => j.replace(/(\r\n|\n|\r|\s)/gm, ''));

  if (finder) return finder(item, arrayToManage);
  if (Array.isArray(arrayItems)) return arrayItems.includes(item.replace(/(\r\n|\n|\r|\s)/gm, ''));
  return false;
}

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

export function removeArrayItemsAccordValue(arrayToManage, valuesToDelete) {
  for (const [index, value] of arrayToManage.getElements().entries()) {
    const valueName = value.getText();
    if (valuesToDelete.includes(valueName.replaceAll("'", ''))) {
      arrayToManage.removeElement(index);
      removeArrayItemsAccordValue(arrayToManage, valuesToDelete);
      break;
    }
  }
}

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
      break;
    }
  }
}

export function removeCallExpressionArgument(sourceFile, functionName, argumentName) {
  const callExpressions = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression);

  for (const callExpression of callExpressions) {
    if (callExpression.getExpression().getText() === functionName) {
      for (const [index, value] of callExpression.getArguments().entries()) {
        if (value.getText() === argumentName) {
          callExpression.removeArgument(index);
          break;
        }
      }
    }
  }
}

export function removeDecoratorPropertyAdapter(
  sourceFile,
  moduleName,
  decoratorName,
  propertyName,
  provide,
) {
  const moduleClass = sourceFile.getClass(moduleName);
  const moduleDecorator = moduleClass.getDecorator(decoratorName);
  const moduleDecoratorArguments = moduleDecorator.getArguments()[0];
  const decoratorProperty = moduleDecoratorArguments.getProperty(propertyName);
  const decoratorArrayProperty = decoratorProperty.getInitializerIfKindOrThrow(
    SyntaxKind.ArrayLiteralExpression,
  );

  for (const [index, value] of decoratorArrayProperty.getElements().entries()) {
    if (value instanceof ObjectLiteralExpression) {
      const properties = value.getProperties();
      for (const property of properties) {
        if (property.getName() === 'provide' && property.getInitializer().getText() === provide) {
          decoratorArrayProperty.removeElement(index);
          break;
        }
      }
    }
  }
}

export function removeImport(sourceFile, importPath) {
  const someModuleImport = sourceFile.getImportDeclaration(importPath);
  if (someModuleImport) someModuleImport.remove();
}

export function removeItemsFromObjectArrayAccordPropertyValue(
  arrayToManage,
  propertyName,
  valuesToDelete,
) {
  for (const [index, value] of arrayToManage.getElements().entries()) {
    const valueName = value
      .getPropertyOrThrow(propertyName)
      .getInitializerIfKindOrThrow(SyntaxKind.StringLiteral)
      .getText();

    if (valuesToDelete.includes(valueName.replaceAll("'", ''))) {
      arrayToManage.removeElement(index);
      removeItemsFromObjectArrayAccordPropertyValue(arrayToManage, propertyName, valuesToDelete);
      break;
    }
  }
}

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

export function removeObjectProperty(sourceFile, variableInitializer, propertyName) {
  const variable = sourceFile.getVariableDeclarationOrThrow(variableInitializer);
  const obj = variable.getInitializerIfKindOrThrow(SyntaxKind.ObjectLiteralExpression);
  const property = obj.getProperty(propertyName);
  if (property) property.remove();
}
