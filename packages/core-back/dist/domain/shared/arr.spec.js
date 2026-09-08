"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const arr_1 = require("./arr");
describe('Arr', () => {
    describe('intersects', () => {
        it('should return true when arrays share at least one element', () => {
            expect(arr_1.Arr.intersects([1, 2, 3], [3, 4, 5])).toBe(true);
        });
        it('should return false when arrays have no common elements', () => {
            expect(arr_1.Arr.intersects(['a', 'b'], ['c', 'd'])).toBe(false);
        });
        it('should return true when arrays are identical', () => {
            expect(arr_1.Arr.intersects([1, 2], [1, 2])).toBe(true);
        });
        it('should return false when both arrays are empty', () => {
            expect(arr_1.Arr.intersects([], [])).toBe(false);
        });
        it('should return false when one array is empty', () => {
            expect(arr_1.Arr.intersects([1, 2], [])).toBe(false);
            expect(arr_1.Arr.intersects([], [1, 2])).toBe(false);
        });
        it('should handle duplicates correctly', () => {
            expect(arr_1.Arr.intersects([1, 1, 2], [2, 2, 3])).toBe(true);
        });
        it('should work with string arrays', () => {
            expect(arr_1.Arr.intersects(['hello', 'world'], ['world', 'foo'])).toBe(true);
        });
    });
    describe('contained', () => {
        it('should return true when all elements of arr1 are in arr2', () => {
            expect(arr_1.Arr.contained([1, 2], [1, 2, 3])).toBe(true);
        });
        it('should return false when some elements of arr1 are not in arr2', () => {
            expect(arr_1.Arr.contained([1, 4], [1, 2, 3])).toBe(false);
        });
        it('should return true when arr1 has duplicates that are in arr2', () => {
            expect(arr_1.Arr.contained([1, 2, 2], [1, 2, 3])).toBe(true);
        });
        it('should return true when both arrays are identical', () => {
            expect(arr_1.Arr.contained([1, 2, 3], [1, 2, 3])).toBe(true);
        });
        it('should return true when arr1 is empty', () => {
            expect(arr_1.Arr.contained([], [1, 2, 3])).toBe(true);
        });
        it('should return true when both arrays are empty', () => {
            expect(arr_1.Arr.contained([], [])).toBe(true);
        });
        it('should return false when arr2 is empty and arr1 is not', () => {
            expect(arr_1.Arr.contained([1], [])).toBe(false);
        });
        it('should work with string arrays', () => {
            expect(arr_1.Arr.contained(['a', 'b'], ['a', 'b', 'c'])).toBe(true);
            expect(arr_1.Arr.contained(['a', 'd'], ['a', 'b', 'c'])).toBe(false);
        });
    });
    describe('removeItems', () => {
        it('should remove a single item from the array', () => {
            expect(arr_1.Arr.removeItems([1, 2, 3], 2)).toEqual([1, 3]);
        });
        it('should remove multiple items from the array', () => {
            expect(arr_1.Arr.removeItems([1, 2, 3, 4], [2, 4])).toEqual([1, 3]);
        });
        it('should return the original array when item is not found', () => {
            expect(arr_1.Arr.removeItems([1, 2, 3], 5)).toEqual([1, 2, 3]);
        });
        it('should return an empty array when value is falsy (not an array)', () => {
            expect(arr_1.Arr.removeItems([1, 2, 3], undefined)).toEqual([]);
            expect(arr_1.Arr.removeItems([1, 2, 3], null)).toEqual([]);
            expect(arr_1.Arr.removeItems([1, 2, 3], 0)).toEqual([]);
        });
        it('should remove all occurrences of the item', () => {
            expect(arr_1.Arr.removeItems([1, 2, 2, 3], 2)).toEqual([1, 3]);
        });
        it('should return an empty array when all items are removed', () => {
            expect(arr_1.Arr.removeItems([1, 2], [1, 2])).toEqual([]);
        });
        it('should handle an empty source array', () => {
            expect(arr_1.Arr.removeItems([], 1)).toEqual([]);
            expect(arr_1.Arr.removeItems([], [1, 2])).toEqual([]);
        });
        it('should handle an empty removal array', () => {
            expect(arr_1.Arr.removeItems([1, 2, 3], [])).toEqual([1, 2, 3]);
        });
        it('should work with string arrays', () => {
            expect(arr_1.Arr.removeItems(['a', 'b', 'c'], 'b')).toEqual(['a', 'c']);
            expect(arr_1.Arr.removeItems(['a', 'b', 'c'], ['a', 'c'])).toEqual(['b']);
        });
    });
    describe('hasSameValues', () => {
        it('should return true when arrays have the same values in the same order', () => {
            expect(arr_1.Arr.hasSameValues([1, 2, 3], [1, 2, 3])).toBe(true);
        });
        it('should return true when arrays have the same values in different order', () => {
            expect(arr_1.Arr.hasSameValues([1, 2, 3], [3, 1, 2])).toBe(true);
        });
        it('should return false when arrays have different lengths', () => {
            expect(arr_1.Arr.hasSameValues([1, 2], [1, 2, 3])).toBe(false);
        });
        it('should return false when arrays have same length but different values', () => {
            expect(arr_1.Arr.hasSameValues([1, 2, 3], [4, 5, 6])).toBe(false);
        });
        it('should return true when both arrays are empty', () => {
            expect(arr_1.Arr.hasSameValues([], [])).toBe(true);
        });
        it('should return true with duplicate values present in both arrays', () => {
            expect(arr_1.Arr.hasSameValues([1, 1, 2], [1, 2, 1])).toBe(true);
        });
        it('should return false when duplicate multiplicities differ', () => {
            expect(arr_1.Arr.hasSameValues([1, 1, 2], [1, 2, 2])).toBe(false);
        });
        it('should work with string arrays', () => {
            expect(arr_1.Arr.hasSameValues(['a', 'b', 'c'], ['c', 'b', 'a'])).toBe(true);
            expect(arr_1.Arr.hasSameValues(['a', 'b'], ['a', 'c'])).toBe(false);
        });
        it('should return false when one array is empty and the other is not', () => {
            expect(arr_1.Arr.hasSameValues([], [1])).toBe(false);
            expect(arr_1.Arr.hasSameValues([1], [])).toBe(false);
        });
    });
});
//# sourceMappingURL=arr.spec.js.map