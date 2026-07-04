import type { ObjectLiteralExpression, PropertyAssignment } from 'ts-morph';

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
};
