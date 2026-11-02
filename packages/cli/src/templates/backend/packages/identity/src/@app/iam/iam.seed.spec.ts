import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { createHash } from 'node:crypto';
import { keyValues, permissions } from './iam.seed.js';

// Permission ids are uuid v5 of the permission name in the framework namespace.
const NAMESPACE = '3eb6ecd7-2f06-4d41-934c-3f813c96982a';
const uuidV5 = (name: string): string => {
  const hash = createHash('sha1')
    .update(Buffer.from(NAMESPACE.replace(/-/g, ''), 'hex'))
    .update(name)
    .digest();
  const bytes = hash.subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

describe('iam seed', () => {
  describe('permission iam.account.resetTwoFactor', () => {
    const permission = permissions.find((p) => p.name === 'iam.account.resetTwoFactor');

    it('exists, with the deterministic id of its name', () => {
      expect(permission?.id).toBe(uuidV5('iam.account.resetTwoFactor'));
    });

    it('ships inert: no role holds it until an administrator assigns it', () => {
      expect(permission?.roleIds).toEqual([]);
    });

    it('is a different permission from iam.account.update, so update does not grant it', () => {
      const update = permissions.find((p) => p.name === 'iam.account.update');

      expect(update?.id).toBeDefined();
      expect(permission?.id).not.toBe(update?.id);
    });

    it('keeps every permission id unique', () => {
      expect(new Set(permissions.map((p) => p.id)).size).toBe(permissions.length);
    });
  });

  describe('key-value iam.twoFactor.required', () => {
    const entry = keyValues.find((kv) => kv.key === 'iam.twoFactor.required');

    it('is an active BOOLEAN seeded "false" (the text the key-value parser reads as false), with a fixed id', () => {
      expect(entry).toMatchObject({
        id: uuidV5('iam.twoFactor.required'),
        type: ToolsKeyValueTypeEnum.BOOLEAN,
        value: 'false',
        isActive: true,
      });
    });
  });
});
