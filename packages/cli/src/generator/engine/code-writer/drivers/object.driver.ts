import type { ObjectLiteralExpression, PropertyAssignment } from 'ts-morph';

import { Node } from 'ts-morph';

import { getInitializer } from '../helpers.js';

export const ObjectDriver = {
  /** Initializer of a property by name (array/object/expression nested in an object). */
  getInitializerProperty(
    obj: ObjectLiteralExpression,
    name: string,
  ): ReturnType<typeof getInitializer> {
    const prop = obj.getProperty(name) as PropertyAssignment | undefined;
    return getInitializer(prop);
  },

  getProperty(
    obj: ObjectLiteralExpression,
    name: string,
  ): PropertyAssignment | undefined {
    return obj.getProperty(name) as PropertyAssignment | undefined;
  },

  /** Replace a property's initializer if it exists, otherwise append a new property. */
  upsertProperty(
    obj: ObjectLiteralExpression,
    name: string,
    initializerText: string,
  ): void {
    const existing = obj.getProperty(name) as PropertyAssignment | undefined;
    if (existing) {
      existing.setInitializer(initializerText);
    } else {
      obj.addPropertyAssignment({ initializer: initializerText, name });
    }
  },

  /**
   * Idempotent spread-upsert: appends `...<expressionText>` (e.g.
   * `...commonRelations`) to an object literal, no-op when a spread with that
   * exact expression already exists. Returns whether the object literal was
   * mutated, so callers can gate follow-up work (e.g. adding an import) on it.
   */
  upsertSpread(
    obj: ObjectLiteralExpression,
    expressionText: string,
  ): boolean {
    const alreadyExists = obj
      .getProperties()
      .some(
        (prop) =>
          Node.isSpreadAssignment(prop) &&
          prop.getExpression().getText() === expressionText,
      );
    if (alreadyExists) return false;

    obj.addSpreadAssignment({ expression: expressionText });

    return true;
  },
};
