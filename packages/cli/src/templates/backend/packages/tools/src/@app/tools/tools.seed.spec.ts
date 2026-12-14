import { permissions } from './tools.seed.js';

describe('tools seed permissions', () => {
  it('declares tools.tableView.share as the only table-view permission', () => {
    const tableViewNames = permissions
      .map((permission) => permission.name)
      .filter((name) => name.startsWith('tools.tableView.'));

    expect(tableViewNames).toEqual(['tools.tableView.share']);
  });
});
