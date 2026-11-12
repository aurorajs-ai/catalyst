import {
  businessPartnerPortalAnthropicIsNonBlankString,
  businessPartnerPortalAnthropicReadKeyValue,
} from './business-partner-portal-anthropic-read-key-value.function.js';

class FakeError extends Error {}

const KEY = 'businessPartnerPortal.fictitious.model';
const create = (message: string) => new FakeError(message);
const config = (value: unknown) => ({ getKeyValue: vi.fn().mockResolvedValue(value) }) as never;
const read = (value: unknown) =>
  businessPartnerPortalAnthropicReadKeyValue(
    config(value),
    KEY,
    businessPartnerPortalAnthropicIsNonBlankString,
    'a non-blank text',
    create,
  );

describe('businessPartnerPortalAnthropicReadKeyValue', () => {
  it('returns a valid value', async () => {
    await expect(read('claude-fictitious')).resolves.toBe('claude-fictitious');
  });

  it.each([null, undefined])('throws the caller error, naming the key, for %s', async (value) => {
    const error = await read(value).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(FakeError);
    expect((error as Error).message).toContain(KEY);
    expect((error as Error).message).toContain('no value');
  });

  it.each([
    ['blank text', '   '],
    ['a number', 7],
    ['an object', {}],
  ])('throws the caller error, naming the key, for %s', async (_label, value) => {
    const error = await read(value).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(FakeError);
    expect((error as Error).message).toContain(KEY);
    expect((error as Error).message).toContain('a non-blank text');
  });

  it('lets a failure to read propagate untouched', async () => {
    const failing = { getKeyValue: vi.fn().mockRejectedValue(new Error('db down')) } as never;

    await expect(
      businessPartnerPortalAnthropicReadKeyValue(
        failing,
        KEY,
        businessPartnerPortalAnthropicIsNonBlankString,
        'a text',
        create,
      ),
    ).rejects.toThrow('db down');
  });
});
