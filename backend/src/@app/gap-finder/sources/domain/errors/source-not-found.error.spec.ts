import { SourceNotFoundError } from './source-not-found.error';

describe('SourceNotFoundError', () => {
  it('is an Error discriminated by name, carrying the source id and the unknown ticker', () => {
    const error = new SourceNotFoundError('fmp', 'UNKNOWNTICKER');

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('SourceNotFoundError');
    expect(error.sourceId).toBe('fmp');
    expect(error.ticker).toBe('UNKNOWNTICKER');
    expect(error.message).toContain('UNKNOWNTICKER');
  });
});
