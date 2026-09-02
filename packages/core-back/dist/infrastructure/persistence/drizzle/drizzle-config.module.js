"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var DrizzleConfigModule_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DrizzleConfigModule = exports.DRIZZLE_CONNECTION = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const pg_1 = require("pg");
const masked_property_registry_1 = require("../../../modules/type-handlers/masked-properties/masked-property-registry");
/**
 * Injection token that resolves to the Drizzle instance built by
 * {@link DrizzleConfigModule}. Repositories and providers inject this token to
 * get the database handle (`db`).
 */
exports.DRIZZLE_CONNECTION = 'AURORA_DRIZZLE_CONNECTION';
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
let DrizzleConfigModule = DrizzleConfigModule_1 = class DrizzleConfigModule {
    constructor(db) {
        this.db = db;
    }
    async onApplicationShutdown() {
        if (this.db?.$client && !this.db.$client.ended) {
            await this.db.$client.end();
        }
    }
    static forRoot(options) {
        // Synchronous, at module-registration time — not inside the async connection factory below:
        // this is pure in-memory registration with no dependency on the pool ever connecting.
        // `registerMaskedPropertySchemas` REPLACES the whole registry (never merges), matching the
        // single composition-root call this method IS.
        (0, masked_property_registry_1.registerMaskedPropertySchemas)(options.maskedPropertySchemas ?? {});
        return {
            module: DrizzleConfigModule_1,
            // @Global — mirrors SequelizeConfigModule's real-world behavior: `SequelizeModule.forRootAsync()`
            // wraps an internally-@Global `SequelizeCoreModule`, so every BC's generated repository resolves
            // its connection token without importing the config module itself; only the app-root module
            // (core.module.ts) does. Without `global: true` here, DRIZZLE_CONNECTION is scoped to whichever
            // module calls `.forRoot()` and every other module fails to resolve it.
            global: true,
            imports: [config_1.ConfigModule],
            providers: [
                {
                    provide: exports.DRIZZLE_CONNECTION,
                    inject: [config_1.ConfigService],
                    useFactory: (configService) => {
                        // set data source time zone, mirroring SequelizeConfigModule
                        process.env.TZ = configService.get('APP_TIMEZONE');
                        const pool = new pg_1.Pool({
                            host: configService.get('DATABASE_HOST'),
                            port: +(configService.get('DATABASE_PORT') ?? 5432),
                            user: configService.get('DATABASE_USER'),
                            password: configService.get('DATABASE_PASSWORD'),
                            database: configService.get('DATABASE_SCHEMA'),
                        });
                        return (0, node_postgres_1.drizzle)({
                            client: pool,
                            schema: options.schema,
                            relations: options.relations,
                            logger: configService.get('DATABASE_LOGGIN') === 'true',
                        });
                    },
                },
            ],
            exports: [exports.DRIZZLE_CONNECTION],
        };
    }
};
exports.DrizzleConfigModule = DrizzleConfigModule;
exports.DrizzleConfigModule = DrizzleConfigModule = DrizzleConfigModule_1 = __decorate([
    (0, common_1.Module)({}),
    __param(0, (0, common_1.Optional)()),
    __param(0, (0, common_1.Inject)(exports.DRIZZLE_CONNECTION)),
    __metadata("design:paramtypes", [Object])
], DrizzleConfigModule);
//# sourceMappingURL=drizzle-config.module.js.map