import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import {
  toolsKeyValueMaskSecret,
  toolsKeyValueMaskSecretPagination,
  toolsKeyValueMaskSecrets,
} from './tools-key-value-mask-secret.function.js';

const row = (type: string, value: string | null) => ({ id: '1', key: 'k', type, value });

describe('toolsKeyValueMaskSecret', () => {
  it('nulls the value of a SECRET row and keeps every other field', () => {
    const masked = toolsKeyValueMaskSecret(row(ToolsKeyValueTypeEnum.SECRET, 'ciphertext'));

    expect(masked).toEqual({ id: '1', key: 'k', type: 'SECRET', value: null });
  });

  it('does not mutate the input row (the config service may hold the same reference)', () => {
    const input = row(ToolsKeyValueTypeEnum.SECRET, 'ciphertext');

    toolsKeyValueMaskSecret(input);

    expect(input.value).toBe('ciphertext');
  });

  it('leaves a non-SECRET row untouched', () => {
    const input = row(ToolsKeyValueTypeEnum.STRING, 'plain');

    expect(toolsKeyValueMaskSecret(input)).toEqual(input);
  });

  it('hides the value of a row that carries a value but no type (a groupBy projection must not leak ciphertext)', () => {
    const projected = { key: 'k', value: 'ciphertext' };

    expect(toolsKeyValueMaskSecret(projected)).toEqual({ key: 'k', value: null });
  });

  it('leaves a row without a value key untouched', () => {
    const projected: { key: string; value?: string | null } = { key: 'k' };

    expect(toolsKeyValueMaskSecret(projected)).toEqual({ key: 'k' });
  });

  it('passes null and undefined through', () => {
    expect(toolsKeyValueMaskSecret(null)).toBeNull();
    expect(toolsKeyValueMaskSecret(undefined)).toBeUndefined();
  });

  it('masks only the SECRET rows of a list', () => {
    const masked = toolsKeyValueMaskSecrets([
      row(ToolsKeyValueTypeEnum.SECRET, 'ciphertext'),
      row(ToolsKeyValueTypeEnum.NUMBER, '42'),
    ]);

    expect(masked.map((r) => r.value)).toEqual([null, '42']);
  });

  it('masks the rows of a pagination and keeps its counters', () => {
    const masked = toolsKeyValueMaskSecretPagination({
      total: 2,
      count: 2,
      rows: [
        row(ToolsKeyValueTypeEnum.SECRET, 'ciphertext'),
        row(ToolsKeyValueTypeEnum.STRING, 'a'),
      ],
    });

    expect(masked.total).toBe(2);
    expect(masked.count).toBe(2);
    expect(masked.rows.map((r: { value: string | null }) => r.value)).toEqual([null, 'a']);
  });
});
