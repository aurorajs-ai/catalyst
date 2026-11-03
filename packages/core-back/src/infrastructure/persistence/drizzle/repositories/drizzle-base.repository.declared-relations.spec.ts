import { InternalServerErrorException } from '@nestjs/common';
import { defineRelations } from 'drizzle-orm';
import { pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { QueryStatement } from '../../../../domain/persistence/query-dsl/index.js';
import { registerMaskedPropertySchemas } from '../../../../modules/type-handlers/masked-properties/masked-property-registry.js';
import { FieldSchema } from '../../../../modules/type-handlers/shared/type-handler.types.js';
import { DrizzleCriteria } from '../drizzle.criteria.js';
import { DrizzleRepository } from './drizzle.repository.js';
import { RelationNotQueryableError } from './relation-not-queryable.error.js';

// ────────────────────────────────────────────────────────────────────
// Wiring of the declared-relation check into `DrizzleRepositoryBase.translateStatement`: the
// walker's own cases live in `declared-relation-query.guard.spec.ts`; here only the seam is
// proven — it runs on every path that turns a statement into SQL, before the criteria, and does
// not depend on the hooks a subclass may override.
// ────────────────────────────────────────────────────────────────────
const roles = pgTable('roles', { id: uuid('id').primaryKey(), name: text('name') });
const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  name: text('name'),
  roleId: uuid('role_id'),
});

// `roleMates` exists in Drizzle but is NOT declared in the FieldSchema below.
const relationsConfig = defineRelations({ roles, users }, (r) => ({
  users: {
    role: r.one.roles({ from: r.users.roleId, to: r.roles.id }),
    roleMates: r.many.users({ from: r.users.roleId, to: r.users.roleId }),
  },
  roles: { users: r.many.users() },
}));

const RoleSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'name', type: 'varchar', nullable: true, maxLength: 64 },
];

const UserSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'name', type: 'varchar', nullable: true, maxLength: 64 },
  { name: 'role', type: 'relation', cardinality: 'one', target: () => RoleSchema },
  // Declared in the FieldSchema but absent from the Drizzle registry: a server misconfiguration.
  { name: 'declaredButMissing', type: 'relation', cardinality: 'many', target: () => RoleSchema },
];

class TestRepository extends DrizzleRepository<{ id: string }, any> {}

/** Same as the base repository, but its statement hook never delegates to the framework default. */
class HookOverridingRepository extends TestRepository {
  override composeStatementGetHook(queryStatement?: QueryStatement) {
    return { queryStatement };
  }
}

function createThenableBuilder(result: unknown) {
  const builder: any = new Proxy(
    {},
    {
      get: (_target, property) =>
        property === 'then'
          ? (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
              Promise.resolve(result).then(resolve, reject)
          : () => builder,
    },
  );
  return builder;
}

function createRepo(RepositoryClass: typeof TestRepository = TestRepository) {
  // One parent row, so a read reaches step 2 (relation shaping).
  const builder = createThenableBuilder([{ id: '1' }]);
  const db = {
    query: { users: { findMany: vi.fn().mockResolvedValue([]) } },
    $count: vi.fn().mockResolvedValue(0),
    select: vi.fn().mockReturnValue(builder),
    insert: vi.fn().mockReturnValue(builder),
    update: vi.fn().mockReturnValue(builder),
    delete: vi.fn().mockReturnValue(builder),
  };
  const criteria = new DrizzleCriteria();
  const implementsSpy = vi.spyOn(criteria, 'implements');
  const repo = new RepositoryClass();
  Object.assign(repo, {
    db,
    table: users,
    queryKey: 'users',
    criteria,
    relationsContext: {
      tableRelations: (relationsConfig as any).users.relations,
      tablesRelations: relationsConfig,
    },
    aggregateName: 'User',
    mapper: { mapModelsToAggregates: vi.fn((models: unknown[]) => models) },
    auditingRunner: { create: vi.fn() },
  });
  return { repo, db, implementsSpy };
}

const UNDECLARED_RELATION_WHERE: QueryStatement = {
  where: { roleMates: { name: { eq: 'a' } } },
};

describe('DrizzleRepositoryBase.translateStatement — declared-relation check', () => {
  beforeEach(() => {
    registerMaskedPropertySchemas({ User: UserSchema, Role: RoleSchema });
  });

  afterEach(() => {
    registerMaskedPropertySchemas({});
  });

  it('rejects an undeclared relation in the relations block of get, before the criteria runs', async () => {
    const { repo, db, implementsSpy } = createRepo();

    await expect(repo.get({ queryStatement: { relations: { roleMates: true } } })).rejects.toThrow(
      RelationNotQueryableError,
    );

    expect(implementsSpy).not.toHaveBeenCalled();
    expect(db.select).not.toHaveBeenCalled();
    expect(db.query.users.findMany).not.toHaveBeenCalled();
  });

  it('rejects a relation sent only in the constraint', async () => {
    const { repo, implementsSpy } = createRepo();

    await expect(repo.get({ constraint: { relations: { roleMates: true } } })).rejects.toThrow(
      RelationNotQueryableError,
    );
    expect(implementsSpy).not.toHaveBeenCalled();
  });

  it('rejects the paginate total, which runs on the constraint alone, before any count', async () => {
    const { repo, db, implementsSpy } = createRepo();

    await expect(repo.paginate({ constraint: UNDECLARED_RELATION_WHERE })).rejects.toThrow(
      RelationNotQueryableError,
    );

    expect(db.$count).not.toHaveBeenCalled();
    expect(implementsSpy).not.toHaveBeenCalled();
  });

  it('rejects a bulk update whose where names an undeclared relation, writing nothing', async () => {
    const { repo, db } = createRepo();
    const aggregate = { toRepository: () => ({ name: 'x' }) } as never;

    await expect(
      repo.update(aggregate, { queryStatement: UNDECLARED_RELATION_WHERE }),
    ).rejects.toThrow(RelationNotQueryableError);
    expect(db.update).not.toHaveBeenCalled();
  });

  it('rejects a bulk delete whose where names an undeclared relation, deleting nothing', async () => {
    const { repo, db } = createRepo();

    await expect(repo.delete({ queryStatement: UNDECLARED_RELATION_WHERE })).rejects.toThrow(
      RelationNotQueryableError,
    );
    expect(db.delete).not.toHaveBeenCalled();
  });

  it('cannot be bypassed by a subclass that overrides a statement hook without delegating', async () => {
    const { repo } = createRepo(HookOverridingRepository);

    await expect(repo.get({ queryStatement: { relations: { roleMates: true } } })).rejects.toThrow(
      RelationNotQueryableError,
    );
  });

  it('still lets a declared relation through', async () => {
    const { repo, db } = createRepo();

    await repo.get({ queryStatement: { relations: { role: true } } });

    expect(db.query.users.findMany).toHaveBeenCalledTimes(1);
  });

  it('keeps the existing 500 for a relation the FieldSchema declares but Drizzle lacks', async () => {
    const { repo } = createRepo();

    const error = await repo
      .get({ queryStatement: { relations: { declaredButMissing: true } } })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect((error as InternalServerErrorException).message).toContain('Unknown relation');
  });
});
