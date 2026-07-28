import { LiteralObject } from '../types';
/**
 * Factory function that creates a new {@link Obj} instance.
 *
 * @param item - The literal object to wrap.
 * @returns A new `Obj` instance wrapping the given object.
 */
export declare const obj: (item: LiteralObject) => Obj;
/**
 * Utility class that wraps a {@link LiteralObject} and provides helpers
 * for deep traversal and transformation of its keys and values.
 */
export declare class Obj {
    private _item;
    constructor(item: LiteralObject);
    /**
     * Returns the underlying plain object.
     *
     * @returns The wrapped `LiteralObject`.
     */
    toObject(): LiteralObject;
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
    deepMapValues(fn: (val: unknown, key: string | number) => unknown): Obj;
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
    static deepMapKeys(obj: unknown, fn: (key: string | symbol) => string, getKeys?: typeof Reflect.ownKeys): unknown;
    /**
     * Recursively removes all properties whose value is `undefined` from a
     * plain object. Nested objects are processed recursively, while arrays
     * and `Date` instances are kept intact.
     *
     * @param obj - The source object.
     * @returns A new object (shallow copy per level) without `undefined` values.
     */
    static removeUndefined<T extends Record<string, any>>(obj: T): Partial<T>;
    /**
     * Type guard that checks whether a value is a non-null object.
     *
     * @param value - The value to check.
     * @returns `true` if `value` is a non-null object.
     */
    private static isObject;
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
    private static isEqual;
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
    static diff<T = any>(newObj: T, origObj: T): T;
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
    static getNestedObjectsFromParentId<T extends {
        id: string;
        parentId: string;
    } = any>(data: T[], parentId: string): T[];
}
//# sourceMappingURL=obj.d.ts.map