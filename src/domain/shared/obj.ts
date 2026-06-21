import { LiteralObject } from '../types';

/**
 * Factory function that creates a new {@link Obj} instance.
 *
 * @param item - The literal object to wrap.
 * @returns A new `Obj` instance wrapping the given object.
 */
export const obj = (item: LiteralObject): Obj => new Obj(item);

/**
 * Utility class that wraps a {@link LiteralObject} and provides helpers
 * for deep traversal and transformation of its keys and values.
 */
export class Obj {
  private _item: LiteralObject;

  constructor(item: LiteralObject) {
    this._item = item;
  }

  /**
   * Returns the underlying plain object.
   *
   * @returns The wrapped `LiteralObject`.
   */
  toObject(): LiteralObject {
    return this._item;
  }

  /**
   * Recursively applies a mapping function to every leaf value in the
   * wrapped object (including values inside nested arrays and objects).
   *
   * The internal object is mutated in-place and the instance is returned
   * to allow method chaining.
   *
   * @param fn - Callback invoked with each leaf value and its key.
   *             For arrays the key is the numeric index; for objects it
   *             is the property name.
   * @returns The same `Obj` instance (fluent API).
   */
  deepMapValues(fn: (val: unknown, key: string | number) => unknown): Obj {
    const innerDeepMapValues = (
      obj: unknown,
      fn: (val: unknown, key: string | number) => unknown,
    ): unknown => {
      if (Array.isArray(obj)) {
        return obj.map((val, key) =>
          typeof val === 'object' ? innerDeepMapValues(val, fn) : fn(val, key),
        );
      } else if (obj !== null && typeof obj === 'object') {
        const res: LiteralObject = {};
        for (const key in obj as LiteralObject) {
          const val = (obj as LiteralObject)[key];
          if (typeof val === 'object') {
            res[key] = innerDeepMapValues(val, fn);
          } else {
            res[key] = fn(val, key);
          }
        }
        return res;
      }
      return obj;
    };

    this._item = innerDeepMapValues(this._item, fn) as LiteralObject;
    return this;
  }

  /**
   * Recursively transforms the keys of a plain object using the provided
   * mapping function.
   *
   * Arrays are traversed element by element. Nested objects are processed
   * recursively. Primitives and `null` values are returned as-is.
   *
   * @param obj     - The value to process (object, array, or primitive).
   * @param fn      - Callback that receives each key and returns the new key name.
   * @param getKeys - Strategy for retrieving object keys (defaults to
   *                  `Reflect.ownKeys`, which includes symbols and
   *                  non-enumerable properties).
   * @returns A new structure with all keys transformed.
   */
  static deepMapKeys(
    obj: unknown,
    fn: (key: string | symbol) => string,
    getKeys = Reflect.ownKeys,
  ): unknown {
    return Array.isArray(obj)
      ? obj.map((val) => Obj.deepMapKeys(val, fn, getKeys))
      : typeof obj === 'object' && obj !== null
        ? getKeys(obj as object).reduce(
            (acc: LiteralObject, current: string | symbol) => {
              const key = fn(current);
              const val = (obj as LiteralObject)[current as string];
              acc[key] =
                val !== null && typeof val === 'object'
                  ? Obj.deepMapKeys(val, fn, getKeys)
                  : val;
              return acc;
            },
            {},
          )
        : obj;
  }

  /**
   * Recursively transforms the keys of a plain object using the provided
   * mapping function. Objects whose constructor is `Fn` or `Cast` are
   * treated as opaque and returned as-is (preserving special domain types).
   *
   * Arrays are traversed element by element. Nested objects are processed
   * recursively.
   *
   * @param obj - The value to process (object, array, or primitive).
   * @param fn  - Callback that receives each key and returns the new key name.
   * @returns A new structure with all keys transformed.
   */
  static deepMapKeysOperators(
    obj: unknown,
    fn: (key: string) => string,
  ): unknown {
    if (Array.isArray(obj)) {
      return obj.map((val) => Obj.deepMapKeysOperators(val, fn));
    }
    if (
      typeof obj === 'object' &&
      obj !== null &&
      obj.constructor.name !== 'Fn' &&
      obj.constructor.name !== 'Cast'
    ) {
      return Object.keys(obj).reduce((acc: LiteralObject, current: string) => {
        const key = fn(current);
        const val = (obj as LiteralObject)[current];
        acc[key] =
          val !== null && typeof val === 'object'
            ? Obj.deepMapKeysOperators(val, fn)
            : val;
        return acc;
      }, {});
    }
    return obj;
  }

  /**
   * Recursively removes all properties whose value is `undefined` from a
   * plain object. Nested objects are processed recursively, while arrays
   * and `Date` instances are kept intact.
   *
   * @param obj - The source object.
   * @returns A new object (shallow copy per level) without `undefined` values.
   */
  static removeUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
    return Object.entries(obj).reduce((acc, [key, value]) => {
      if (value === undefined) return acc;
      if (
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        !(value instanceof Date)
      ) {
        acc[key] = Obj.removeUndefined(value);
      } else {
        acc[key] = value;
      }
      return acc;
    }, {} as any);
  }

  /**
   * Type guard that checks whether a value is a non-null object.
   *
   * @param value - The value to check.
   * @returns `true` if `value` is a non-null object.
   */
  private static isObject(value: unknown): value is Record<string, any> {
    return value !== null && typeof value === 'object';
  }

  /**
   * Performs a deep equality comparison between two values.
   *
   * Primitives are compared with strict equality (`===`). Objects and arrays
   * are compared recursively by their keys and values.
   *
   * @param a - First value.
   * @param b - Second value.
   * @returns `true` if `a` and `b` are deeply equal.
   */
  private static isEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (!Obj.isObject(a) || !Obj.isObject(b)) return false;
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) => Obj.isEqual(a[key], b[key]));
  }

  /**
   * Recursively computes the difference between two objects, returning a new
   * object that contains only the properties whose values have changed.
   *
   * Nested objects are compared recursively so the result preserves the
   * original structure. Array indices are preserved in the output to keep
   * positional context.
   *
   * @param newObj  - The updated object.
   * @param origObj - The original object to compare against.
   * @returns A partial copy of `newObj` containing only the changed properties.
   */
  static diff<T = any>(newObj: T, origObj: T): T {
    const changes = (updated: any, original: any): any => {
      const result: any = Array.isArray(updated) ? [] : {};
      Object.keys(updated).forEach((key) => {
        const value = updated[key];
        if (!Obj.isEqual(value, original[key])) {
          result[key] =
            Obj.isObject(value) && Obj.isObject(original[key])
              ? changes(value, original[key])
              : value;
        }
      });
      return result;
    };
    return changes(newObj, origObj);
  }

  /**
   * Recursively collects all descendants of a given parent node from a flat
   * list of items that form a tree via `id` / `parentId` references.
   *
   * The result is returned in depth-first order: each direct child is
   * followed by its own descendants before the next sibling.
   *
   * @param data     - Flat array of tree nodes, each having an `id` and a `parentId`.
   * @param parentId - The `id` of the parent whose descendants should be collected.
   * @returns An array containing all direct and indirect children of the specified parent.
   */
  static getNestedObjectsFromParentId<
    T extends { id: string; parentId: string } = any,
  >(data: T[], parentId: string): T[] {
    let children: T[] = [];
    for (let i = 0; i < data.length; i++) {
      if (data[i].parentId === parentId) {
        children.push(data[i]);
        children = children.concat(
          Obj.getNestedObjectsFromParentId(data, data[i].id),
        );
      }
    }
    return children;
  }
}
