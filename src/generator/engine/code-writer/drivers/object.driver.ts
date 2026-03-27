import type { ObjectLiteralExpression, PropertyAssignment } from 'ts-morph';

import { getInitializer } from '../helpers.js';

export const ObjectDriver = {
  /**
   * Get the initializer of a property by name.
   * Useful for accessing arrays, objects, or other expressions nested in an object.
   */
  getInitializerProperty(
    obj: ObjectLiteralExpression,
    name: string,
  ): ReturnType<typeof getInitializer> {
    const prop = obj.getProperty(name) as PropertyAssignment | undefined;
    return getInitializer(prop);
  },

  /**
   * Get a property from an object literal expression by name.
   * Returns the PropertyAssignment or undefined.
   */
  getProperty(
    obj: ObjectLiteralExpression,
    name: string,
  ): PropertyAssignment | undefined {
    return obj.getProperty(name) as PropertyAssignment | undefined;
  },
};
