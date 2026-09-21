import { InternalServerErrorException } from '@nestjs/common';
import { typeHandlers } from '../shared/type-handler.mapper.js';
import { FieldSchema, TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';
import { formatRecord } from './format-record.functions.js';

describe('formatRecord', () => {
  describe('baseline (scalar-only schemas)', () => {
    it('masks password and leaves a timestamp untouched even when a timezone is given', () => {
      const schema: FieldSchema[] = [
        { name: 'id', type: 'id' },
        { name: 'password', type: 'password' },
        { name: 'createdAt', type: 'timestamp' },
      ];

      const result = formatRecord(
        {
          id: '7d2e30c8-1df1-4d90-af44-5e5e9d5e7d11',
          password: '$2b$10$hashedhashedhashedhashed',
          createdAt: '2026-04-05T12:00:00.000Z',
        },
        schema,
        'America/Mexico_City',
      );

      expect(result.id).toBe('7d2e30c8-1df1-4d90-af44-5e5e9d5e7d11');
      expect(result.password).toBeUndefined();
      // The server applies NO timezone to a date field: byte-identical to input.
      expect(result.createdAt).toBe('2026-04-05T12:00:00.000Z');
    });
  });

  describe('one-to-one relations', () => {
    const userSchema: FieldSchema[] = [
      { name: 'id', type: 'id' },
      { name: 'password', type: 'password' },
    ];
    const accountSchema: FieldSchema[] = [
      { name: 'id', type: 'id' },
      { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
    ];

    it('masks nested password via recursion', () => {
      const result = formatRecord(
        {
          id: 'a1',
          user: { id: 'u1', password: '$2b$10$hashhash' },
        },
        accountSchema,
      );

      const user = result.user as Record<string, unknown>;
      expect(user.id).toBe('u1');
      expect(user.password).toBeUndefined();
    });
  });

  describe('one-to-many relations', () => {
    const userSchema: FieldSchema[] = [{ name: 'password', type: 'password' }];
    const tenantSchema: FieldSchema[] = [
      { name: 'users', type: 'relation', cardinality: 'many', target: () => userSchema },
    ];

    it('masks password in every array element', () => {
      const result = formatRecord(
        {
          users: [{ password: '$2b$10$a' }, { password: '$2b$10$b' }, { password: '$2b$10$c' }],
        },
        tenantSchema,
      );

      const users = result.users as Record<string, unknown>[];
      expect(users).toHaveLength(3);
      users.forEach((u) => expect(u.password).toBeUndefined());
    });
  });

  describe('nested relation chains A → B (→ C)', () => {
    const cSchema: FieldSchema[] = [{ name: 'password', type: 'password' }];
    const bSchema: FieldSchema[] = [
      { name: 'name', type: 'varchar' },
      { name: 'c', type: 'relation', cardinality: 'one', target: () => cSchema },
    ];
    const aSchema: FieldSchema[] = [
      { name: 'b', type: 'relation', cardinality: 'one', target: () => bSchema },
    ];

    it('formats the third level through the recursion chain', () => {
      const result = formatRecord(
        {
          b: { name: 'B', c: { password: '$2b$10$x' } },
        },
        aSchema,
      );

      const b = result.b as Record<string, unknown>;
      const c = b.c as Record<string, unknown>;
      expect(c.password).toBeUndefined();
    });
  });

  describe('absent and null relation keys', () => {
    const userSchema: FieldSchema[] = [{ name: 'password', type: 'password' }];
    const accountSchema: FieldSchema[] = [
      { name: 'id', type: 'id' },
      { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
    ];

    it('does not fail when the relation key is absent', () => {
      const result = formatRecord({ id: 'a1' }, accountSchema);

      expect(result).toEqual({ id: 'a1' });
      expect('user' in result).toBe(false);
    });

    it('preserves null on a nullable relation', () => {
      const result = formatRecord({ id: 'a1', user: null }, accountSchema);

      expect(result.user).toBeNull();
    });
  });

  describe('timestamps are left untouched at every nesting level', () => {
    const childSchema: FieldSchema[] = [{ name: 'createdAt', type: 'timestamp' }];
    const parentSchema: FieldSchema[] = [
      { name: 'createdAt', type: 'timestamp' },
      { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
    ];

    it('applies no timezone at either level', () => {
      const result = formatRecord(
        {
          createdAt: '2026-04-05T12:00:00.000Z',
          child: { createdAt: '2026-04-05T12:00:00.000Z' },
        },
        parentSchema,
        'America/Mexico_City',
      );

      // Asserting equality alone would pass even if BOTH levels were shifted —
      // pin the literal input instead.
      expect(result.createdAt).toBe('2026-04-05T12:00:00.000Z');
      expect((result.child as Record<string, unknown>).createdAt).toBe('2026-04-05T12:00:00.000Z');
    });
  });

  describe('coexistence of scalar FK and loaded relation', () => {
    const clientSchema: FieldSchema[] = [
      { name: 'id', type: 'id' },
      { name: 'password', type: 'password' },
    ];
    const accountSchema: FieldSchema[] = [
      { name: 'clientId', type: 'id' },
      { name: 'client', type: 'relation', cardinality: 'one', target: () => clientSchema },
    ];

    it('processes both entries — clientId stays, client recurses', () => {
      const result = formatRecord(
        {
          clientId: 'c-1',
          client: { id: 'c-1', password: '$2b$10$x' },
        },
        accountSchema,
      );

      expect(result.clientId).toBe('c-1');
      const client = result.client as Record<string, unknown>;
      expect(client.id).toBe('c-1');
      expect(client.password).toBeUndefined();
    });
  });

  describe('secret type — masked on read, verbatim on write (contrast with sanitizeRecord)', () => {
    it('masks a flat secret field, mirroring password', () => {
      const schema: FieldSchema[] = [
        { name: 'id', type: 'id' },
        { name: 'twoFactorAuthenticationSecret', type: 'secret' },
      ];

      const result = formatRecord(
        { id: 'u1', twoFactorAuthenticationSecret: 'JBSWY3DPEHPK3PXP' },
        schema,
      );

      expect(result.id).toBe('u1');
      expect(result.twoFactorAuthenticationSecret).toBeUndefined();
    });

    it('masks a nested secret via relation recursion (e.g. account.user)', () => {
      const userSchema: FieldSchema[] = [
        { name: 'id', type: 'id' },
        { name: 'rememberToken', type: 'secret' },
      ];
      const accountSchema: FieldSchema[] = [
        { name: 'id', type: 'id' },
        { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
      ];

      const result = formatRecord(
        { id: 'a1', user: { id: 'u1', rememberToken: 'RAW-TOKEN-VALUE' } },
        accountSchema,
      );

      const user = result.user as Record<string, unknown>;
      expect(user.id).toBe('u1');
      expect(user.rememberToken).toBeUndefined();
    });
  });

  describe('encrypted type — masked on read, identical to secret and password (add-encrypted-property-type)', () => {
    it('masks a flat encrypted field', () => {
      const schema: FieldSchema[] = [
        { name: 'id', type: 'id' },
        { name: 'mailboxPassword', type: 'encrypted' },
      ];

      const result = formatRecord(
        { id: 'u1', mailboxPassword: 'wrappedKey:iv:authTag:cipherText' },
        schema,
      );

      expect(result.id).toBe('u1');
      expect(result.mailboxPassword).toBeUndefined();
    });

    it('masks a nested encrypted field via relation recursion', () => {
      const credentialSchema: FieldSchema[] = [
        { name: 'id', type: 'id' },
        { name: 'mailboxPassword', type: 'encrypted' },
      ];
      const accountSchema: FieldSchema[] = [
        { name: 'id', type: 'id' },
        {
          name: 'credential',
          type: 'relation',
          cardinality: 'one',
          target: () => credentialSchema,
        },
      ];

      const result = formatRecord(
        { id: 'a1', credential: { id: 'c1', mailboxPassword: 'wrappedKey:iv:authTag:cipherText' } },
        accountSchema,
      );

      const credential = result.credential as Record<string, unknown>;
      expect(credential.id).toBe('c1');
      expect(credential.mailboxPassword).toBeUndefined();
    });
  });

  describe('unregistered type — fail-fast as a server config error (retire-encrypted-type-and-fail-fast-unknown-types)', () => {
    // `encrypted` used to be the canonical example of an unregistered type (it was retired at the
    // time). `add-encrypted-property-type` re-registers it, so a placeholder that must stay
    // UNREGISTERED for this describe block to mean anything can no longer use that literal.
    it('throws InternalServerErrorException when a scalar field declares a type with no registered handler', () => {
      const schema: FieldSchema[] = [{ name: 'secretValue', type: 'unregistered-example-type' }];

      expect(() => formatRecord({ secretValue: 'plain-text' }, schema)).toThrow(
        InternalServerErrorException,
      );
      expect(() => formatRecord({ secretValue: 'plain-text' }, schema)).toThrow(/secretValue/);
      expect(() => formatRecord({ secretValue: 'plain-text' }, schema)).toThrow(
        /unregistered-example-type/,
      );
    });

    it('lists the registered type keys in the error message', () => {
      const schema: FieldSchema[] = [{ name: 'x', type: 'unregistered-example-type' }];

      expect(() => formatRecord({ x: 'v' }, schema)).toThrow(/varchar/);
    });

    it('throws even when the drifted field is ABSENT from the record — the guard is not gated by presence', () => {
      const schema: FieldSchema[] = [
        { name: 'id', type: 'id' },
        { name: 'secretValue', type: 'unregistered-example-type' },
      ];

      expect(() => formatRecord({ id: 'u1' }, schema)).toThrow(InternalServerErrorException);
    });

    it('does not throw for a handler that exists but defines no `format` (e.g. varchar) — legitimate skip', () => {
      const schema: FieldSchema[] = [{ name: 'name', type: 'varchar' }];

      const result = formatRecord({ name: 'Alice' }, schema);

      expect(result.name).toBe('Alice');
    });

    it('does not throw for a relation entry, even though "relation" is not a key in typeHandlers', () => {
      const childSchema: FieldSchema[] = [{ name: 'name', type: 'varchar' }];
      const schema: FieldSchema[] = [
        { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
      ];

      expect(() => formatRecord({ child: { name: 'ok' } }, schema)).not.toThrow();
    });

    it('names the field with its dot-path when the unregistered type is nested inside a relation', () => {
      const childSchema: FieldSchema[] = [{ name: 'weird', type: 'nonsense' }];
      const parentSchema: FieldSchema[] = [
        { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
      ];

      expect(() => formatRecord({ child: { weird: 'x' } }, parentSchema)).toThrow(
        /^child\.weird: /,
      );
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
      const schema: FieldSchema[] = [
        { name: 'id', type: 'id' },
        {
          name: 'status',
          type: 'enum',
          nullable: false,
          enumOptions: ['PENDING', 'DONE'],
          readOnly: true,
        },
      ];

      const result = formatRecord({ id: 'a1', status: 'PENDING' }, schema);

      expect(result.status).toBe('PENDING');
    });
  });

  describe('fieldName dot-path propagation into handler.format() (retire-encrypted-type-and-fail-fast-unknown-types, finding: dot-path in format)', () => {
    const FIELD_NAME_PROBE_KEY = '__test_field_name_probe__';
    let capturedFieldNames: (string | undefined)[];
    const probe: TypeHandler = {
      format(value: unknown, options?: TypeHandlerOptions) {
        capturedFieldNames.push(options?.fieldName);
        return value;
      },
    };

    beforeEach(() => {
      capturedFieldNames = [];
      typeHandlers[FIELD_NAME_PROBE_KEY] = probe;
    });

    afterEach(() => {
      delete typeHandlers[FIELD_NAME_PROBE_KEY];
    });

    it('passes the plain field name at the root (no prefix)', () => {
      const schema: FieldSchema[] = [{ name: 'ts', type: FIELD_NAME_PROBE_KEY }];

      formatRecord({ ts: 'raw' }, schema);

      expect(capturedFieldNames).toEqual(['ts']);
    });

    it('passes the dot-path (no index) through a one-cardinality relation', () => {
      const childSchema: FieldSchema[] = [{ name: 'ts', type: FIELD_NAME_PROBE_KEY }];
      const parentSchema: FieldSchema[] = [
        { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
      ];

      formatRecord({ child: { ts: 'raw' } }, parentSchema);

      expect(capturedFieldNames).toEqual(['child.ts']);
    });

    it('includes the array index in the dot-path through a many-cardinality relation', () => {
      const roleSchema: FieldSchema[] = [{ name: 'ts', type: FIELD_NAME_PROBE_KEY }];
      const schema: FieldSchema[] = [
        { name: 'roles', type: 'relation', cardinality: 'many', target: () => roleSchema },
      ];

      formatRecord({ roles: [{ ts: 'a' }, { ts: 'b' }] }, schema);

      expect(capturedFieldNames).toEqual(['roles[0].ts', 'roles[1].ts']);
    });
  });

  describe('newly registered pass-through types (float, blob*) — vocabulary completeness', () => {
    it('formats a float field verbatim (no format transform)', () => {
      const schema: FieldSchema[] = [{ name: 'ratio', type: 'float' }];

      const result = formatRecord({ ratio: 3.14 }, schema);

      expect(result.ratio).toBe(3.14);
    });

    it.each(['blob', 'blob.tiny', 'blob.medium', 'blob.long'])(
      'formats a "%s" field verbatim (no format transform)',
      (type) => {
        const schema: FieldSchema[] = [{ name: 'payload', type }];

        const result = formatRecord({ payload: 'raw-bytes-as-string' }, schema);

        expect(result.payload).toBe('raw-bytes-as-string');
      },
    );
  });

  describe('root-level array and pagination inputs (simulated via @Format)', () => {
    // The @Format decorator dispatches to formatRecord per element for arrays and
    // pagination rows. The recursion is inside formatRecord, so validating per-record
    // behaviour here is sufficient — the decorator wiring is covered in its own test.
    const userSchema: FieldSchema[] = [{ name: 'password', type: 'password' }];
    const accountSchema: FieldSchema[] = [
      { name: 'id', type: 'id' },
      { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
    ];

    it('applies recursion independently to each element of an array of records', () => {
      const records = [
        { id: 'a1', user: { password: '$2b$10$x' } },
        { id: 'a2', user: { password: '$2b$10$y' } },
      ];

      const formatted = records.map((r) => formatRecord(r, accountSchema));

      expect((formatted[0].user as Record<string, unknown>).password).toBeUndefined();
      expect((formatted[1].user as Record<string, unknown>).password).toBeUndefined();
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

      const formattedRows = pagination.rows.map((r) => formatRecord(r, accountSchema));

      formattedRows.forEach((row) =>
        expect((row.user as Record<string, unknown>).password).toBeUndefined(),
      );
    });
  });

  describe('readOnly / createOnly flags do not affect the read direction (add-create-only-property-semantics)', () => {
    it('formats a readOnly entry exactly like the same entry without the flag', () => {
      const schema: FieldSchema[] = [
        {
          name: 'status',
          type: 'enum',
          nullable: false,
          enumOptions: ['PENDING', 'DONE'],
          readOnly: true,
        },
      ];
      const plainSchema: FieldSchema[] = [
        { name: 'status', type: 'enum', nullable: false, enumOptions: ['PENDING', 'DONE'] },
      ];

      const withFlag = formatRecord({ status: 'DONE' }, schema);
      const withoutFlag = formatRecord({ status: 'DONE' }, plainSchema);

      expect(withFlag).toEqual(withoutFlag);
    });

    it('formats a createOnly entry exactly like the same entry without the flag', () => {
      const schema: FieldSchema[] = [
        { name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true },
      ];
      const plainSchema: FieldSchema[] = [
        { name: 'code', type: 'varchar', maxLength: 36, nullable: false },
      ];

      const withFlag = formatRecord({ code: 'C-1' }, schema);
      const withoutFlag = formatRecord({ code: 'C-1' }, plainSchema);

      expect(withFlag).toEqual(withoutFlag);
    });
  });
});
