import { BadRequestException } from '@nestjs/common';
import { toolsAssertTableViewName } from './tools-assert-table-view-name.function.js';

describe('toolsAssertTableViewName', () => {
  it.each(['Open items', 'a', 'a'.repeat(128)])('accepts %j', (name) => {
    expect(() => toolsAssertTableViewName(name)).not.toThrow();
  });

  it.each([
    ['empty', ''],
    ['blank', '   '],
    ['longer than 128 characters', 'a'.repeat(129)],
    ['not a string', 7],
    ['undefined', undefined],
  ])('rejects a name that is %s with a 400', (_label, name) => {
    expect(() => toolsAssertTableViewName(name)).toThrow(BadRequestException);
  });
});
