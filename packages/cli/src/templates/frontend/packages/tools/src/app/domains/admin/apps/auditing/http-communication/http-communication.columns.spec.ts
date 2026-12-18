import { getHttpCommunicationStandaloneColumns } from './http-communication.columns';

describe('getHttpCommunicationStandaloneColumns', () => {
  it('makes the business key the only free-text searchable column', () => {
    const searchable = getHttpCommunicationStandaloneColumns()
      .filter((column) => column.searchable)
      .map((column) => ('accessorKey' in column ? column.accessorKey : column.id));

    expect(searchable).toEqual(['businessKey']);
  });
});
