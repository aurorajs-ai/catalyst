import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import { DRIZZLE_CONNECTION, DrizzleConfigModule } from './drizzle-config.module';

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
  DATABASE_LOGGIN: 'false',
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
});
