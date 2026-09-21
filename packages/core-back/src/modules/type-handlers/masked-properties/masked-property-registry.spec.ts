import { FieldSchema } from '../shared/type-handler.types.js';
import {
  getRegisteredAggregateNames,
  getRegisteredSchema,
  isMaskedPropertyType,
  MASKED_PROPERTY_TYPES,
  registerMaskedPropertySchemas,
} from './masked-property-registry.js';

const IamUserSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'name', type: 'varchar', nullable: false, maxLength: 128 },
  { name: 'password', type: 'password', nullable: false, maxLength: 255 },
  { name: 'twoFactorAuthenticationSecret', type: 'secret', nullable: true, maxLength: 32 },
  { name: 'rememberToken', type: 'secret', nullable: true, maxLength: 255 },
];

const IamAccountSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'email', type: 'varchar', nullable: false, maxLength: 255 },
];

describe('masked-property-registry', () => {
  describe('isMaskedPropertyType — the one predicate every consumer derives from', () => {
    it.each([...MASKED_PROPERTY_TYPES])(
      'recognizes the declared masked type "%s"',
      (maskedType) => {
        expect(isMaskedPropertyType(maskedType)).toBe(true);
      },
    );

    it.each(['varchar', 'id', 'relation', 'timestamp', 'enum'])(
      'does not recognize the unmasked type "%s"',
      (unmaskedType) => {
        expect(isMaskedPropertyType(unmaskedType)).toBe(false);
      },
    );

    it('recognizes "encrypted" as a masked type (add-encrypted-property-type)', () => {
      expect(isMaskedPropertyType('encrypted')).toBe(true);
    });
  });

  describe('registerMaskedPropertySchemas — replaces, never merges', () => {
    it('a second registration call REPLACES the whole registry instead of merging into it', () => {
      registerMaskedPropertySchemas({ IamUser: IamUserSchema });
      expect(getRegisteredAggregateNames()).toContain('IamUser');

      registerMaskedPropertySchemas({ IamAccount: IamAccountSchema });

      expect(getRegisteredAggregateNames()).toEqual(['IamAccount']);
      expect(getRegisteredSchema('IamUser')).toBeUndefined();
    });
  });

  describe('getRegisteredSchema', () => {
    it('returns the exact FieldSchema array for a registered aggregate', () => {
      registerMaskedPropertySchemas({ IamUser: IamUserSchema });

      expect(getRegisteredSchema('IamUser')).toBe(IamUserSchema);
    });

    it('returns undefined for an unregistered aggregate', () => {
      registerMaskedPropertySchemas({ IamUser: IamUserSchema });

      expect(getRegisteredSchema('Nope')).toBeUndefined();
    });

    it('returns the schema of a registered aggregate that declares NO masked property — the guard still needs it to follow relation edges to a masked child', () => {
      registerMaskedPropertySchemas({ IamAccount: IamAccountSchema });

      expect(getRegisteredSchema('IamAccount')).toBe(IamAccountSchema);
    });
  });

  describe('getRegisteredAggregateNames', () => {
    it('lists every registered aggregate key', () => {
      registerMaskedPropertySchemas({ IamUser: IamUserSchema, IamAccount: IamAccountSchema });

      expect(getRegisteredAggregateNames().sort()).toEqual(['IamAccount', 'IamUser']);
    });
  });
});
