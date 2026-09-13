import { BadRequestException } from '@nestjs/common';
import { FieldSchema } from '../shared/type-handler.types';
import { ApplySchema } from './apply-schema.decorator';
import { Format } from './format.decorator';
import { Sanitize } from './sanitize.decorator';

describe('decorators with nested schemas (integration)', () => {
  describe('@Format with a relation entry', () => {
    const userSchema: FieldSchema[] = [
      { name: 'id', type: 'id' },
      { name: 'password', type: 'password' },
    ];
    const accountSchema: FieldSchema[] = [
      { name: 'id', type: 'id' },
      { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
    ];

    class AccountHandler {
      @Format(accountSchema)
      main(): Record<string, unknown> {
        return {
          id: 'a1',
          user: { id: 'u1', password: '$2b$10$hash' },
        };
      }
    }

    it('masks the nested password in the return value', async () => {
      const handler = new AccountHandler();
      const result = await handler.main();

      const user = result.user as Record<string, unknown>;
      expect(user.id).toBe('u1');
      expect(user.password).toBeUndefined();
    });
  });

  describe('@ApplySchema with nested payload', () => {
    const userSchema: FieldSchema[] = [
      { name: 'name', type: 'varchar' },
      { name: 'password', type: 'password' },
    ];
    const accountSchema: FieldSchema[] = [
      { name: 'email', type: 'varchar' },
      { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
    ];

    class AccountHandler {
      public received?: Record<string, unknown>;

      @ApplySchema(accountSchema)
      main(payload: Record<string, unknown>): Record<string, unknown> {
        this.received = payload;
        return {
          email: payload.email,
          user: payload.user,
        };
      }
    }

    it('sanitizes both levels on the way in and formats both levels on the way out', async () => {
      const handler = new AccountHandler();

      const result = await handler.main({
        email: '  root@example.com  ',
        user: { name: '  Bob  ', password: 'super-secret' },
      });

      // in-bound: varchar trimmed at both levels, password hashed at nested level
      const captured = handler.received!;
      expect(captured.email).toBe('root@example.com');
      const capturedUser = captured.user as Record<string, unknown>;
      expect(capturedUser.name).toBe('Bob');
      expect(typeof capturedUser.password).toBe('string');
      expect((capturedUser.password as string).startsWith('$2')).toBe(true);

      // out-bound: password masked on the response
      const responseUser = result.user as Record<string, unknown>;
      expect(responseUser.password).toBeUndefined();
    });
  });

  describe('@Sanitize with a nested validation error', () => {
    const userSchema: FieldSchema[] = [
      { name: 'password', type: 'password', rules: { minLength: 8 } },
    ];
    const accountSchema: FieldSchema[] = [
      { name: 'email', type: 'varchar' },
      { name: 'user', type: 'relation', cardinality: 'one', target: () => userSchema },
    ];

    class AccountHandler {
      @Sanitize(accountSchema)
      main(payload: Record<string, unknown>): Record<string, unknown> {
        return payload;
      }
    }

    it('throws a BadRequestException from the decorator with a dot-path message', async () => {
      const handler = new AccountHandler();

      expect.assertions(3);
      try {
        await handler.main({
          email: 'x@y.z',
          user: { password: 'short' },
        });
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestException);
        const response = (error as BadRequestException).getResponse() as {
          message: string[];
        };
        expect(response.message).toHaveLength(1);
        expect(response.message[0]).toMatch(/^user\.password: /);
      }
    });
  });

  describe('readonly rejection only reaches DECORATED methods (non-editable-field-codegen, design D13/D16)', () => {
    const statusSchema: FieldSchema[] = [
      { name: 'name', type: 'varchar' },
      {
        name: 'status',
        type: 'enum',
        nullable: false,
        enumOptions: ['PENDING', 'DONE'],
        readonly: true,
      },
    ];

    class UpdateByIdHandler {
      // Mirrors the generated HANDLER a client's REST/GraphQL request reaches.
      @ApplySchema(statusSchema)
      main(payload: Record<string, unknown>): Record<string, unknown> {
        return payload;
      }
    }

    it('the identical payload entering through a decorated handler is REJECTED', async () => {
      const handler = new UpdateByIdHandler();

      expect.assertions(2);
      try {
        await handler.main({ name: 'x', status: 'DONE' });
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestException);
        const response = (error as BadRequestException).getResponse() as { message: string[] };
        expect(response.message[0]).toMatch(/^status: /);
      }
    });
  });

  describe('the operation option on ApplySchema/Sanitize (add-create-only-property-semantics)', () => {
    const codeSchema: FieldSchema[] = [
      { name: 'name', type: 'varchar' },
      { name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true },
    ];

    it('array-form @ApplySchema(schema) behaves exactly as before (no operation, createOnly accepted)', async () => {
      class CreateHandler {
        @ApplySchema(codeSchema)
        main(payload: Record<string, unknown>): Record<string, unknown> {
          return payload;
        }
      }

      const handler = new CreateHandler();
      const result = await handler.main({ name: 'x', code: 'C-1' });

      expect(result.code).toBe('C-1');
    });

    it("object-form @ApplySchema({ schema, operation: 'update' }) rejects a createOnly key", async () => {
      class UpdateHandler {
        @ApplySchema({ schema: codeSchema, operation: 'update' })
        main(payload: Record<string, unknown>): Record<string, unknown> {
          return payload;
        }
      }

      const handler = new UpdateHandler();

      expect.assertions(2);
      try {
        await handler.main({ name: 'x', code: 'C-1' });
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestException);
        const response = (error as BadRequestException).getResponse() as { message: string[] };
        expect(response.message[0]).toMatch(/^code: /);
      }
    });

    it("object-form @Sanitize({ schema, operation: 'update' }) rejects a createOnly key", async () => {
      class UpdateHandler {
        @Sanitize({ schema: codeSchema, operation: 'update' })
        main(payload: Record<string, unknown>): Record<string, unknown> {
          return payload;
        }
      }

      const handler = new UpdateHandler();

      expect.assertions(1);
      try {
        await handler.main({ name: 'x', code: 'C-1' });
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestException);
      }
    });

    // Round 2 test-quality fix: `operation` had zero coverage together with a
    // non-zero `payloadIndex` — a regression that swapped which positional
    // argument `operation` gets threaded through (or that dropped it for any
    // index but 0) would have passed every existing test above.
    it("operation together with a non-zero payloadIndex rejects the createOnly key at the correct argument position", async () => {
      class UpdateHandler {
        @Sanitize({ schema: codeSchema, payloadIndex: 1, operation: 'update' })
        main(_account: unknown, payload: Record<string, unknown>): Record<string, unknown> {
          return payload;
        }
      }

      const handler = new UpdateHandler();

      expect.assertions(2);
      try {
        await handler.main({ id: 'acc-1' }, { name: 'x', code: 'C-1' });
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestException);
        const response = (error as BadRequestException).getResponse() as { message: string[] };
        expect(response.message[0]).toMatch(/^code: /);
      }
    });

    // Round 2 test-quality fix: the `Array.isArray(payload)` bulk branch
    // (sanitize.decorator.ts) forwards `operation` per item via `.map(...)` —
    // untested before this. A regression that forgot to forward `operation`
    // into the per-item `sanitizeRecord` call (defaulting every item to
    // 'create') would have passed every existing test above, since none of
    // them exercise the array shape at all.
    it('the Array.isArray bulk branch forwards operation to EVERY item — a createOnly key in ANY item is rejected', async () => {
      class BulkUpdateHandler {
        @Sanitize({ schema: codeSchema, operation: 'update' })
        main(payload: Record<string, unknown>[]): Record<string, unknown>[] {
          return payload;
        }
      }

      const handler = new BulkUpdateHandler();

      expect.assertions(2);
      try {
        await handler.main([{ name: 'a' }, { name: 'b', code: 'C-2' }]);
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestException);
        const response = (error as BadRequestException).getResponse() as { message: string[] };
        expect(response.message[0]).toMatch(/^code: /);
      }
    });

    it('the Array.isArray bulk branch accepts createOnly keys with no operation (create, the default) — non-regression', async () => {
      class BulkCreateHandler {
        @Sanitize(codeSchema)
        main(payload: Record<string, unknown>[]): Record<string, unknown>[] {
          return payload;
        }
      }

      const handler = new BulkCreateHandler();
      const result = await handler.main([
        { name: 'a', code: 'C-1' },
        { name: 'b', code: 'C-2' },
      ]);

      expect(result.map((item) => item.code)).toEqual(['C-1', 'C-2']);
    });
  });
});
