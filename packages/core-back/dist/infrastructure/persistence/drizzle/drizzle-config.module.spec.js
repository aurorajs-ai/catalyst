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
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const testing_1 = require("@nestjs/testing");
const pg_core_1 = require("drizzle-orm/pg-core");
const pg_1 = require("pg");
const masked_property_registry_1 = require("../../../modules/type-handlers/masked-properties/masked-property-registry");
const drizzle_config_module_1 = require("./drizzle-config.module");
const testTable = (0, pg_core_1.pgTable)('test_table', {
    id: (0, pg_core_1.uuid)('id').primaryKey(),
    name: (0, pg_core_1.text)('name'),
});
const CONFIG_VALUES = {
    DATABASE_HOST: 'db-host.internal',
    DATABASE_PORT: '5433',
    DATABASE_USER: 'aurora',
    DATABASE_PASSWORD: 'secret',
    DATABASE_SCHEMA: 'aurora_db',
    DATABASE_LOGGIN: 'false',
};
describe('DrizzleConfigModule', () => {
    it('resolves the DRIZZLE_CONNECTION token to a Drizzle instance built over the configured pool', async () => {
        const moduleRef = await testing_1.Test.createTestingModule({
            imports: [drizzle_config_module_1.DrizzleConfigModule.forRoot({ schema: { testTable } })],
        })
            .overrideProvider(config_1.ConfigService)
            .useValue({ get: (key) => CONFIG_VALUES[key] })
            .compile();
        const db = moduleRef.get(drizzle_config_module_1.DRIZZLE_CONNECTION);
        // it is a Drizzle database handle
        expect(typeof db.select).toBe('function');
        expect(typeof db.transaction).toBe('function');
        expect(typeof db.$count).toBe('function');
        // built over a pg.Pool configured from ConfigService (same env keys as Sequelize)
        expect(db.$client).toBeInstanceOf(pg_1.Pool);
        expect(db.$client.options.host).toBe('db-host.internal');
        expect(db.$client.options.port).toBe(5433);
        expect(db.$client.options.user).toBe('aurora');
        expect(db.$client.options.database).toBe('aurora_db');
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
        let ConsumerService = class ConsumerService {
            constructor(db) {
                this.db = db;
            }
        };
        ConsumerService = __decorate([
            (0, common_1.Injectable)(),
            __param(0, (0, common_1.Inject)(drizzle_config_module_1.DRIZZLE_CONNECTION)),
            __metadata("design:paramtypes", [Object])
        ], ConsumerService);
        let ConsumerModule = class ConsumerModule {
        };
        ConsumerModule = __decorate([
            (0, common_1.Module)({
                providers: [ConsumerService],
            })
        ], ConsumerModule);
        const moduleRef = await testing_1.Test.createTestingModule({
            imports: [drizzle_config_module_1.DrizzleConfigModule.forRoot({ schema: { testTable } }), ConsumerModule],
        })
            .overrideProvider(config_1.ConfigService)
            .useValue({ get: (key) => CONFIG_VALUES[key] })
            .compile();
        const consumer = moduleRef.get(ConsumerService);
        expect(consumer.db).toBeDefined();
        const db = moduleRef.get(drizzle_config_module_1.DRIZZLE_CONNECTION);
        await db.$client.end();
    });
    it('closes the pg.Pool on application shutdown (parity with SequelizeCoreModule.onApplicationShutdown)', async () => {
        // @nestjs/sequelize's SequelizeCoreModule implements onApplicationShutdown and
        // closes the connection; without the same wiring here, every Jest e2e run against
        // a Drizzle-backed app hangs after passing ("Jest did not exit one second after
        // the test run has completed") because the pool's sockets keep the event loop alive.
        const moduleRef = await testing_1.Test.createTestingModule({
            imports: [drizzle_config_module_1.DrizzleConfigModule.forRoot({ schema: { testTable } })],
        })
            .overrideProvider(config_1.ConfigService)
            .useValue({ get: (key) => CONFIG_VALUES[key] })
            .compile();
        const db = moduleRef.get(drizzle_config_module_1.DRIZZLE_CONNECTION);
        const endSpy = jest.spyOn(db.$client, 'end');
        await moduleRef.close();
        expect(endSpy).toHaveBeenCalledTimes(1);
    });
    describe('maskedPropertySchemas option (guard-masked-properties-in-query-dsl, task 7.3)', () => {
        afterEach(() => {
            (0, masked_property_registry_1.registerMaskedPropertySchemas)({});
        });
        it('forRoot({ maskedPropertySchemas }) populates the masked-property registry', async () => {
            const testSchema = [
                { name: 'id', type: 'id', nullable: false },
                { name: 'secretField', type: 'secret', nullable: true },
            ];
            const moduleRef = await testing_1.Test.createTestingModule({
                imports: [
                    drizzle_config_module_1.DrizzleConfigModule.forRoot({
                        schema: { testTable },
                        maskedPropertySchemas: { TestAggregate: testSchema },
                    }),
                ],
            })
                .overrideProvider(config_1.ConfigService)
                .useValue({ get: (key) => CONFIG_VALUES[key] })
                .compile();
            expect((0, masked_property_registry_1.getRegisteredAggregateNames)()).toEqual(['TestAggregate']);
            const db = moduleRef.get(drizzle_config_module_1.DRIZZLE_CONNECTION);
            await db.$client.end();
        });
        it('forRoot with no maskedPropertySchemas leaves the registry empty (additive, no consumer breakage)', async () => {
            (0, masked_property_registry_1.registerMaskedPropertySchemas)({ Stale: [] });
            const moduleRef = await testing_1.Test.createTestingModule({
                imports: [drizzle_config_module_1.DrizzleConfigModule.forRoot({ schema: { testTable } })],
            })
                .overrideProvider(config_1.ConfigService)
                .useValue({ get: (key) => CONFIG_VALUES[key] })
                .compile();
            expect((0, masked_property_registry_1.getRegisteredAggregateNames)()).toEqual([]);
            const db = moduleRef.get(drizzle_config_module_1.DRIZZLE_CONNECTION);
            await db.$client.end();
        });
    });
});
//# sourceMappingURL=drizzle-config.module.spec.js.map