import { DynamicModule, Inject, Module, OnApplicationShutdown, Optional } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { registerMaskedPropertySchemas } from '../../../modules/type-handlers/masked-properties/masked-property-registry.js';
import { FieldSchema } from '../../../modules/type-handlers/shared/type-handler.types.js';

/**
 * Injection token that resolves to the Drizzle instance built by
 * {@link DrizzleConfigModule}. Repositories and providers inject this token to
 * get the database handle (`db`).
 */
export const DRIZZLE_CONNECTION = 'AURORA_DRIZZLE_CONNECTION';

/** Options for {@link DrizzleConfigModule.forRoot}: the consumer's schema + RQB v2 relations. */
export interface DrizzleConfigModuleOptions {
  /** Map of table name → pg-core table definition. */
  schema: Record<string, unknown>;
  /** RQB v2 relations built with `defineRelations(schema, ...)`. */
  relations?: unknown;
  /**
   * Aggregate name → `FieldSchema[]`, for EVERY aggregate the application exposes
   * (guard-masked-properties-in-query-dsl, design D2). Populates the registry two guards read:
   *
   * - the masked-property query guard, which follows relation edges through the PARENT's schema,
   *   so an unregistered parent leaves every masked child reachable from it queryable;
   * - the declared-relation check, which only lets a statement traverse a relation the
   *   aggregate's `FieldSchema` declares. An aggregate absent from this map CANNOT traverse
   *   relations: a statement that references one fails with a 500 naming the aggregate. A
   *   statement with no relation reference still runs.
   *
   * A consumer that registers nothing therefore keeps working only while it never requests,
   * filters or sorts through a relation.
   */
  maskedPropertySchemas?: Record<string, FieldSchema[]>;
}

/**
 * Own NestJS integration for Drizzle (no community wrapper): a `useFactory`
 * builds the `pg.Pool` and the Drizzle instance from `ConfigService` — the
 * SAME env keys the Sequelize module reads — and exposes it via
 * {@link DRIZZLE_CONNECTION}. Mirrors `SequelizeConfigModule.forRootAsync`.
 *
 * Teardown: the module implements `OnApplicationShutdown` and ends the pool —
 * parity with `@nestjs/sequelize`'s `SequelizeCoreModule.onApplicationShutdown`
 * (which calls `connection.close()`). Without it, the pool's open sockets keep
 * the Node event loop alive after `app.close()`, hanging every Jest e2e run
 * ("Jest did not exit one second after the test run has completed").
 */
@Module({})
export class DrizzleConfigModule implements OnApplicationShutdown {
  constructor(
    // @Optional: the bare (non-forRoot) module class carries no provider for the
    // token — only the DynamicModule returned by forRoot does.
    @Optional()
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: { $client: Pool } | undefined,
  ) {}

  async onApplicationShutdown(): Promise<void> {
    if (this.db?.$client && !this.db.$client.ended) {
      await this.db.$client.end();
    }
  }

  static forRoot(options: DrizzleConfigModuleOptions): DynamicModule {
    // Synchronous, at module-registration time — not inside the async connection factory below:
    // this is pure in-memory registration with no dependency on the pool ever connecting.
    // `registerMaskedPropertySchemas` REPLACES the whole registry (never merges), matching the
    // single composition-root call this method IS.
    registerMaskedPropertySchemas(options.maskedPropertySchemas ?? {});

    return {
      module: DrizzleConfigModule,
      // @Global — mirrors SequelizeConfigModule's real-world behavior: `SequelizeModule.forRootAsync()`
      // wraps an internally-@Global `SequelizeCoreModule`, so every BC's generated repository resolves
      // its connection token without importing the config module itself; only the app-root module
      // (core.module.ts) does. Without `global: true` here, DRIZZLE_CONNECTION is scoped to whichever
      // module calls `.forRoot()` and every other module fails to resolve it.
      global: true,
      imports: [ConfigModule],
      providers: [
        {
          provide: DRIZZLE_CONNECTION,
          inject: [ConfigService],
          useFactory: (configService: ConfigService) => {
            // set data source time zone, mirroring SequelizeConfigModule
            process.env.TZ = configService.get<string>('APP_TIMEZONE');

            const pool = new Pool({
              host: configService.get<string>('DATABASE_HOST'),
              port: +(configService.get<number>('DATABASE_PORT') ?? 5432),
              user: configService.get<string>('DATABASE_USER'),
              password: configService.get<string>('DATABASE_PASSWORD'),
              database: configService.get<string>('DATABASE_SCHEMA'),
              // The relation subqueries inflate the planner's cost estimate far past
              // jit_above_cost, so JIT compiles plans whose real work is tens of ms: measured on a
              // 60 000-row list, compiling took 575-861 ms of 969-1510 ms (T-162). Analytic queries
              // keep JIT through the report engine's own pool.
              options: '-c jit=off',
            });

            return drizzle({
              client: pool,
              schema: options.schema,
              relations: options.relations,
              logger: configService.get<string>('DATABASE_LOGGING') === 'true',
            } as never);
          },
        },
      ],
      exports: [DRIZZLE_CONNECTION],
    };
  }
}
