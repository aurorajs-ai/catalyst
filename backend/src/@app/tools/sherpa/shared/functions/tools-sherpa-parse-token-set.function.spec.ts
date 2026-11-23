import { toolsSherpaParseTokenSet } from './tools-sherpa-parse-token-set.function.js';

describe('toolsSherpaParseTokenSet', () => {
  it('collects the single-character tokens, the space included', () => {
    const tokens = toolsSherpaParseTokenSet('<PAD> 0\na 4\nA 4\nñ 48\n, 122\n  128\n');

    expect(tokens.has('a')).toBe(true);
    expect(tokens.has('A')).toBe(true);
    expect(tokens.has('ñ')).toBe(true);
    expect(tokens.has(',')).toBe(true);
    expect(tokens.has(' ')).toBe(true);
  });

  it('ignores the control tokens and the blank trailing line', () => {
    const tokens = toolsSherpaParseTokenSet('<PAD> 0\n<EOS> 1\na 4\n');

    expect([...tokens]).toEqual(['a']);
  });
});
