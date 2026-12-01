import { toolsTableViewReadPermission } from './tools-table-view-read-permission.function.js';

describe('toolsTableViewReadPermission', () => {
  it.each([
    ['iam.tag.list', 'iam.tag.get'],
    ['reporting.report.viewer.0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f', 'reporting.report.get'],
    ['tools.customFieldDefinition.list', 'tools.customFieldDefinition.get'],
  ])('derives the read permission of %s as %s', (tableId, expected) => {
    expect(toolsTableViewReadPermission(tableId)).toBe(expected);
  });
});
