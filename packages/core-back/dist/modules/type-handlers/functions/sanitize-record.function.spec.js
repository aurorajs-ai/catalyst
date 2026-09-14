"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const type_handler_mapper_1 = require("../shared/type-handler.mapper");
const sanitize_record_function_1 = require("./sanitize-record.function");
describe('sanitizeRecord', () => {
    describe('baseline (scalar-only schemas)', () => {
        it('trims varchar and hashes password on a flat payload — identical to previous behaviour', () => {
            const schema = [
                { name: 'id', type: 'id', nullable: false },
                { name: 'name', type: 'varchar', maxLength: 64 },
                { name: 'password', type: 'password' },
            ];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({
                id: '7D2E30C8-1DF1-4D90-AF44-5E5E9D5E7D11',
                name: '  Alice  ',
                password: 'super-secret',
            }, schema);
            expect(result.id).toBe('7d2e30c8-1df1-4d90-af44-5e5e9d5e7d11');
            expect(result.name).toBe('Alice');
            expect(typeof result.password).toBe('string');
            expect(result.password).not.toBe('super-secret');
            expect(result.password.startsWith('$2')).toBe(true);
        });
        it('accepts an `id` field with a UUID v5 (deterministic, name-based) — required by idempotent seeds', () => {
            const schema = [{ name: 'id', type: 'id', nullable: false }];
            const result = (0, sanitize_record_function_1.sanitizeRecord)(
            // Third group starts with 5 → UUID v5
            { id: '55d9bfb7-3d8c-5d30-ac4a-7063114865f3' }, schema);
            expect(result.id).toBe('55d9bfb7-3d8c-5d30-ac4a-7063114865f3');
        });
        it('rejects an `id` field that is not a valid UUID', () => {
            const schema = [{ name: 'id', type: 'id', nullable: false }];
            expect(() => (0, sanitize_record_function_1.sanitizeRecord)({ id: 'not-a-uuid' }, schema)).toThrow(common_1.BadRequestException);
        });
        it('does not mutate the input payload', () => {
            const schema = [{ name: 'name', type: 'varchar' }];
            const input = { name: '  x  ' };
            (0, sanitize_record_function_1.sanitizeRecord)(input, schema);
            expect(input).toEqual({ name: '  x  ' });
        });
    });
    describe('empty string on nullable fields — normalized to null before validation', () => {
        it('turns "" into null on a nullable varchar (a cleared form input must clear the column, not store "")', () => {
            const schema = [
                { name: 'code', type: 'varchar', nullable: true, maxLength: 64 },
            ];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ code: '' }, schema);
            expect(result.code).toBeNull();
        });
        it('turns "" into null on a nullable non-string type without a type error (the rule runs BEFORE validate)', () => {
            const schema = [
                { name: 'quantity', type: 'int', nullable: true },
                { name: 'isActive', type: 'boolean', nullable: true },
            ];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ quantity: '', isActive: '' }, schema);
            expect(result.quantity).toBeNull();
            expect(result.isActive).toBeNull();
        });
        it('applies the rule inside a nested relation payload', () => {
            const userSchema = [{ name: 'nickname', type: 'varchar', nullable: true }];
            const schema = [
                { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
            ];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ user: { nickname: '' } }, schema);
            expect(result.user.nickname).toBeNull();
        });
        it('leaves "" untouched on a field that is NOT nullable (rejecting it is the job of rules.minLength, not of this rule)', () => {
            const schema = [
                { name: 'name', type: 'varchar' },
                { name: 'label', type: 'varchar', nullable: false },
            ];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ name: '', label: '' }, schema);
            expect(result.name).toBe('');
            expect(result.label).toBe('');
        });
        it('does not touch whitespace-only strings: trim is the handler\'s job and "  " is not ""', () => {
            const schema = [{ name: 'code', type: 'varchar', nullable: true }];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ code: '  ' }, schema);
            expect(result.code).toBe('');
        });
    });
    describe('one-to-one relations', () => {
        const userSchema = [
            { name: 'name', type: 'varchar' },
            { name: 'password', type: 'password' },
        ];
        const accountSchema = [
            { name: 'email', type: 'varchar' },
            { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
        ];
        it('sanitizes fields inside the nested sub-object', () => {
            const result = (0, sanitize_record_function_1.sanitizeRecord)({
                email: '  root@example.com  ',
                user: { name: '  Bob  ', password: 'raw-password' },
            }, accountSchema);
            expect(result.email).toBe('root@example.com');
            const user = result.user;
            expect(user.name).toBe('Bob');
            expect(typeof user.password).toBe('string');
            expect(user.password).not.toBe('raw-password');
            expect(user.password.startsWith('$2')).toBe(true);
        });
    });
    describe('one-to-many relations', () => {
        const roleSchema = [{ name: 'name', type: 'varchar', rules: { minLength: 1 } }];
        const accountSchema = [
            { name: 'roles', type: 'relation', cardinality: 'many', target: () => roleSchema },
        ];
        it('sanitizes each element of the array', () => {
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ roles: [{ name: '  admin  ' }, { name: '  user  ' }] }, accountSchema);
            const roles = result.roles;
            expect(roles[0].name).toBe('admin');
            expect(roles[1].name).toBe('user');
        });
        it('handles an empty array without errors', () => {
            expect(() => (0, sanitize_record_function_1.sanitizeRecord)({ roles: [] }, accountSchema)).not.toThrow();
        });
    });
    describe('nested relation chains A → B → C', () => {
        const cSchema = [{ name: 'label', type: 'varchar' }];
        const bSchema = [
            { name: 'name', type: 'varchar' },
            { name: 'c', type: 'relation', cardinality: 'one', target: () => cSchema },
        ];
        const aSchema = [
            { name: 'title', type: 'varchar' },
            { name: 'b', type: 'relation', cardinality: 'one', target: () => bSchema },
        ];
        it('sanitizes all three levels', () => {
            const result = (0, sanitize_record_function_1.sanitizeRecord)({
                title: '  A  ',
                b: { name: '  B  ', c: { label: '  C  ' } },
            }, aSchema);
            expect(result.title).toBe('A');
            const b = result.b;
            expect(b.name).toBe('B');
            const c = b.c;
            expect(c.label).toBe('C');
        });
    });
    describe('absent and null relation keys', () => {
        const userSchema = [{ name: 'name', type: 'varchar' }];
        const accountSchema = [
            { name: 'email', type: 'varchar' },
            { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
        ];
        it('does nothing when the relation key is absent from the payload', () => {
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ email: 'x@y.z' }, accountSchema);
            expect(result).toEqual({ email: 'x@y.z' });
            expect('user' in result).toBe(false);
        });
        it('leaves null relation values untouched', () => {
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ email: 'x@y.z', user: null }, accountSchema);
            expect(result.user).toBeNull();
        });
    });
    describe('error accumulation and path-aware messages', () => {
        const userSchema = [
            {
                name: 'password',
                type: 'password',
                rules: { minLength: 8 },
            },
        ];
        const accountSchema = [
            { name: 'email', type: 'varchar' },
            { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
        ];
        it('builds dot-path for nested scalar errors', () => {
            expect.assertions(3);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ email: 'x@y.z', user: { password: 'short' } }, accountSchema);
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message).toHaveLength(1);
                expect(response.message[0]).toMatch(/^user\.password: /);
            }
        });
        it('includes array index in the path for many relations', () => {
            const roleSchema = [
                { name: 'name', type: 'varchar', rules: { minLength: 1 } },
            ];
            const schema = [
                { name: 'roles', type: 'relation', cardinality: 'many', target: () => roleSchema },
            ];
            expect.assertions(1);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ roles: [{ name: 'admin' }, { name: '' }] }, schema);
            }
            catch (error) {
                const response = error.getResponse();
                expect(response.message[0]).toMatch(/^roles\[1\]\.name: /);
            }
        });
        it('accumulates errors from multiple nesting levels into a single exception', () => {
            const schema = [
                { name: 'email', type: 'varchar', rules: { minLength: 50 } },
                { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
            ];
            expect.assertions(3);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ email: 'short', user: { password: 'tiny' } }, schema);
            }
            catch (error) {
                const response = error.getResponse();
                expect(response.message).toHaveLength(2);
                expect(response.message.some((m) => m.startsWith('email: '))).toBe(true);
                expect(response.message.some((m) => m.startsWith('user.password: '))).toBe(true);
            }
        });
    });
    describe('unregistered type — fail-fast as a server config error, not a client 400 (retire-encrypted-type-and-fail-fast-unknown-types)', () => {
        it('throws InternalServerErrorException (not BadRequestException) when a scalar field declares a type with no registered handler', () => {
            const schema = [{ name: 'secretValue', type: 'encrypted' }];
            expect.assertions(4);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ secretValue: 'plain-text' }, schema);
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.InternalServerErrorException);
                expect(error).not.toBeInstanceOf(common_1.BadRequestException);
                expect(error.message).toContain('secretValue');
                expect(error.message).toContain('encrypted');
            }
        });
        it('lists the registered type keys in the error message', () => {
            const schema = [{ name: 'x', type: 'encrypted' }];
            expect.assertions(1);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ x: 'v' }, schema);
            }
            catch (error) {
                expect(error.message).toContain('varchar');
            }
        });
        it('uses the dot-path as field name when the unregistered type is nested inside a relation', () => {
            const childSchema = [{ name: 'weird', type: 'nonsense' }];
            const parentSchema = [
                { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
            ];
            expect.assertions(1);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ child: { weird: 'x' } }, parentSchema);
            }
            catch (error) {
                expect(error.message).toMatch(/^child\.weird: /);
            }
        });
        it('throws even when the drifted field is ABSENT from the payload — the guard is not gated by presence', () => {
            // Before this fix, `if (!(field.name in result)) continue;` ran BEFORE the
            // handler lookup, so a field the caller never sends would never surface
            // its own type drift — the exact way `encrypted` went unnoticed for reads
            // that simply omitted it. The schema-coverage guard runs independently of
            // the payload, at the entry of sanitizeRecord.
            const schema = [
                { name: 'name', type: 'varchar' },
                { name: 'secretValue', type: 'encrypted' },
            ];
            expect(() => (0, sanitize_record_function_1.sanitizeRecord)({ name: 'Alice' }, schema)).toThrow(common_1.InternalServerErrorException);
        });
        it('does not throw for a relation entry, even though "relation" is not a key in typeHandlers', () => {
            const childSchema = [{ name: 'name', type: 'varchar' }];
            const schema = [
                { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
            ];
            expect(() => (0, sanitize_record_function_1.sanitizeRecord)({ child: { name: 'ok' } }, schema)).not.toThrow();
        });
    });
    describe('newly registered pass-through types (float, blob*) — vocabulary completeness', () => {
        it('validates and persists a float field verbatim (no sanitize transform)', () => {
            const schema = [{ name: 'ratio', type: 'float' }];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ ratio: 3.14 }, schema);
            expect(result.ratio).toBe(3.14);
        });
        it.each(['blob', 'blob.tiny', 'blob.medium', 'blob.long'])('validates and persists a "%s" field verbatim (no sanitize transform)', (type) => {
            const schema = [{ name: 'payload', type }];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ payload: 'raw-bytes-as-string' }, schema);
            expect(result.payload).toBe('raw-bytes-as-string');
        });
    });
    describe('structured errors (enforce-required-many-to-many-relationships, design.md D3)', () => {
        it('preserves a structured error from ArrayTypeHandler ALONGSIDE a plain string from another handler', () => {
            const schema = [
                {
                    name: 'roleIds',
                    type: 'array',
                    nullable: false,
                    rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' },
                },
                { name: 'name', type: 'varchar', rules: { minLength: 50 } },
            ];
            expect.assertions(4);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ roleIds: [], name: 'short' }, schema);
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message).toHaveLength(2);
                const structured = response.message.find((m) => typeof m === 'object');
                expect(structured?.translation).toBe('iam.error.userRolesRequired');
                const plain = response.message.find((m) => typeof m === 'string');
                expect(plain).toMatch(/^name: /);
            }
        });
        it('does not throw when the required array satisfies minLength', () => {
            const schema = [
                {
                    name: 'roleIds',
                    type: 'array',
                    nullable: false,
                    rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' },
                },
            ];
            expect(() => (0, sanitize_record_function_1.sanitizeRecord)({ roleIds: ['role-1'] }, schema)).not.toThrow();
        });
    });
    describe('array element null validation reaches the root BadRequestException (reject-null-elements-in-array-columns)', () => {
        it('accumulates a null-element rejection into the existing errorSink — no new exception path', () => {
            const schema = [{ name: 'dTenants', type: 'array', nullable: false }];
            expect.assertions(3);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ dTenants: ['a', null] }, schema);
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message).toHaveLength(1);
                expect(response.message[0]).toMatch(/^dTenants\[1\]: /);
            }
        });
    });
    describe('bidirectional thunk targets', () => {
        // A references B, B references A. Thunks break the module-level import cycle.
        const aSchema = [
            { name: 'name', type: 'varchar' },
            { name: 'b', type: 'relation', cardinality: 'one', target: () => bSchema },
        ];
        const bSchema = [
            { name: 'title', type: 'varchar' },
            { name: 'a', type: 'relation', cardinality: 'one', target: () => aSchema },
        ];
        it('does not loop because the bidirectional key is not repeated in the payload', () => {
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ name: '  A  ', b: { title: '  B  ' } }, aSchema);
            expect(result.name).toBe('A');
            expect(result.b.title).toBe('B');
        });
    });
    describe('secret type — verbatim persistence (no sanitize transform)', () => {
        it('persists a secret value unchanged, unlike password which hashes it', () => {
            const schema = [
                { name: 'twoFactorAuthenticationSecret', type: 'secret', maxLength: 255 },
                { name: 'password', type: 'password' },
            ];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({
                twoFactorAuthenticationSecret: '  JBSWY3DPEHPK3PXP  ',
                password: 'super-secret',
            }, schema);
            // verbatim: the secret is byte-identical to the input
            expect(result.twoFactorAuthenticationSecret).toBe('  JBSWY3DPEHPK3PXP  ');
            // contrast: password IS transformed (bcrypt hash)
            expect(result.password).not.toBe('super-secret');
        });
        it('sanitizes a secret verbatim inside a nested relation too', () => {
            const userSchema = [{ name: 'rememberToken', type: 'secret', maxLength: 255 }];
            const accountSchema = [
                { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
            ];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ user: { rememberToken: 'RAW-TOKEN-VALUE' } }, accountSchema);
            const user = result.user;
            expect(user.rememberToken).toBe('RAW-TOKEN-VALUE');
        });
        it('still validates a secret (maxLength) even without a sanitize transform', () => {
            const schema = [{ name: 'secret', type: 'secret', maxLength: 4 }];
            expect(() => (0, sanitize_record_function_1.sanitizeRecord)({ secret: 'too-long-value' }, schema)).toThrow(common_1.BadRequestException);
        });
    });
    describe('readonly entries (non-editable-field-codegen)', () => {
        const statusSchema = [
            { name: 'name', type: 'varchar' },
            {
                name: 'status',
                type: 'enum',
                nullable: false,
                enumOptions: ['PENDING', 'DONE'],
                readonly: true,
            },
        ];
        it('rejects the write when the readonly key is PRESENT in the payload', () => {
            expect.assertions(3);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ name: 'x', status: 'DONE' }, statusSchema);
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message).toHaveLength(1);
                expect(response.message[0]).toMatch(/^status: /);
            }
        });
        it('changes nothing when the readonly key is ABSENT from the payload (regression guard: absence must stay silent)', () => {
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ name: 'x' }, statusSchema);
            expect(result).toEqual({ name: 'x' });
            expect('status' in result).toBe(false);
        });
        it('runs the readonly rejection INSTEAD OF handler.validate — a readonly field with an otherwise-invalid value produces the readonly error, not a type error', () => {
            const validateSpy = jest.spyOn(type_handler_mapper_1.typeHandlers.enum, 'validate');
            expect.assertions(3);
            try {
                // 'CANCELLED' is not in enumOptions, so handler.validate would ALSO
                // reject this value — the readonly branch must win and validate must
                // never run.
                (0, sanitize_record_function_1.sanitizeRecord)({ name: 'x', status: 'CANCELLED' }, statusSchema);
            }
            catch (error) {
                const response = error.getResponse();
                expect(response.message).toHaveLength(1);
                expect(response.message[0]).toMatch(/^status: /);
                expect(validateSpy).not.toHaveBeenCalled();
            }
            validateSpy.mockRestore();
        });
        it('reports the nested dot-path, including the array index, for a readonly field inside a many relation', () => {
            const positionSchema = [
                { name: 'name', type: 'varchar' },
                { name: 'status', type: 'enum', nullable: false, enumOptions: ['DONE'], readonly: true },
            ];
            const headerSchema = [
                { name: 'positions', type: 'relation', cardinality: 'many', target: () => positionSchema },
            ];
            expect.assertions(2);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({
                    positions: [{ name: 'a' }, { name: 'b', status: 'DONE' }],
                }, headerSchema);
            }
            catch (error) {
                const response = error.getResponse();
                expect(response.message).toHaveLength(1);
                expect(response.message[0]).toMatch(/^positions\[1\]\.status: /);
            }
        });
        it('leaves an unknown key (absent from the schema) untouched — mass assignment is deliberately NOT closed here', () => {
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ name: 'x', bogusField: 'v' }, statusSchema);
            expect(result.bogusField).toBe('v');
        });
    });
    describe('effective readOnly value: canonical vs deprecated alias (add-create-only-property-semantics)', () => {
        it('rejects the write when only the CANONICAL readOnly key is declared', () => {
            const schema = [
                { name: 'name', type: 'varchar' },
                {
                    name: 'status',
                    type: 'enum',
                    nullable: false,
                    enumOptions: ['PENDING', 'DONE'],
                    readOnly: true,
                },
            ];
            expect.assertions(2);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ name: 'x', status: 'DONE' }, schema);
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message[0]).toMatch(/^status: /);
            }
        });
        it('rejects the write IDENTICALLY when only the DEPRECATED readonly alias is declared', () => {
            const schema = [
                { name: 'name', type: 'varchar' },
                {
                    name: 'status',
                    type: 'enum',
                    nullable: false,
                    enumOptions: ['PENDING', 'DONE'],
                    readonly: true,
                },
            ];
            expect.assertions(2);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ name: 'x', status: 'DONE' }, schema);
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message[0]).toMatch(/^status: /);
            }
        });
    });
    describe('deduplicated deprecation warning for the readonly alias (add-create-only-property-semantics)', () => {
        let warnSpy;
        beforeEach(() => {
            warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
        });
        afterEach(() => {
            warnSpy.mockRestore();
        });
        it('emits exactly ONE warning across many consecutive writes to the same field path', () => {
            const schema = [
                {
                    name: 'legacyStatus',
                    type: 'enum',
                    nullable: false,
                    enumOptions: ['DONE'],
                    readonly: true,
                },
            ];
            for (let i = 0; i < 5; i++) {
                try {
                    (0, sanitize_record_function_1.sanitizeRecord)({ legacyStatus: 'DONE' }, schema);
                }
                catch {
                    // rejection is expected on every call; only the warning count matters here
                }
            }
            const deprecationWarnings = warnSpy.mock.calls.filter(([message]) => String(message).includes('legacyStatus'));
            expect(deprecationWarnings).toHaveLength(1);
        });
        // Own field name, not reused from an earlier describe block: `status` is
        // already pushed into the module-level `deprecatedAliasWarned` Set by the
        // "readonly entries" block above (line ~495), which would dedup-swallow a
        // real regression here and let this assertion pass for the wrong reason
        // — same rationale as the sibling block at :670-673.
        it('emits no warning at all when the canonical readOnly key is used', () => {
            const schema = [
                {
                    name: 'canonicalOnlyStatus',
                    type: 'enum',
                    nullable: false,
                    enumOptions: ['DONE'],
                    readOnly: true,
                },
            ];
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ canonicalOnlyStatus: 'DONE' }, schema);
            }
            catch {
                // rejection expected; only the absence of a warning matters here
            }
            expect(warnSpy).not.toHaveBeenCalled();
        });
    });
    describe('both spellings declared on one entry (add-create-only-property-semantics, M1)', () => {
        let warnSpy;
        beforeEach(() => {
            warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
        });
        afterEach(() => {
            warnSpy.mockRestore();
        });
        // Each test uses its OWN field name: `warnBothSpellingsDeclaredOnce`
        // dedupes per field path in a module-level Set that persists for the
        // whole test-file run, so a shared name would let an earlier test's
        // warning silently suppress a later test's assertion.
        it('fails CLOSED on disagreement — readOnly: false + readonly: true rejects the write', () => {
            const schema = [
                { name: 'legacyBothA', type: 'varchar', readOnly: false, readonly: true },
            ];
            // Picking the canonical `field.readOnly ?? field.readonly` value
            // unconditionally would silently accept this write — a `readOnly:
            // false` + `readonly: true` entry would lose its write guard with only
            // a `console.warn` (routinely swallowed in production) as the sole
            // signal. The stricter value wins instead.
            expect(() => (0, sanitize_record_function_1.sanitizeRecord)({ legacyBothA: 'value' }, schema)).toThrow(common_1.BadRequestException);
        });
        it('the stricter value wins the other way too — readOnly: true beats readonly: false, so the write is rejected', () => {
            const schema = [
                { name: 'legacyBothB', type: 'varchar', readOnly: true, readonly: false },
            ];
            expect(() => (0, sanitize_record_function_1.sanitizeRecord)({ legacyBothB: 'value' }, schema)).toThrow(common_1.BadRequestException);
        });
        it('both spellings agreeing on false still accepts the write (not every co-declaration is a conflict)', () => {
            const schema = [
                { name: 'legacyBothAgree', type: 'varchar', readOnly: false, readonly: false },
            ];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ legacyBothAgree: 'value' }, schema);
            expect(result.legacyBothAgree).toBe('value');
        });
        it('emits exactly ONE "both spellings declared" warning across many consecutive writes, naming the field and the winning (stricter) value', () => {
            const schema = [
                { name: 'legacyBothC', type: 'varchar', readOnly: false, readonly: true },
            ];
            for (let i = 0; i < 5; i++) {
                // The write is rejected on every call now (fails closed) — only the
                // warning's dedup behavior is under test here.
                expect(() => (0, sanitize_record_function_1.sanitizeRecord)({ legacyBothC: 'value' }, schema)).toThrow(common_1.BadRequestException);
            }
            const bothSpellingsWarnings = warnSpy.mock.calls.filter(([message]) => String(message).includes('legacyBothC'));
            expect(bothSpellingsWarnings).toHaveLength(1);
            const [message] = bothSpellingsWarnings[0];
            expect(message).toMatch(/both/i);
            expect(message).toContain('readOnly');
            expect(message).toContain('true');
        });
        it('emits exactly the "both spellings" warning and never the "deprecated alias" warning too, for the same field', () => {
            // The previous version of this test asserted the ABSENCE of one
            // particular substring ("Regenerate this") — trivially true for this
            // fixture regardless of the source's control flow, since
            // `usesDeprecatedAlias` requires `readOnly === undefined`, which a
            // `readOnly: false` fixture can never satisfy: no implementation
            // (buggy or not) could make that assertion fail on this input.
            // Asserting the exact WARNING COUNT for this field path is falsifiable
            // against a real regression: if the `if`/`else if` guarding the two
            // warning functions were ever split into two independent `if`s, both
            // would fire and this count would go to 2.
            const schema = [
                { name: 'legacyBothD', type: 'varchar', readOnly: false, readonly: true },
            ];
            expect(() => (0, sanitize_record_function_1.sanitizeRecord)({ legacyBothD: 'value' }, schema)).toThrow(common_1.BadRequestException);
            const warningsForField = warnSpy.mock.calls.filter(([message]) => String(message).includes('legacyBothD'));
            expect(warningsForField).toHaveLength(1);
        });
    });
    describe('operation-aware createOnly gate (add-create-only-property-semantics)', () => {
        const codeSchema = [
            { name: 'name', type: 'varchar' },
            { name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true },
        ];
        it('rejects a createOnly key present in an UPDATE payload, naming the field', () => {
            expect.assertions(3);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ name: 'x', code: 'C-2' }, codeSchema, undefined, '', [], 'update');
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message).toHaveLength(1);
                expect(response.message[0]).toMatch(/^code: /);
            }
        });
        it('accepts a createOnly key on a CREATE payload and keeps it in the result', () => {
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ name: 'x', code: 'C-2' }, codeSchema, undefined, '', [], 'create');
            expect(result.code).toBe('C-2');
        });
        it('accepts a createOnly key when the operation is OMITTED (defaults to create)', () => {
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ name: 'x', code: 'C-2' }, codeSchema);
            expect(result.code).toBe('C-2');
        });
        it('reports the nested dot-path with array index for a createOnly field inside a many relation, under an update operation', () => {
            const positionSchema = [
                { name: 'name', type: 'varchar' },
                { name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true },
            ];
            const headerSchema = [
                { name: 'positions', type: 'relation', cardinality: 'many', target: () => positionSchema },
            ];
            expect.assertions(2);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ positions: [{ name: 'a' }, { name: 'b', code: 'C-9' }] }, headerSchema, undefined, '', [], 'update');
            }
            catch (error) {
                const response = error.getResponse();
                expect(response.message).toHaveLength(1);
                expect(response.message[0]).toMatch(/^positions\[1\]\.code: /);
            }
        });
        it('runs the createOnly rejection INSTEAD OF handler.validate on an update — an out-of-enumOptions value surfaces the createOnly error, not a type error', () => {
            const enumCodeSchema = [
                {
                    name: 'kind',
                    type: 'enum',
                    nullable: false,
                    enumOptions: ['A', 'B'],
                    createOnly: true,
                },
            ];
            const validateSpy = jest.spyOn(type_handler_mapper_1.typeHandlers.enum, 'validate');
            expect.assertions(2);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ kind: 'NOT-AN-OPTION' }, enumCodeSchema, undefined, '', [], 'update');
            }
            catch (error) {
                const response = error.getResponse();
                expect(response.message[0]).toMatch(/^kind: /);
                expect(validateSpy).not.toHaveBeenCalled();
            }
            validateSpy.mockRestore();
        });
    });
    describe('readOnly + createOnly conflict on the same entry (add-create-only-property-semantics, P1)', () => {
        let warnSpy;
        beforeEach(() => {
            warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
        });
        afterEach(() => {
            warnSpy.mockRestore();
        });
        it('the stricter readOnly rule wins on a CREATE — an operation where createOnly alone would have accepted the key — rejecting with a 400 and warning once', () => {
            const schema = [
                { name: 'code', type: 'varchar', maxLength: 36, readOnly: true, createOnly: true },
            ];
            expect.assertions(4);
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({ code: 'C-1' }, schema, undefined, '', [], 'create');
            }
            catch (error) {
                expect(error).toBeInstanceOf(common_1.BadRequestException);
                const response = error.getResponse();
                expect(response.message).toHaveLength(1);
                expect(response.message[0]).toMatch(/^code: /);
            }
            const conflictWarnings = warnSpy.mock.calls.filter(([message]) => String(message).includes('code'));
            expect(conflictWarnings).toHaveLength(1);
        });
    });
    describe('warning dedup keys by SCHEMA path, not by array occurrence (add-create-only-property-semantics, W1)', () => {
        let warnSpy;
        beforeEach(() => {
            warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
        });
        afterEach(() => {
            warnSpy.mockRestore();
        });
        // `sanitizeRecord` builds the recursion path as `${fieldPath}[${index}]`
        // (see the `field.cardinality === 'many'` branch) — a dedup Set keyed by
        // that raw path would treat each array item as a DIFFERENT field, so a
        // single write carrying N items would emit N identical warnings instead
        // of one, growing the module-level Set by N entries with every request.
        it('emits exactly ONE deprecation warning for N items of a cardinality: many relation, not one per array index', () => {
            const positionSchema = [
                { name: 'name', type: 'varchar' },
                {
                    name: 'legacyManyStatus',
                    type: 'enum',
                    nullable: false,
                    enumOptions: ['DONE'],
                    readonly: true,
                },
            ];
            const headerSchema = [
                { name: 'positions', type: 'relation', cardinality: 'many', target: () => positionSchema },
            ];
            try {
                (0, sanitize_record_function_1.sanitizeRecord)({
                    positions: [
                        { name: 'a', legacyManyStatus: 'DONE' },
                        { name: 'b', legacyManyStatus: 'DONE' },
                        { name: 'c', legacyManyStatus: 'DONE' },
                    ],
                }, headerSchema);
            }
            catch {
                // rejection is expected for every item (the readonly key is present
                // on all three); only the warning count matters here
            }
            const deprecationWarnings = warnSpy.mock.calls.filter(([message]) => String(message).includes('legacyManyStatus'));
            expect(deprecationWarnings).toHaveLength(1);
        });
    });
    describe('timezone propagation to nested levels', () => {
        const TIMEZONE_PROBE_KEY = '__test_timezone_probe__';
        const probe = {
            sanitize(value, options) {
                return { value, timezone: options?.timezone, fieldName: options?.fieldName };
            },
        };
        beforeAll(() => {
            type_handler_mapper_1.typeHandlers[TIMEZONE_PROBE_KEY] = probe;
        });
        afterAll(() => {
            delete type_handler_mapper_1.typeHandlers[TIMEZONE_PROBE_KEY];
        });
        it('propagates the timezone unchanged into nested handler options', () => {
            const innerSchema = [{ name: 'ts', type: TIMEZONE_PROBE_KEY }];
            const outerSchema = [
                { name: 'inner', type: 'relation', cardinality: 'one', target: () => innerSchema },
            ];
            const result = (0, sanitize_record_function_1.sanitizeRecord)({ inner: { ts: 'raw' } }, outerSchema, 'America/Mexico_City');
            const inner = result.inner;
            expect(inner.ts.timezone).toBe('America/Mexico_City');
            expect(inner.ts.fieldName).toBe('inner.ts');
        });
    });
});
//# sourceMappingURL=sanitize-record.function.spec.js.map