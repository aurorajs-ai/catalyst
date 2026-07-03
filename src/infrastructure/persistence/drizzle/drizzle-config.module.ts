import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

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
}

/**
 * Own NestJS integration for Drizzle (no community wrapper): a `useFactory`
 * builds the `pg.Pool` and the Drizzle instance from `ConfigService` — the
 * SAME env keys the Sequelize module reads — and exposes it via
 * {@link DRIZZLE_CONNECTION}. Mirrors `SequelizeConfigModule.forRootAsync`.
 */
@Module({})
export class DrizzleConfigModule {
  static forRoot(options: DrizzleConfigModuleOptions): DynamicModule {
    return {
      module: DrizzleConfigModule,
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
            });

            return drizzle({
              client: pool,
              schema: options.schema,
              relations: options.relations,
              logger: configService.get<string>('DATABASE_LOGGIN') === 'true',
            } as never);
          },
        },
      ],
      exports: [DRIZZLE_CONNECTION],
    };
  }
}
