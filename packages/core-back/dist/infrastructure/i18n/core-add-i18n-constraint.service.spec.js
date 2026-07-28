"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const cache_manager_1 = require("@nestjs/cache-manager");
const config_1 = require("@nestjs/config");
const testing_1 = require("@nestjs/testing");
const types_1 = require("../../domain/types");
const core_add_i18n_constraint_service_1 = require("./core-add-i18n-constraint.service");
const langs = [
    {
        id: '94c893c1-3eb7-4f22-a878-b405c6d42e09',
        name: 'Deutsch',
        image: 'de',
        iso6392: 'de',
        iso6393: 'deu',
        ietf: 'de-DE',
        customCode: null,
        dir: 'RTL',
        sort: 0,
        isActive: false,
    },
    {
        id: '7c4754e7-3363-48ca-af99-632522226b51',
        name: 'English',
        image: 'us',
        iso6392: 'en',
        iso6393: 'eng',
        ietf: 'en-US',
        customCode: null,
        dir: 'RTL',
        sort: 0,
        isActive: false,
    },
    {
        id: '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a',
        name: 'Español',
        image: 'es',
        iso6392: 'es',
        iso6393: 'spa',
        ietf: 'es-ES',
        customCode: null,
        dir: 'RTL',
        sort: 1,
        isActive: true,
    },
    {
        id: '47ecef11-3d7d-426b-967d-31f2f737b65c',
        name: 'Français',
        image: 'fr',
        iso6392: 'fr',
        iso6393: 'fra',
        ietf: 'fr-FR',
        customCode: null,
        dir: 'RTL',
        sort: 0,
        isActive: false,
    },
];
describe('CoreAddI18nConstraintService', () => {
    let service;
    beforeAll(async () => {
        const module = await testing_1.Test.createTestingModule({
            imports: [cache_manager_1.CacheModule.register()],
            providers: [
                core_add_i18n_constraint_service_1.CoreAddI18nConstraintService,
                {
                    provide: cache_manager_1.CACHE_MANAGER,
                    useValue: {
                        get: (key) => (key === 'common/langs' ? langs : null),
                    },
                },
                {
                    provide: config_1.ConfigService,
                    useValue: {
                        get: (key) => (key === 'APP_FALLBACK_LANG' ? 'es' : ''),
                    },
                },
            ],
        }).compile();
        service = module.get(core_add_i18n_constraint_service_1.CoreAddI18nConstraintService);
    });
    describe('main', () => {
        test('CoreAddI18nConstraintService should be defined', () => {
            expect(service).toBeDefined();
        });
        test('should return an QueryStatement with uuid lang pass by parameter', async () => {
            expect(await service.add({}, 'i18NRelation', '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a', {
                searchKeyLang: types_1.CoreSearchKeyLang.ID,
            })).toEqual({
                relations: {
                    i18NRelation: {
                        where: { langId: { eq: '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a' } },
                    },
                },
            });
        });
        test('should return an QueryStatement with iso6392 lang pass by parameter', async () => {
            expect(await service.add({}, 'i18NRelation', 'es')).toEqual({
                relations: {
                    i18NRelation: {
                        where: { langId: { eq: '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a' } },
                    },
                },
            });
        });
        test('should return an QueryStatement with iso6392 lang pass by parameter (2)', async () => {
            expect(await service.add({}, 'i18NRelation', 'en')).toEqual({
                relations: {
                    i18NRelation: {
                        where: { langId: { eq: '7c4754e7-3363-48ca-af99-632522226b51' } },
                    },
                },
            });
        });
        test('should return an QueryStatement with undefined lang pass by parameter and take default lang', async () => {
            expect(await service.add({}, 'i18NRelation', 'xx')).toEqual({
                relations: {
                    i18NRelation: {
                        where: { langId: { eq: '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a' } },
                    },
                },
            });
        });
        test('should return an QueryStatement without lang constraint', async () => {
            expect(await service.add({}, 'i18NRelation', '*')).toEqual({
                relations: { i18NRelation: true },
            });
        });
    });
});
//# sourceMappingURL=core-add-i18n-constraint.service.spec.js.map