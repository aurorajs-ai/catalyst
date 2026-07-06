import { SourceDownError } from './source-down.error';

describe('SourceDownError', () => {
  it('is an Error discriminated by name, carrying the source id and an optional cause', () => {
    const cause = new Error('socket hang up');
    const error = new SourceDownError('fmp', cause);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('SourceDownError');
    expect(error.sourceId).toBe('fmp');
    expect(error.cause).toBe(cause);
    expect(error.message).toContain('fmp');
  });

  it('allows omitting the cause (e.g. missing API key => inert source)', () => {
    const error = new SourceDownError('fmp');

    expect(error.cause).toBeUndefined();
  });
});
