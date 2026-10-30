import { retrievalCheck } from './retrieval.js';

describe('retrievalCheck', () => {
  it('hits when every expected section is among the candidates sent', () => {
    expect(retrievalCheck(['a', 'b'], ['c', 'b', 'a'])).toEqual({ isHit: true, missing: [] });
  });

  it('reports the expected sections that were not sent', () => {
    expect(retrievalCheck(['a', 'b'], ['a', 'z'])).toEqual({ isHit: false, missing: ['b'] });
  });

  it('is a hit when nothing is expected, as for an out-of-scope question', () => {
    expect(retrievalCheck([], [])).toEqual({ isHit: true, missing: [] });
  });
});
