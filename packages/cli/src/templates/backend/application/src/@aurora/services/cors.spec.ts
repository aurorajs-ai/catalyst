import { parseAllowedOrigins } from './cors.js';

describe('parseAllowedOrigins', () => {
  it('reads the comma-separated list without spaces and empty entries', () => {
    expect(parseAllowedOrigins(' https://a.example, https://b.example ,')).toEqual([
      'https://a.example',
      'https://b.example',
    ]);
  });

  it.each([undefined, '', ' , '])('allows no origin for %j', (value) => {
    expect(parseAllowedOrigins(value)).toEqual([]);
  });
});
