import { normalizeForMatch } from '@aurora/modules/command-palette';

describe('@aurora/modules/command-palette alias', () => {
  it('resolves the module barrel', () => {
    expect(normalizeForMatch).toBeTypeOf('function');
  });
});
