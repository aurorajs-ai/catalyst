import type {
  ArrayLiteralExpression,
  Decorator,
  ObjectLiteralExpression,
  PropertyAssignment,
  SourceFile,
  StringLiteral,
} from 'ts-morph';

import { getInitializer } from '../helpers.js';

export const DecoratorDriver = {
  /** Add a provider { provide, useClass } to a decorator array. */
  addDecoratorAdapter(
    sourceFile: SourceFile,
    moduleName: string,
    decoratorName: string,
    propertyName: string,
    provide: string,
    adapter: string,
  ): void {
    const args = DecoratorDriver.getClassDecoratorArguments(
      sourceFile,
      moduleName,
      decoratorName,
    );
    const prop = args.getProperty(propertyName) as PropertyAssignment;
    const array = getInitializer(prop) as ArrayLiteralExpression;

    array.addElement(
      `\n{\n  provide : ${provide},\n  useClass: ${adapter}\n}`,
      { useNewLines: true },
    );
  },

  /** Add an element to a decorator array property (e.g., providers, imports). */
  addModuleDecoratorProperty(
    sourceFile: SourceFile,
    moduleName: string,
    decoratorName: string,
    propertyName: string,
    module: string,
  ): void {
    if (
      DecoratorDriver.hasModuleDecoratorProperty(
        sourceFile,
        moduleName,
        decoratorName,
        propertyName,
        module,
      )
    ) {
      return;
    }

    const args = DecoratorDriver.getClassDecoratorArguments(
      sourceFile,
      moduleName,
      decoratorName,
    );
    const prop = args.getProperty(propertyName) as PropertyAssignment;
    const array = getInitializer(prop) as ArrayLiteralExpression;
    array.addElement(module, { useNewLines: true });
  },

  /** Change the useClass of a provider in a decorator array property. */
  changeModuleDecoratorPropertyAdapter(
    sourceFile: SourceFile,
    moduleName: string,
    decoratorName: string,
    propertyName: string,
    provide: string,
    adapter: string,
  ): void {
    const args = DecoratorDriver.getClassDecoratorArguments(
      sourceFile,
      moduleName,
      decoratorName,
    );
    const prop = args.getProperty(propertyName) as PropertyAssignment;
    const array = getInitializer(prop) as ArrayLiteralExpression;

    for (const value of array.getElements()) {
      if (value.getKindName() !== 'ObjectLiteralExpression') continue;
      const obj = value as ObjectLiteralExpression;
      const provideProp = obj.getProperty('provide') as
        | PropertyAssignment
        | undefined;
      if (
        provideProp &&
        (
          getInitializer(provideProp) as unknown as StringLiteral
        )?.getText() === provide
      ) {
        const useClassProp = obj.getProperty('useClass') as PropertyAssignment;
        useClassProp?.setInitializer(adapter);
      }
    }
  },

  /** Get the first argument of a class decorator as an ObjectLiteralExpression. */
  getClassDecoratorArguments(
    sourceFile: SourceFile,
    className: string,
    decoratorName: string,
  ): ObjectLiteralExpression {
    const cls = sourceFile.getClass(className);
    const decorator = cls?.getDecorator(decoratorName) as Decorator;
    return decorator.getArguments()[0] as ObjectLiteralExpression;
  },

  /** Check if a decorator array property already contains a value. */
  hasModuleDecoratorProperty(
    sourceFile: SourceFile,
    moduleName: string,
    decoratorName: string,
    propertyName: string,
    module: string,
  ): boolean {
    const args = DecoratorDriver.getClassDecoratorArguments(
      sourceFile,
      moduleName,
      decoratorName,
    );
    const prop = args.getProperty(propertyName) as PropertyAssignment;
    const array = getInitializer(prop) as ArrayLiteralExpression;
    return array.getElements().some((el) => el.getText() === module);
  },

  /** Remove a provider from a decorator array by its provide value. */
  removeDecoratorAdapter(
    sourceFile: SourceFile,
    moduleName: string,
    decoratorName: string,
    propertyName: string,
    provide: string,
  ): void {
    const args = DecoratorDriver.getClassDecoratorArguments(
      sourceFile,
      moduleName,
      decoratorName,
    );
    const prop = args.getProperty(propertyName) as PropertyAssignment;
    const array = getInitializer(prop) as ArrayLiteralExpression;
    const elements = array.getElements();

    for (let i = elements.length - 1; i >= 0; i--) {
      const el = elements[i];
      if (el.getKindName() !== 'ObjectLiteralExpression') continue;
      const obj = el as ObjectLiteralExpression;
      const provideProp = obj.getProperty('provide') as
        | PropertyAssignment
        | undefined;
      if (
        provideProp &&
        (
          getInitializer(provideProp) as unknown as StringLiteral
        )?.getText() === provide
      ) {
        array.removeElement(i);
      }
    }
  },
};
