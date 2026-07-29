import type { ObjectLiteralExpression, PropertyAssignment } from 'ts-morph';

import { Node } from 'ts-morph';

import { getInitializer } from '../helpers.js';

/** Where `ObjectDriver.upsertSpread` places a newly-inserted spread element. */
export const SPREAD_INSERT_POSITION = {
  /** Append at the very end of the object literal (default). */
  APPEND: 'append',
  /**
   * Insert after the last existing `SpreadAssignment` and before the first
   * named property — falls back to append when the object has no named
   * properties (all-spreads or empty-`{}` objects).
   */
  SPREAD_REGION: 'spread-region',
} as const;

export type SpreadInsertPosition =
  (typeof SPREAD_INSERT_POSITION)[keyof typeof SPREAD_INSERT_POSITION];

export interface UpsertSpreadOptions {
  position?: SpreadInsertPosition;
}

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
   * Idempotent, position-aware spread-upsert: inserts `...<expressionText>`
   * (e.g. `...commonRelations`) into an object literal, no-op when a spread
   * with that exact expression already exists. With
   * `position: 'spread-region'`, the new spread lands after the last existing
   * `SpreadAssignment` and before the first named property — never appended
   * after hand-written named properties, which a trailing spread would
   * shadow (object spread is last-wins). Falls back to a plain append when
   * the object has no named properties (all-spreads object, or empty `{}`).
   * Returns whether the object literal was mutated, so callers can gate
   * follow-up work (e.g. adding an import) on it.
   */
  upsertSpread(
    obj: ObjectLiteralExpression,
    expressionText: string,
    options?: UpsertSpreadOptions,
  ): boolean {
    const alreadyExists = obj
      .getProperties()
      .some(
        (prop) =>
          Node.isSpreadAssignment(prop) &&
          prop.getExpression().getText() === expressionText,
      );
    if (alreadyExists) return false;

    if (options?.position === SPREAD_INSERT_POSITION.SPREAD_REGION) {
      const properties = obj.getProperties();
      const firstNamedPropertyIndex = properties.findIndex(
        (prop) => !Node.isSpreadAssignment(prop),
      );

      if (firstNamedPropertyIndex === -1) {
        obj.addSpreadAssignment({ expression: expressionText });
      } else {
        obj.insertSpreadAssignment(firstNamedPropertyIndex, {
          expression: expressionText,
        });
      }
    } else {
      obj.addSpreadAssignment({ expression: expressionText });
    }

    return true;
  },
};
