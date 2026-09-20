import { PaginationResponse } from './pagination.response.js';

describe('PaginationResponse', () => {
  test('creates instance with all properties', () => {
    const response = new PaginationResponse(100, 25, [{ id: 1 }, { id: 2 }]);

    expect(response.total).toBe(100);
    expect(response.count).toBe(25);
    expect(response.rows).toHaveLength(2);
  });

  test('properties are readonly', () => {
    const response = new PaginationResponse(50, 10, []);

    expect(response.total).toBe(50);
    expect(response.count).toBe(10);
    expect(response.rows).toEqual([]);
  });

  test('handles zero values', () => {
    const response = new PaginationResponse(0, 0, []);

    expect(response.total).toBe(0);
    expect(response.count).toBe(0);
    expect(response.rows).toEqual([]);
  });

  test('preserves row data integrity', () => {
    const rows = [
      { id: 1, name: 'Alice' },
      { id: 2, name: 'Bob' },
      { id: 3, name: 'Charlie' },
    ];
    const response = new PaginationResponse(100, 3, rows);

    expect(response.rows).toEqual(rows);
    expect(response.rows[0]).toEqual({ id: 1, name: 'Alice' });
    expect(response.rows[2]).toEqual({ id: 3, name: 'Charlie' });
  });

  test('count can differ from rows length', () => {
    const response = new PaginationResponse(100, 50, [{ id: 1 }]);

    expect(response.total).toBe(100);
    expect(response.count).toBe(50);
    expect(response.rows).toHaveLength(1);
  });
});
