"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Obj = exports.obj = void 0;
/**
 * Factory function that creates a new {@link Obj} instance.
 *
 * @param item - The literal object to wrap.
 * @returns A new `Obj` instance wrapping the given object.
 */
const obj = (item) => new Obj(item);
exports.obj = obj;
/**
 * Utility class that wraps a {@link LiteralObject} and provides helpers
 * for deep traversal and transformation of its keys and values.
 */
class Obj {
    constructor(item) {
        this._item = item;
    }
    /**
     * Returns the underlying plain object.
     *
     * @returns The wrapped `LiteralObject`.
     */
    toObject() {
        return this._item;
    }
    /**
     * Recursively applies a mapping function to every leaf value in the
     * wrapped object (including values inside nested arrays and objects).
     *
     * The internal object is mutated in-place and the instance is returned
     * to allow method chaining.
     *
     * A `Date` counts as a leaf and reaches the callback whole; `null` does not
     * and is returned untouched.
     *
     * @param fn - Callback invoked with each leaf value and its key.
     *             For arrays the key is the numeric index; for objects it
     *             is the property name.
     * @returns The same `Obj` instance (fluent API).
     */
    deepMapValues(fn) {
        const innerDeepMapValues = (obj, fn) => {
            // A Date is a leaf, not a structure: it has no own keys, so recursing
            // into it would return `{}` and destroy the instant. `null` keeps
            // recursing (and comes back untouched) — pinned by its own test.
            const recurses = (val) => typeof val === 'object' && !Obj.isDate(val);
            if (Array.isArray(obj)) {
                return obj.map((val, key) => (recurses(val) ? innerDeepMapValues(val, fn) : fn(val, key)));
            }
            else if (obj !== null && typeof obj === 'object') {
                const res = {};
                for (const key in obj) {
                    const val = obj[key];
                    if (recurses(val)) {
                        res[key] = innerDeepMapValues(val, fn);
                    }
                    else {
                        res[key] = fn(val, key);
                    }
                }
                return res;
            }
            return obj;
        };
        this._item = innerDeepMapValues(this._item, fn);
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
    static deepMapKeys(obj, fn, getKeys = Reflect.ownKeys) {
        return Array.isArray(obj)
            ? obj.map((val) => Obj.deepMapKeys(val, fn, getKeys))
            : typeof obj === 'object' && obj !== null
                ? getKeys(obj).reduce((acc, current) => {
                    const key = fn(current);
                    const val = obj[current];
                    acc[key] =
                        val !== null && typeof val === 'object' ? Obj.deepMapKeys(val, fn, getKeys) : val;
                    return acc;
                }, {})
                : obj;
    }
    /**
     * Recursively removes all properties whose value is `undefined` from a
     * plain object. Nested objects are processed recursively, while arrays
     * and `Date` instances are kept intact.
     *
     * @param obj - The source object.
     * @returns A new object (shallow copy per level) without `undefined` values.
     */
    static removeUndefined(obj) {
        return Object.entries(obj).reduce((acc, [key, value]) => {
            if (value === undefined)
                return acc;
            if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
                acc[key] = Obj.removeUndefined(value);
            }
            else {
                acc[key] = value;
            }
            return acc;
        }, {});
    }
    /**
     * Type guard that checks whether a value is a non-null object.
     *
     * @param value - The value to check.
     * @returns `true` if `value` is a non-null object.
     */
    static isObject(value) {
        return value !== null && typeof value === 'object';
    }
    /**
     * Type guard for `Date`, deliberately NOT using `instanceof`. This package is
     * published and consumed across realm boundaries (a `vm` context, a worker,
     * a second copy of a dependency): there, a genuine `Date` fails
     * `instanceof Date` because its prototype comes from another global. It would
     * then fall through to the key-count comparison — zero keys on both sides —
     * and two different instants would compare as equal, which is the exact data
     * loss this guard exists to prevent. The `toStringTag` is realm-independent.
     *
     * @param value - The value to check.
     * @returns `true` if `value` is a `Date`, from this realm or any other.
     */
    static isDate(value) {
        return Object.prototype.toString.call(value) === '[object Date]';
    }
    /**
     * Whether a value can be walked into to diff it key by key. A `Date` is an
     * object but holds its state internally, so recursing into it would yield
     * `{}` instead of the instant — it is a leaf for traversal purposes.
     *
     * @param value - The value to check.
     * @returns `true` if `value` should be traversed rather than emitted whole.
     */
    static isTraversable(value) {
        return Obj.isObject(value) && !Obj.isDate(value);
    }
    /**
     * Performs a deep equality comparison between two values.
     *
     * Primitives are compared with strict equality (`===`). Objects and arrays
     * are compared recursively by their keys and values. A `Date` is compared by
     * the instant it holds, at any depth.
     *
     * @param a - First value.
     * @param b - Second value.
     * @returns `true` if `a` and `b` are deeply equal.
     */
    static isEqual(a, b) {
        if (a === b)
            return true;
        // A Date exposes no own enumerable keys, so the structural comparison
        // below would find "0 keys vs 0 keys" and call any two instants equal.
        // Compare the instant it holds instead. A Date against a non-Date is
        // never equal: emitting a spurious change is recoverable, swallowing a
        // real one is not.
        if (Obj.isDate(a) || Obj.isDate(b)) {
            return Obj.isDate(a) && Obj.isDate(b) && a.getTime() === b.getTime();
        }
        if (!Obj.isObject(a) || !Obj.isObject(b))
            return false;
        const keysA = Object.keys(a);
        const keysB = Object.keys(b);
        if (keysA.length !== keysB.length)
            return false;
        return keysA.every((key) => Obj.isEqual(a[key], b[key]));
    }
    /**
     * Recursively computes the difference between two objects, returning a new
     * object that contains only the properties whose values have changed.
     *
     * Nested objects are compared recursively so the result preserves the
     * original structure. Array indices are preserved in the output to keep
     * positional context. A `Date` is a leaf: it is compared by instant and
     * emitted whole, never recursed into.
     *
     * This is a **structural/positional** diff, meant for reporting and
     * comparison — NOT for a persistence payload. For that, use
     * {@link Obj.diffAtomic}, which emits each changed top-level key's complete
     * value instead of recursing into it, so arrays and nested objects that map
     * to a single column are never written as fragments.
     *
     * @param newObj  - The updated object.
     * @param origObj - The original object to compare against.
     * @returns A partial copy of `newObj` containing only the changed properties.
     */
    static diff(newObj, origObj) {
        const changes = (updated, original) => {
            const result = Array.isArray(updated) ? [] : {};
            Object.keys(updated).forEach((key) => {
                const value = updated[key];
                if (!Obj.isEqual(value, original[key])) {
                    result[key] =
                        Obj.isTraversable(value) && Obj.isTraversable(original[key])
                            ? changes(value, original[key])
                            : value;
                }
            });
            return result;
        };
        return changes(newObj, origObj);
    }
    /**
     * Computes a **persistence delta** between a payload and the original
     * record: every own top-level key of `payload` is compared against
     * `original` with deep equality, and each key whose value differs is
     * emitted **verbatim, with no recursion into it**.
     *
     * This is the atomic counterpart to {@link Obj.diff}. In Aurora one
     * aggregate property maps to exactly one column, so a value that occupies
     * a column — an array, a jsonb map — is atomic: emitting only its changed
     * fragment would replace the whole column with that fragment. Use
     * `diffAtomic` to build an update payload; use `diff` for a
     * structural/positional report or comparison.
     *
     * A key absent from `payload` is never emitted, even when `original` holds
     * a different value for it — this is what lets masked/omitted fields
     * (e.g. a `@Format`-masked secret) pass through untouched.
     *
     * @param payload  - The incoming payload (e.g. an update request).
     * @param original - The persisted record to compare against.
     * @returns A partial copy of `payload`'s own keys whose values changed,
     *          each emitted whole.
     */
    static diffAtomic(payload, original) {
        const result = {};
        Object.keys(payload).forEach((key) => {
            const typedKey = key;
            const value = payload[key];
            if (!Obj.isEqual(value, original[key])) {
                result[typedKey] = value;
            }
        });
        return result;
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
    static getNestedObjectsFromParentId(data, parentId) {
        let children = [];
        for (let i = 0; i < data.length; i++) {
            if (data[i].parentId === parentId) {
                children.push(data[i]);
                children = children.concat(Obj.getNestedObjectsFromParentId(data, data[i].id));
            }
        }
        return children;
    }
}
exports.Obj = Obj;
//# sourceMappingURL=obj.js.map