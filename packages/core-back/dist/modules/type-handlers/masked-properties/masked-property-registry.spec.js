"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const masked_property_registry_1 = require("./masked-property-registry");
const IamUserSchema = [
    { name: 'id', type: 'id', nullable: false },
    { name: 'name', type: 'varchar', nullable: false, maxLength: 128 },
    { name: 'password', type: 'password', nullable: false, maxLength: 255 },
    { name: 'twoFactorAuthenticationSecret', type: 'secret', nullable: true, maxLength: 32 },
    { name: 'rememberToken', type: 'secret', nullable: true, maxLength: 255 },
];
const IamAccountSchema = [
    { name: 'id', type: 'id', nullable: false },
    { name: 'email', type: 'varchar', nullable: false, maxLength: 255 },
];
describe('masked-property-registry', () => {
    describe('isMaskedPropertyType — the one predicate every consumer derives from', () => {
        it.each([...masked_property_registry_1.MASKED_PROPERTY_TYPES])('recognizes the declared masked type "%s"', (maskedType) => {
            expect((0, masked_property_registry_1.isMaskedPropertyType)(maskedType)).toBe(true);
        });
        it.each(['varchar', 'id', 'relation', 'timestamp', 'enum'])('does not recognize the unmasked type "%s"', (unmaskedType) => {
            expect((0, masked_property_registry_1.isMaskedPropertyType)(unmaskedType)).toBe(false);
        });
    });
    describe('registerMaskedPropertySchemas — replaces, never merges', () => {
        it('a second registration call REPLACES the whole registry instead of merging into it', () => {
            (0, masked_property_registry_1.registerMaskedPropertySchemas)({ IamUser: IamUserSchema });
            expect((0, masked_property_registry_1.getRegisteredAggregateNames)()).toContain('IamUser');
            (0, masked_property_registry_1.registerMaskedPropertySchemas)({ IamAccount: IamAccountSchema });
            expect((0, masked_property_registry_1.getRegisteredAggregateNames)()).toEqual(['IamAccount']);
            expect((0, masked_property_registry_1.getRegisteredSchema)('IamUser')).toBeUndefined();
        });
    });
    describe('getRegisteredSchema', () => {
        it('returns the exact FieldSchema array for a registered aggregate', () => {
            (0, masked_property_registry_1.registerMaskedPropertySchemas)({ IamUser: IamUserSchema });
            expect((0, masked_property_registry_1.getRegisteredSchema)('IamUser')).toBe(IamUserSchema);
        });
        it('returns undefined for an unregistered aggregate', () => {
            (0, masked_property_registry_1.registerMaskedPropertySchemas)({ IamUser: IamUserSchema });
            expect((0, masked_property_registry_1.getRegisteredSchema)('Nope')).toBeUndefined();
        });
        it('returns the schema of a registered aggregate that declares NO masked property — the guard still needs it to follow relation edges to a masked child', () => {
            (0, masked_property_registry_1.registerMaskedPropertySchemas)({ IamAccount: IamAccountSchema });
            expect((0, masked_property_registry_1.getRegisteredSchema)('IamAccount')).toBe(IamAccountSchema);
        });
    });
    describe('getRegisteredAggregateNames', () => {
        it('lists every registered aggregate key', () => {
            (0, masked_property_registry_1.registerMaskedPropertySchemas)({ IamUser: IamUserSchema, IamAccount: IamAccountSchema });
            expect((0, masked_property_registry_1.getRegisteredAggregateNames)().sort()).toEqual(['IamAccount', 'IamUser']);
        });
    });
});
//# sourceMappingURL=masked-property-registry.spec.js.map