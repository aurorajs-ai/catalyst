import { BadRequestException } from '@nestjs/common';
import { toolsAssertTableViewTableId } from './tools-assert-table-view-table-id.function.js';

describe('toolsAssertTableViewTableId', () => {
  it.each([
    'iam.tag.list',
    'tools.customFieldDefinition.list',
    'reporting.report.viewer.0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f',
    'reporting.report.viewer.data_key-1',
  ])('accepts %s', (tableId) => {
    expect(() => toolsAssertTableViewTableId(tableId)).not.toThrow();
  });

  it.each([
    ['uppercase first character of a segment', 'Iam.tag.list'],
    ['uppercase first character of the second segment', 'iam.Tag.list'],
    ['two segments', 'iam.tag'],
    ['five segments', 'iam.tag.list.a.b'],
    ['empty segment', 'iam..list'],
    ['empty string', ''],
    ['space', 'iam.tag.li st'],
    ['longer than 255 characters', `iam.tag.list.${'a'.repeat(250)}`],
  ])('rejects %s with a 400 carrying the translation key', (_label, tableId) => {
    expect.assertions(2);

    try {
      toolsAssertTableViewTableId(tableId);
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        translation: 'tools.error.tableViewInvalidTableId',
      });
    }
  });

  it('rejects a value that is not a string', () => {
    expect(() => toolsAssertTableViewTableId(undefined as unknown as string)).toThrow(
      BadRequestException,
    );
  });
});
