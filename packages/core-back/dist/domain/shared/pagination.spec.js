"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const pagination_1 = require("./pagination");
describe('Pagination', () => {
    test('can be instantiated with all properties', () => {
        const pagination = new pagination_1.Pagination();
        pagination.total = 100;
        pagination.count = 25;
        pagination.rows = [{ id: 1 }, { id: 2 }];
        expect(pagination.total).toBe(100);
        expect(pagination.count).toBe(25);
        expect(pagination.rows).toHaveLength(2);
    });
    test('rows supports generic types', () => {
        const pagination = new pagination_1.Pagination();
        pagination.total = 50;
        pagination.count = 10;
        pagination.rows = [
            { id: 1, name: 'John' },
            { id: 2, name: 'Jane' },
        ];
        expect(pagination.rows[0].name).toBe('John');
        expect(pagination.rows[1].name).toBe('Jane');
    });
    test('handles empty rows array', () => {
        const pagination = new pagination_1.Pagination();
        pagination.total = 0;
        pagination.count = 0;
        pagination.rows = [];
        expect(pagination.rows).toEqual([]);
        expect(pagination.total).toBe(0);
        expect(pagination.count).toBe(0);
    });
});
//# sourceMappingURL=pagination.spec.js.map