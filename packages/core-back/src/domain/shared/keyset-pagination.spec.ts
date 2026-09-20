import { KeysetPagination } from './keyset-pagination.js';

describe('KeysetPagination', () => {
  test('can be instantiated with all properties', () => {
    const pagination = new KeysetPagination();
    pagination.total = 200;
    pagination.pageInfo = { hasNext: true, nextCursor: 'abc123' };
    pagination.rows = [{ id: 1 }, { id: 2 }];

    expect(pagination.total).toBe(200);
    expect(pagination.pageInfo.hasNext).toBe(true);
    expect(pagination.pageInfo.nextCursor).toBe('abc123');
    expect(pagination.rows).toHaveLength(2);
  });

  test('pageInfo.nextCursor is null when no more pages', () => {
    const pagination = new KeysetPagination();
    pagination.total = 5;
    pagination.pageInfo = { hasNext: false, nextCursor: null };
    pagination.rows = [{ id: 1 }];

    expect(pagination.pageInfo.hasNext).toBe(false);
    expect(pagination.pageInfo.nextCursor).toBeNull();
  });

  test('rows supports generic types', () => {
    interface Product {
      id: number;
      name: string;
      price: number;
    }

    const pagination = new KeysetPagination<Product>();
    pagination.total = 100;
    pagination.pageInfo = { hasNext: true, nextCursor: 'cursor_xyz' };
    pagination.rows = [
      { id: 1, name: 'Widget', price: 9.99 },
      { id: 2, name: 'Gadget', price: 19.99 },
    ];

    expect(pagination.rows[0].price).toBe(9.99);
    expect(pagination.rows[1].name).toBe('Gadget');
  });

  test('handles empty rows', () => {
    const pagination = new KeysetPagination();
    pagination.total = 0;
    pagination.pageInfo = { hasNext: false, nextCursor: null };
    pagination.rows = [];

    expect(pagination.rows).toEqual([]);
    expect(pagination.total).toBe(0);
  });
});
