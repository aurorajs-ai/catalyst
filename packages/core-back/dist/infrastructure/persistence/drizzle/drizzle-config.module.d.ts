import { DynamicModule, OnApplicationShutdown } from '@nestjs/common';
import { Pool } from 'pg';
import { FieldSchema } from '../../../modules/type-handlers/shared/type-handler.types';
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
    /**
     * Aggregate name → `FieldSchema[]`, for EVERY aggregate the application exposes
     * (guard-masked-properties-in-query-dsl, design D2). Populates the masked-property query
     * guard's registry: an aggregate absent from this map is not walked at all, and because the
     * guard follows relation edges through the PARENT's schema, an unregistered parent leaves every
     * masked child reachable from it queryable. Additive: an unset or empty map leaves every
     * aggregate unguarded, so a consumer that registers nothing sees no behavior change.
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
export declare class DrizzleConfigModule implements OnApplicationShutdown {
    private readonly db;
    constructor(db: {
        $client: Pool;
    } | undefined);
    onApplicationShutdown(): Promise<void>;
    static forRoot(options: DrizzleConfigModuleOptions): DynamicModule;
}
//# sourceMappingURL=drizzle-config.module.d.ts.map