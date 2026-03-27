import type {
  ArrayLiteralExpression,
  ObjectLiteralExpression,
  PropertyAssignment,
  SourceFile,
  StringLiteral,
} from 'ts-morph';

import { getInitializer } from '../helpers.js';

type DuplicateFinder = (
  item: string,
  array: ArrayLiteralExpression | undefined,
) => boolean;

const normalize = (s: string) => s.replaceAll(/[\s\r\n]/g, '');

export class ArrayDriver {
  /** Add a single item to an array, skipping if duplicate. */
  static addArrayItem(
    sourceFile: SourceFile,
    item: string,
    array: ArrayLiteralExpression | string,
    finder?: DuplicateFinder,
  ): void {
    const arrayExpr = ArrayDriver.resolveArray(sourceFile, array);
    if (!arrayExpr) return;

    if (!ArrayDriver.isDuplicate(arrayExpr, item, finder)) {
      arrayExpr.addElement(item, { useNewLines: true });
    }
  }

  /** Add multiple items to an array, skipping duplicates. */
  static addArrayItems(
    sourceFile: SourceFile,
    items: string[],
    array: ArrayLiteralExpression | string,
  ): void {
    const arrayExpr = ArrayDriver.resolveArray(sourceFile, array);
    if (!arrayExpr) return;

    const unique = ArrayDriver.getUniqueArrayItems(arrayExpr, items);
    if (unique.length > 0) {
      arrayExpr.addElements(unique, { useNewLines: true });
    }
  }

  /** Change the `useClass` of a provider object that matches `provide`. */
  static changeProviderArray(
    array: ArrayLiteralExpression,
    provide: string,
    adapter: string,
  ): void {
    for (const value of array.getElements()) {
      if (value.getKindName() !== 'ObjectLiteralExpression') continue;

      const obj = value as ObjectLiteralExpression;
      const properties = obj.getProperties() as PropertyAssignment[];
      let isTarget = false;

      for (const prop of properties) {
        if (
          prop.getName() === 'provide' &&
          (getInitializer(prop) as unknown as StringLiteral)?.getText() ===
            provide
        ) {
          isTarget = true;
        }

        if (isTarget && prop.getName() === 'useClass') {
          prop.setInitializer(adapter);
          break;
        }
      }
    }
  }

  /** Remove an element from an array by its text. */
  static removeItem(array: ArrayLiteralExpression, item: string): void {
    const el = array.getElements().find((e) => e.getText() === item);
    if (el) array.removeElement(el);
  }

  /** Remove a provider object from the array by its `provide` value. */
  static removeProviderArray(
    array: ArrayLiteralExpression,
    provide: string,
  ): void {
    const elements = array.getElements();
    for (let i = elements.length - 1; i >= 0; i--) {
      const el = elements[i];
      if (el.getKindName() !== 'ObjectLiteralExpression') continue;

      const obj = el as ObjectLiteralExpression;
      const providesProp = obj.getProperty('provide') as
        | PropertyAssignment
        | undefined;
      if (
        providesProp &&
        (getInitializer(providesProp) as unknown as StringLiteral)?.getText() ===
          provide
      ) {
        array.removeElement(i);
      }
    }
  }

  // ─── Private ────────────────────────────────────────────────────

  private static getUniqueArrayItems(
    array: ArrayLiteralExpression,
    items: string[],
  ): string[] {

    const existing = new Set(
      array.getElements().map((e) => normalize(e.getText())),
    );
    return items.filter((item) => !existing.has(normalize(item)));
  }

  private static isDuplicate(
    array: ArrayLiteralExpression,
    item: string,
    finder?: DuplicateFinder,
  ): boolean {
    if (finder) return finder(item, array);


    const existing = array.getElements().map((e) => normalize(e.getText()));
    return existing.includes(normalize(item));
  }

  private static resolveArray(
    sourceFile: SourceFile,
    array: ArrayLiteralExpression | string,
  ): ArrayLiteralExpression | undefined {
    if (typeof array !== 'string') return array;

    const decl = sourceFile.getVariableDeclaration(array);
    return getInitializer(decl) as ArrayLiteralExpression | undefined;
  }
}
