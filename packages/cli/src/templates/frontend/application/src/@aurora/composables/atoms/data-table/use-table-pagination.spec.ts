import { useTablePagination } from './use-table-pagination';

describe('useTablePagination', () => {
  it('starts at page 0 with the default page size', () => {
    const atom = useTablePagination();

    expect(atom.state()).toEqual({ pageIndex: 0, pageSize: 10 });
    expect(atom.offset()).toBe(0);
  });

  it('starts at the given page index and page size', () => {
    const atom = useTablePagination(25, 2);

    expect(atom.state()).toEqual({ pageIndex: 2, pageSize: 25 });
    expect(atom.offset()).toBe(50);
    expect(atom.limit()).toBe(25);
  });
});
