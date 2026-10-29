import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { BadRequestException } from '@nestjs/common';
import { toolsKeyValueResolveSecretUpdate } from './tools-key-value-resolve-secret-update.function.js';

const { SECRET, STRING, NUMBER } = ToolsKeyValueTypeEnum;

describe('toolsKeyValueResolveSecretUpdate', () => {
  it.each([undefined, null, ''])(
    'keeps the stored secret when the value is %j and the type stays SECRET',
    (value) => {
      const result = toolsKeyValueResolveSecretUpdate(SECRET, { id: '1', value });

      expect(result).not.toHaveProperty('value');
    },
  );

  it('keeps a non-empty value on a SECRET row so it gets encrypted', () => {
    const result = toolsKeyValueResolveSecretUpdate(SECRET, { id: '1', type: SECRET, value: 'x' });

    expect(result.value).toBe('x');
  });

  it('does not touch the payload of a non-SECRET row, empty value included', () => {
    const payload = { id: '1', value: '' };

    expect(toolsKeyValueResolveSecretUpdate(STRING, payload)).toEqual(payload);
  });

  it.each([
    ['SECRET to STRING', SECRET, STRING],
    ['STRING to SECRET', STRING, SECRET],
  ])('rejects %s without a value', (_label, stored, next) => {
    for (const value of [undefined, null, '']) {
      const attempt = () =>
        toolsKeyValueResolveSecretUpdate(stored, { id: '1', type: next, value });

      expect(attempt).toThrow(BadRequestException);
    }
  });

  it('exposes the i18n key of the rejection', () => {
    try {
      toolsKeyValueResolveSecretUpdate(SECRET, { id: '1', type: STRING });
      expect.unreachable();
    } catch (error) {
      expect((error as BadRequestException).getResponse()).toMatchObject({
        statusCode: 400,
        translation: 'tools.error.keyValueSecretTypeChangeRequiresValue',
      });
    }
  });

  it('accepts a type change across the SECRET boundary when a value comes along', () => {
    const result = toolsKeyValueResolveSecretUpdate(STRING, { id: '1', type: SECRET, value: 'x' });

    expect(result).toMatchObject({ type: SECRET, value: 'x' });
  });

  it('does not require a value for a type change that does not involve SECRET', () => {
    expect(() => toolsKeyValueResolveSecretUpdate(STRING, { id: '1', type: NUMBER })).not.toThrow();
  });
});
