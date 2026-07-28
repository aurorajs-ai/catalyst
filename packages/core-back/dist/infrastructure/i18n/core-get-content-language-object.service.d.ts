import { Cache } from 'cache-manager';
import { CoreGetSearchKeyLangService } from '../../domain';
export declare class CoreGetContentLanguageObjectService {
    private cacheManager;
    private readonly coreGetSearchKeyLangService;
    constructor(cacheManager: Cache, coreGetSearchKeyLangService: CoreGetSearchKeyLangService);
    get(contentLanguage: string): Promise<{
        id: string;
        iso6392: string;
        iso6393: string;
        ietf: string;
    } | undefined>;
}
//# sourceMappingURL=core-get-content-language-object.service.d.ts.map