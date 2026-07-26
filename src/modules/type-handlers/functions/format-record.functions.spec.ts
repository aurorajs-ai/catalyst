import { FieldSchema } from '../shared/type-handler.types';
import { formatRecord } from './format-record.functions';

describe('formatRecord', () => {
  describe('baseline (scalar-only schemas)', () => {
    it('masks password and applies timezone to timestamp — identical to previous behaviour', () => {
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
      expect(result.createdAt).toContain('2026');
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

  describe('timezone propagation to nested timestamps', () => {
    const childSchema: FieldSchema[] = [{ name: 'createdAt', type: 'timestamp' }];
    const parentSchema: FieldSchema[] = [
      { name: 'createdAt', type: 'timestamp' },
      { name: 'child', type: 'relation', cardinality: 'one', target: () => childSchema },
    ];

    it('applies the same timezone to both levels', () => {
      const result = formatRecord(
        {
          createdAt: '2026-04-05T12:00:00.000Z',
          child: { createdAt: '2026-04-05T12:00:00.000Z' },
        },
        parentSchema,
        'America/Mexico_City',
      );

      const parentValue = result.createdAt as string;
      const childValue = (result.child as Record<string, unknown>).createdAt as string;
      expect(parentValue).toBe(childValue);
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
});
