import { DynamicModule, OnApplicationShutdown } from '@nestjs/common';
import { Pool } from 'pg';
/**
 * Injection token that resolves to the Drizzle instance built by
 * {@link DrizzleConfigModule}. Repositories and providers inject this token to
 * get the database handle (`db`).
 */
export declare const DRIZZLE_CONNECTION = "AURORA_DRIZZLE_CONNECTION";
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
 *
 * Teardown: the module implements `OnApplicationShutdown` and ends the pool —
 * parity with `@nestjs/sequelize`'s `SequelizeCoreModule.onApplicationShutdown`
 * (which calls `connection.close()`). Without it, the pool's open sockets keep
 * the Node event loop alive after `app.close()`, hanging every Jest e2e run
 * ("Jest did not exit one second after the test run has completed").
 */
export declare class DrizzleConfigModule implements OnApplicationShutdown {
    private readonly db;
    constructor(db: {
        $client: Pool;
    } | undefined);
    onApplicationShutdown(): Promise<void>;
    static forRoot(options: DrizzleConfigModuleOptions): DynamicModule;
}
//# sourceMappingURL=drizzle-config.module.d.ts.map