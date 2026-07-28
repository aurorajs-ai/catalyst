"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const uuid_1 = require("./uuid");
const mockUuids = {
    'test-seed': 'a1b2c3d4-e5f6-5789-a012-bcdef1234567',
    'my-seed': 'f47ac10b-58cc-5372-a567-0e02b2c3d479',
    'seed-a': '12345678-1234-5678-9abc-123456789abc',
    'seed-b': 'abcdefab-cdef-5abc-adef-abcdefabcdef',
};
let callCount = 0;
jest.mock('../functions', () => ({
    uuid: (seed) => {
        if (seed)
            return mockUuids[seed] || 'aaaaaaaa-bbbb-5ccc-addd-eeeeeeeeeeee';
        callCount++;
        return `${callCount.toString(16).padStart(8, '0')}-0000-4000-a000-000000000000`;
    },
}));
describe('Uuid', () => {
    describe('validate', () => {
        it('should return true for a valid UUID v4', () => {
            const id = uuid_1.Uuid.generate();
            expect(uuid_1.Uuid.validate(id)).toBe(true);
        });
        it('should return true for a valid UUID v5', () => {
            const id = uuid_1.Uuid.generate('test-seed');
            expect(uuid_1.Uuid.validate(id)).toBe(true);
        });
        it('should return false for an invalid UUID', () => {
            expect(uuid_1.Uuid.validate('not-a-uuid')).toBe(false);
        });
        it('should return false for an empty string', () => {
            expect(uuid_1.Uuid.validate('')).toBe(false);
        });
        it('should return true for a well-known UUID format', () => {
            expect(uuid_1.Uuid.validate('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
        });
    });
    describe('generate', () => {
        it('should generate a valid UUID v4 without a seed', () => {
            const id = uuid_1.Uuid.generate();
            expect(uuid_1.Uuid.validate(id)).toBe(true);
        });
        it('should generate different UUIDs on each call without a seed', () => {
            callCount = 0;
            const id1 = uuid_1.Uuid.generate();
            const id2 = uuid_1.Uuid.generate();
            expect(id1).not.toBe(id2);
        });
        it('should generate a deterministic UUID v5 with a seed', () => {
            const id1 = uuid_1.Uuid.generate('my-seed');
            const id2 = uuid_1.Uuid.generate('my-seed');
            expect(id1).toBe(id2);
        });
        it('should generate different UUIDs for different seeds', () => {
            const id1 = uuid_1.Uuid.generate('seed-a');
            const id2 = uuid_1.Uuid.generate('seed-b');
            expect(id1).not.toBe(id2);
        });
        it('should return a string in UUID format', () => {
            const id = uuid_1.Uuid.generate();
            expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
        });
    });
});
//# sourceMappingURL=uuid.spec.js.map