export declare class Arr {
    /**
     * Determines whether two arrays have at least one element in common.
     *
     * @typeParam T - The type of elements in the arrays.
     * @param arr1 - The first array to compare.
     * @param arr2 - The second array to compare.
     * @returns `true` if there is at least one common element between `arr1` and `arr2`, otherwise `false`.
     *
     * @example
     * ```typescript
     * Arr.intersects([1, 2, 3], [3, 4, 5]); // returns true
     * Arr.intersects(['a', 'b'], ['c', 'd']); // returns false
     * ```
     */
    static intersects<T = any>(arr1: T[], arr2: T[]): boolean;
    /**
     * Determines whether all unique elements of the first array (`arr1`) are contained within the second array (`arr2`).
     *
     * @typeParam T - The type of elements in the arrays.
     * @param arr1 - The array whose unique elements will be checked for containment.
     * @param arr2 - The array to check against for the presence of all unique elements from `arr1`.
     * @returns `true` if every unique element in `arr1` exists in `arr2`, otherwise `false`.
     *
     * @example
     * ```typescript
     * Arr.contained([1, 2, 2], [1, 2, 3]); // returns true
     * Arr.contained([1, 4], [1, 2, 3]);    // returns false
     * ```
     */
    static contained<T = any>(arr1: T[], arr2: T[]): boolean;
    /**
     * Removes specified items from an array.
     *
     * @template T - The type of elements in the array.
     * @param arr - The array from which items will be removed.
     * @param value - The item or array of items to remove from the array.
     * @returns A new array with the specified items removed. If `value` is falsy, returns an empty array.
     */
    static removeItems<T = any>(arr: T[], value: T | T[]): T[];
    /**
     * Determines whether two arrays contain the same values with the same multiplicities, regardless of order.
     *
     * Both arrays must have the same length and each element's count in `arr1` must equal its count in `arr2`.
     *
     * @typeParam T - The type of elements in the arrays.
     * @param arr1 - The first array to compare.
     * @param arr2 - The second array to compare.
     * @returns `true` if both arrays hold the same values with the same counts; otherwise, `false`.
     *
     * @example
     * ```typescript
     * Arr.hasSameValues([1, 2, 3], [3, 1, 2]); // returns true
     * Arr.hasSameValues([1, 2], [1, 2, 3]);     // returns false
     * Arr.hasSameValues([1, 1, 2], [1, 2, 2]);  // returns false
     * ```
     */
    static hasSameValues<T = any>(arr1: T[], arr2: T[]): boolean;
}
//# sourceMappingURL=arr.d.ts.map