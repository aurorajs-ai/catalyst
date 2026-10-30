import { CoreLang } from '@api/graphql.js';
import { CommonDrizzleLangRepository } from '@app/common/lang/infrastructure/drizzle/common-drizzle-lang.repository.js';
import { commonMapLangRowToCoreLang } from '@app/common/lang/shared/index.js';
import { CoreGetLangsService } from '@aurorajs.dev/core-back';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { Cache } from 'cache-manager';

/**
 * Table adapter for `CoreGetLangsService` (design D2, change centralize-langs).
 * Serves the same `CoreLang[]` shape and the same `common/langs` cache key as
 * `CoreGetLangsFromJsonService` — consumers cannot tell them apart. Available
 * capability: compiled and tested here, but NOT bound in
 * `@config/lang/lang.providers.ts` yet (that swap is a later, DB-gated task).
 */
@Injectable()
export class CommonGetLangsFromTableService implements CoreGetLangsService {
  constructor(
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    private readonly repository: CommonDrizzleLangRepository,
  ) {}

  async get<T>(): Promise<T[]> {
    // return cached langs
    const langs = await this.cacheManager.get<T[]>('common/langs');
    if (langs) return langs;

    // get langs from the table and return cached langs once populated
    await this.init();
    return await this.cacheManager.get<T[]>('common/langs');
  }

  async init(): Promise<void> {
    await this.cacheManager.set('common/langs', await this.getTableLangs());
  }

  async getTableLangs(): Promise<CoreLang[]> {
    const rows = await this.repository.get();
    if (rows.length === 0) {
      throw new Error(
        'CommonLang table is empty — run the common bounded context seed before wiring ' +
          'CommonGetLangsFromTableService (see @app/common/shared/services/common-lang.seeder.ts).',
      );
    }
    return rows.map((row) => commonMapLangRowToCoreLang(row));
  }

  onApplicationBootstrap(): void {
    void this.init();
  }
}
