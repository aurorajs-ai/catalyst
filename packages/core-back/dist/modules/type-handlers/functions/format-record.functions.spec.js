"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const type_handler_mapper_1 = require("../shared/type-handler.mapper");
const format_record_functions_1 = require("./format-record.functions");
describe('formatRecord', () => {
    describe('baseline (scalar-only schemas)', () => {
        it('masks password and leaves a timestamp untouched even when a timezone is given', () => {
            const schema = [
                { name: 'id', type: 'id' },
                { name: 'password', type: 'password' },
                { name: 'createdAt', type: 'timestamp' },
            ];
            const result = (0, format_record_functions_1.formatRecord)({
                id: '7d2e30c8-1df1-4d90-af44-5e5e9d5e7d11',
                password: '$2b$10$hashedhashedhashedhashed',
                createdAt: '2026-04-05T12:00:00.000Z',
            }, schema, 'America/Mexico_City');
            expect(result.id).toBe('7d2e30c8-1df1-4d90-af44-5e5e9d5e7d11');
            expect(result.password).toBeUndefined();
            // The server applies NO timezone to a date field: byte-identical to input.
            expect(result.createdAt).toBe('2026-04-05T12:00:00.000Z');
        });
    });
    describe('one-to-one relations', () => {
        const userSchema = [
            { name: 'id', type: 'id' },
            { name: 'password', type: 'password' },
        ];
        const accountSchema = [
            { name: 'id', type: 'id' },
            { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
        ];
        it('masks nested password via recursion', () => {
            const result = (0, format_record_functions_1.formatRecord)({
                id: 'a1',
                user: { id: 'u1', password: '$2b$10$hashhash' },
            }, accountSchema);
            const user = result.user;
            expect(user.id).toBe('u1');
            expect(user.password).toBeUndefined();
        });
    });
    describe('one-to-many relations', () => {
        const userSchema = [{ name: 'password', type: 'password' }];
        const tenantSchema = [
            { name: 'users', type: 'relation', cardinality: 'many', target: () => userSchema },
        ];
        it('masks password in every array element', () => {
            const result = (0, format_record_functions_1.formatRecord)({
                users: [{ password: '$2b$10$a' }, { password: '$2b$10$b' }, { password: '$2b$10$c' }],
            }, tenantSchema);
            const users = result.users;
            expect(users).toHaveLength(3);
            users.forEach((u) => expect(u.password).toBeUndefined());
        });
    });
    describe('nested relation chains A → B (→ C)', () => {
        const cSchema = [{ name: 'password', type: 'password' }];
        const bSchema = [
            { name: 'name', type: 'varchar' },
            { name: 'c', type: 'relation', cardinality: 'one', target: () => cSchema },
        ];
        const aSchema = [
            { name: 'b', type: 'relation', cardinality: 'one', target: () => bSchema },
        ];
        it('formats the third level through the recursion chain', () => {
            const result = (0, format_record_functions_1.formatRecord)({
                b: { name: 'B', c: { password: '$2b$10$x' } },
            }, aSchema);
            const b = result.b;
            const c = b.c;
            expect(c.password).toBeUndefined();
        });
    });
    describe('absent and null relation keys', () => {
        const userSchema = [{ name: 'password', type: 'password' }];
        const accountSchema = [
            { name: 'id', type: 'id' },
            { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
        ];
        it('does not fail when the relation key is absent', () => {
            const result = (0, format_record_functions_1.formatRecord)({ id: 'a1' }, accountSchema);
            expect(result).toEqual({ id: 'a1' });
            expect('user' in result).toBe(false);
        });
        it('preserves null on a nullable relation', () => {
            const result = (0, format_record_functions_1.formatRecord)({ id: 'a1', user: null }, accountSchema);
            expect(result.user).toBeNull();
        });
    });
    describe('timestamps are left untouched at every nesting level', () => {
        const childSchema = [{ name: 'createdAt', type: 'timestamp' }];
        const parentSchema = [
            { name: 'createdAt', type: 'timestamp' },
            { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
        ];
        it('applies no timezone at either level', () => {
            const result = (0, format_record_functions_1.formatRecord)({
                createdAt: '2026-04-05T12:00:00.000Z',
                child: { createdAt: '2026-04-05T12:00:00.000Z' },
            }, parentSchema, 'America/Mexico_City');
            // Asserting equality alone would pass even if BOTH levels were shifted —
            // pin the literal input instead.
            expect(result.createdAt).toBe('2026-04-05T12:00:00.000Z');
            expect(result.child.createdAt).toBe('2026-04-05T12:00:00.000Z');
        });
    });
    describe('coexistence of scalar FK and loaded relation', () => {
        const clientSchema = [
            { name: 'id', type: 'id' },
            { name: 'password', type: 'password' },
        ];
        const accountSchema = [
            { name: 'clientId', type: 'id' },
            { name: 'client', type: 'relation', cardinality: 'one', target: () => clientSchema },
        ];
        it('processes both entries — clientId stays, client recurses', () => {
            const result = (0, format_record_functions_1.formatRecord)({
                clientId: 'c-1',
                client: { id: 'c-1', password: '$2b$10$x' },
            }, accountSchema);
            expect(result.clientId).toBe('c-1');
            const client = result.client;
            expect(client.id).toBe('c-1');
            expect(client.password).toBeUndefined();
        });
    });
    describe('secret type — masked on read, verbatim on write (contrast with sanitizeRecord)', () => {
        it('masks a flat secret field, mirroring password', () => {
            const schema = [
                { name: 'id', type: 'id' },
                { name: 'twoFactorAuthenticationSecret', type: 'secret' },
            ];
            const result = (0, format_record_functions_1.formatRecord)({ id: 'u1', twoFactorAuthenticationSecret: 'JBSWY3DPEHPK3PXP' }, schema);
            expect(result.id).toBe('u1');
            expect(result.twoFactorAuthenticationSecret).toBeUndefined();
        });
        it('masks a nested secret via relation recursion (e.g. account.user)', () => {
            const userSchema = [
                { name: 'id', type: 'id' },
                { name: 'rememberToken', type: 'secret' },
            ];
            const accountSchema = [
                { name: 'id', type: 'id' },
                { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
            ];
            const result = (0, format_record_functions_1.formatRecord)({ id: 'a1', user: { id: 'u1', rememberToken: 'RAW-TOKEN-VALUE' } }, accountSchema);
            const user = result.user;
            expect(user.id).toBe('u1');
            expect(user.rememberToken).toBeUndefined();
        });
    });
    describe('unregistered type — fail-fast as a server config error (retire-encrypted-type-and-fail-fast-unknown-types)', () => {
        it('throws InternalServerErrorException when a scalar field declares a type with no registered handler', () => {
            const schema = [{ name: 'secretValue', type: 'encrypted' }];
            expect(() => (0, format_record_functions_1.formatRecord)({ secretValue: 'plain-text' }, schema)).toThrow(common_1.InternalServerErrorException);
            expect(() => (0, format_record_functions_1.formatRecord)({ secretValue: 'plain-text' }, schema)).toThrow(/secretValue/);
            expect(() => (0, format_record_functions_1.formatRecord)({ secretValue: 'plain-text' }, schema)).toThrow(/encrypted/);
        });
        it('lists the registered type keys in the error message', () => {
            const schema = [{ name: 'x', type: 'encrypted' }];
            expect(() => (0, format_record_functions_1.formatRecord)({ x: 'v' }, schema)).toThrow(/varchar/);
        });
        it('throws even when the drifted field is ABSENT from the record — the guard is not gated by presence', () => {
            const schema = [
                { name: 'id', type: 'id' },
                { name: 'secretValue', type: 'encrypted' },
            ];
            expect(() => (0, format_record_functions_1.formatRecord)({ id: 'u1' }, schema)).toThrow(common_1.InternalServerErrorException);
        });
        it('does not throw for a handler that exists but defines no `format` (e.g. varchar) — legitimate skip', () => {
            const schema = [{ name: 'name', type: 'varchar' }];
            const result = (0, format_record_functions_1.formatRecord)({ name: 'Alice' }, schema);
            expect(result.name).toBe('Alice');
        });
        it('does not throw for a relation entry, even though "relation" is not a key in typeHandlers', () => {
            const childSchema = [{ name: 'name', type: 'varchar' }];
            const schema = [
                { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
            ];
            expect(() => (0, format_record_functions_1.formatRecord)({ child: { name: 'ok' } }, schema)).not.toThrow();
        });
        it('names the field with its dot-path when the unregistered type is nested inside a relation', () => {
            const childSchema = [{ name: 'weird', type: 'nonsense' }];
            const parentSchema = [
                { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
            ];
            expect(() => (0, format_record_functions_1.formatRecord)({ child: { weird: 'x' } }, parentSchema)).toThrow(/^child\.weird: /);
        });
        // NOTE: a many-cardinality relation's unregistered-type error is reported
        // WITHOUT an array index (e.g. "roles.weird", not "roles[0].weird"). The
        // coverage guard (assertSchemaCoverage) walks the SCHEMA DECLARATION, not
        // any runtime record — there is no "index" until an actual array exists,
        // and the guard runs once per distinct target schema regardless of how
        // many items a given record would eventually carry. See the fieldName
        // propagation block below for the array-index behaviour that DOES depend
        // on the runtime record (options.fieldName passed to a REGISTERED
        // handler's `format()`).
    });
    describe('readonly entries are ignored on the read path (non-editable-field-codegen)', () => {
        it('formats and returns a readonly field exactly as it would without the flag — no error, no masking', () => {
            const schema = [
                { name: 'id', type: 'id' },
                {
                    name: 'status',
                    type: 'enum',
                    nullable: false,
                    enumOptions: ['PENDING', 'DONE'],
                    readonly: true,
                },
            ];
            const result = (0, format_record_functions_1.formatRecord)({ id: 'a1', status: 'PENDING' }, schema);
            expect(result.status).toBe('PENDING');
        });
    });
    describe('fieldName dot-path propagation into handler.format() (retire-encrypted-type-and-fail-fast-unknown-types, finding: dot-path in format)', () => {
        const FIELD_NAME_PROBE_KEY = '__test_field_name_probe__';
        let capturedFieldNames;
        const probe = {
            format(value, options) {
                capturedFieldNames.push(options?.fieldName);
                return value;
            },
        };
        beforeEach(() => {
            capturedFieldNames = [];
            type_handler_mapper_1.typeHandlers[FIELD_NAME_PROBE_KEY] = probe;
        });
        afterEach(() => {
            delete type_handler_mapper_1.typeHandlers[FIELD_NAME_PROBE_KEY];
        });
        it('passes the plain field name at the root (no prefix)', () => {
            const schema = [{ name: 'ts', type: FIELD_NAME_PROBE_KEY }];
            (0, format_record_functions_1.formatRecord)({ ts: 'raw' }, schema);
            expect(capturedFieldNames).toEqual(['ts']);
        });
        it('passes the dot-path (no index) through a one-cardinality relation', () => {
            const childSchema = [{ name: 'ts', type: FIELD_NAME_PROBE_KEY }];
            const parentSchema = [
                { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
            ];
            (0, format_record_functions_1.formatRecord)({ child: { ts: 'raw' } }, parentSchema);
            expect(capturedFieldNames).toEqual(['child.ts']);
        });
        it('includes the array index in the dot-path through a many-cardinality relation', () => {
            const roleSchema = [{ name: 'ts', type: FIELD_NAME_PROBE_KEY }];
            const schema = [
                { name: 'roles', type: 'relation', cardinality: 'many', target: () => roleSchema },
            ];
            (0, format_record_functions_1.formatRecord)({ roles: [{ ts: 'a' }, { ts: 'b' }] }, schema);
            expect(capturedFieldNames).toEqual(['roles[0].ts', 'roles[1].ts']);
        });
    });
    describe('newly registered pass-through types (float, blob*) — vocabulary completeness', () => {
        it('formats a float field verbatim (no format transform)', () => {
            const schema = [{ name: 'ratio', type: 'float' }];
            const result = (0, format_record_functions_1.formatRecord)({ ratio: 3.14 }, schema);
            expect(result.ratio).toBe(3.14);
        });
        it.each(['blob', 'blob.tiny', 'blob.medium', 'blob.long'])('formats a "%s" field verbatim (no format transform)', (type) => {
            const schema = [{ name: 'payload', type }];
            const result = (0, format_record_functions_1.formatRecord)({ payload: 'raw-bytes-as-string' }, schema);
            expect(result.payload).toBe('raw-bytes-as-string');
        });
    });
    describe('root-level array and pagination inputs (simulated via @Format)', () => {
        // The @Format decorator dispatches to formatRecord per element for arrays and
        // pagination rows. The recursion is inside formatRecord, so validating per-record
        // behaviour here is sufficient — the decorator wiring is covered in its own test.
        const userSchema = [{ name: 'password', type: 'password' }];
        const accountSchema = [
            { name: 'id', type: 'id' },
            { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
        ];
        it('applies recursion independently to each element of an array of records', () => {
            const records = [
                { id: 'a1', user: { password: '$2b$10$x' } },
                { id: 'a2', user: { password: '$2b$10$y' } },
            ];
            const formatted = records.map((r) => (0, format_record_functions_1.formatRecord)(r, accountSchema));
            expect(formatted[0].user.password).toBeUndefined();
            expect(formatted[1].user.password).toBeUndefined();
        });
        it('applies recursion to every row of a pagination payload', () => {
            const pagination = {
                total: 2,
                count: 2,
                rows: [
                    { id: 'a1', user: { password: '$2b$10$x' } },
                    { id: 'a2', user: { password: '$2b$10$y' } },
                ],
            };
            const formattedRows = pagination.rows.map((r) => (0, format_record_functions_1.formatRecord)(r, accountSchema));
            formattedRows.forEach((row) => expect(row.user.password).toBeUndefined());
        });
    });
    describe('readOnly / createOnly flags do not affect the read direction (add-create-only-property-semantics)', () => {
        it('formats a readOnly entry exactly like the same entry without the flag', () => {
            const schema = [
                {
                    name: 'status',
                    type: 'enum',
                    nullable: false,
                    enumOptions: ['PENDING', 'DONE'],
                    readOnly: true,
                },
            ];
            const plainSchema = [
                { name: 'status', type: 'enum', nullable: false, enumOptions: ['PENDING', 'DONE'] },
            ];
            const withFlag = (0, format_record_functions_1.formatRecord)({ status: 'DONE' }, schema);
            const withoutFlag = (0, format_record_functions_1.formatRecord)({ status: 'DONE' }, plainSchema);
            expect(withFlag).toEqual(withoutFlag);
        });
        it('formats a createOnly entry exactly like the same entry without the flag', () => {
            const schema = [
                { name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true },
            ];
            const plainSchema = [
                { name: 'code', type: 'varchar', maxLength: 36, nullable: false },
            ];
            const withFlag = (0, format_record_functions_1.formatRecord)({ code: 'C-1' }, schema);
            const withoutFlag = (0, format_record_functions_1.formatRecord)({ code: 'C-1' }, plainSchema);
            expect(withFlag).toEqual(withoutFlag);
        });
    });
});
//# sourceMappingURL=format-record.functions.spec.js.map