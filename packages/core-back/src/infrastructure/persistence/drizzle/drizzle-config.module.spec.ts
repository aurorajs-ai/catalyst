import { Inject, Injectable, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import {
  getRegisteredAggregateNames,
  registerMaskedPropertySchemas,
} from '../../../modules/type-handlers/masked-properties/masked-property-registry.js';
import { FieldSchema } from '../../../modules/type-handlers/shared/type-handler.types.js';
import { DRIZZLE_CONNECTION, DrizzleConfigModule } from './drizzle-config.module.js';

const testTable = pgTable('test_table', {
  id: uuid('id').primaryKey(),
  name: text('name'),
});

const CONFIG_VALUES: Record<string, string> = {
  DATABASE_HOST: 'db-host.internal',
  DATABASE_PORT: '5433',
  DATABASE_USER: 'aurora',
  DATABASE_PASSWORD: 'secret',
  DATABASE_SCHEMA: 'aurora_db',
  DATABASE_LOGGING: 'false',
};

describe('DrizzleConfigModule', () => {
  it('resolves the DRIZZLE_CONNECTION token to a Drizzle instance built over the configured pool', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [DrizzleConfigModule.forRoot({ schema: { testTable } })],
    })
      .overrideProvider(ConfigService)
      .useValue({ get: (key: string) => CONFIG_VALUES[key] })
      .compile();

    const db = moduleRef.get<{
      select: unknown;
      transaction: unknown;
      $count: unknown;
      $client: Pool;
    }>(DRIZZLE_CONNECTION);

    // it is a Drizzle database handle
    expect(typeof db.select).toBe('function');
    expect(typeof db.transaction).toBe('function');
    expect(typeof db.$count).toBe('function');

    // built over a pg.Pool configured from ConfigService (same env keys as Sequelize)
    expect(db.$client).toBeInstanceOf(Pool);
    expect(db.$client.options.host).toBe('db-host.internal');
    expect(db.$client.options.port).toBe(5433);
    expect(db.$client.options.user).toBe('aurora');
    expect(db.$client.options.database).toBe('aurora_db');

    await db.$client.end();
  });

  it('opens every pool connection with JIT off', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [DrizzleConfigModule.forRoot({ schema: { testTable } })],
    })
      .overrideProvider(ConfigService)
      .useValue({ get: (key: string) => CONFIG_VALUES[key] })
      .compile();

    const db = moduleRef.get<{ $client: Pool }>(DRIZZLE_CONNECTION);

    expect(db.$client.options.options).toBe('-c jit=off');

    await db.$client.end();
  });

  it('is @Global — a sibling module that does NOT import DrizzleConfigModule can still @Inject(DRIZZLE_CONNECTION)', async () => {
    // Mirrors SequelizeConfigModule's real-world usage: `SequelizeModule.forRootAsync()` is
    // internally @Global (see @nestjs/sequelize's SequelizeCoreModule), so every BC module's
    // generated repository resolves its connection WITHOUT importing the config module itself —
    // only the app-root module (core.module.ts) imports it. DrizzleConfigModule.forRoot() must
    // mirror that, or every one of the 33 regenerated Drizzle repositories fails to boot with
    // "Nest can't resolve dependencies ... AURORA_DRIZZLE_CONNECTION ... is available in the
    // <BC>Module module?" the moment it is registered anywhere other than the root module.
    @Injectable()
    class ConsumerService {
      constructor(@Inject(DRIZZLE_CONNECTION) public readonly db: unknown) {}
    }

    @Module({
      providers: [ConsumerService],
    })
    class ConsumerModule {}

    const moduleRef = await Test.createTestingModule({
      imports: [DrizzleConfigModule.forRoot({ schema: { testTable } }), ConsumerModule],
    })
      .overrideProvider(ConfigService)
      .useValue({ get: (key: string) => CONFIG_VALUES[key] })
      .compile();

    const consumer = moduleRef.get(ConsumerService);
    expect(consumer.db).toBeDefined();

    const db = moduleRef.get<{ $client: Pool }>(DRIZZLE_CONNECTION);
    await db.$client.end();
  });

  it('closes the pg.Pool on application shutdown (parity with SequelizeCoreModule.onApplicationShutdown)', async () => {
    // @nestjs/sequelize's SequelizeCoreModule implements onApplicationShutdown and
    // closes the connection; without the same wiring here, every Jest e2e run against
    // a Drizzle-backed app hangs after passing ("Jest did not exit one second after
    // the test run has completed") because the pool's sockets keep the event loop alive.
    const moduleRef = await Test.createTestingModule({
      imports: [DrizzleConfigModule.forRoot({ schema: { testTable } })],
    })
      .overrideProvider(ConfigService)
      .useValue({ get: (key: string) => CONFIG_VALUES[key] })
      .compile();

    const db = moduleRef.get<{ $client: Pool }>(DRIZZLE_CONNECTION);
    const endSpy = vi.spyOn(db.$client, 'end');

    await moduleRef.close();

    expect(endSpy).toHaveBeenCalledTimes(1);
  });

  describe('maskedPropertySchemas option (guard-masked-properties-in-query-dsl, task 7.3)', () => {
    afterEach(() => {
      registerMaskedPropertySchemas({});
    });

    it('forRoot({ maskedPropertySchemas }) populates the masked-property registry', async () => {
      const testSchema: FieldSchema[] = [
        { name: 'id', type: 'id', nullable: false },
        { name: 'secretField', type: 'secret', nullable: true },
      ];

      const moduleRef = await Test.createTestingModule({
        imports: [
          DrizzleConfigModule.forRoot({
            schema: { testTable },
            maskedPropertySchemas: { TestAggregate: testSchema },
          }),
        ],
      })
        .overrideProvider(ConfigService)
        .useValue({ get: (key: string) => CONFIG_VALUES[key] })
        .compile();

      expect(getRegisteredAggregateNames()).toEqual(['TestAggregate']);

      const db = moduleRef.get<{ $client: Pool }>(DRIZZLE_CONNECTION);
      await db.$client.end();
    });

    it('forRoot with no maskedPropertySchemas leaves the registry empty (additive, no consumer breakage)', async () => {
      registerMaskedPropertySchemas({ Stale: [] });

      const moduleRef = await Test.createTestingModule({
        imports: [DrizzleConfigModule.forRoot({ schema: { testTable } })],
      })
        .overrideProvider(ConfigService)
        .useValue({ get: (key: string) => CONFIG_VALUES[key] })
        .compile();

      expect(getRegisteredAggregateNames()).toEqual([]);

      const db = moduleRef.get<{ $client: Pool }>(DRIZZLE_CONNECTION);
      await db.$client.end();
    });
  });
});
