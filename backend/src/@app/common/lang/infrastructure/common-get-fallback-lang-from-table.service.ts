import { CoreLang } from '@api/graphql.js';
import { CommonDrizzleLangRepository } from '@app/common/lang/infrastructure/drizzle/common-drizzle-lang.repository.js';
import { commonMapLangRowToCoreLang } from '@app/common/lang/shared/index.js';
import { CoreGetFallbackLangService } from '@aurorajs.dev/core-back';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cache } from 'cache-manager';

/**
 * Table adapter for `CoreGetFallbackLangService` (design D2, change
 * centralize-langs). Resolves `APP_FALLBACK_LANG` against `common_lang` by
 * `iso6392`, the same semantics `CoreGetFallbackLangFromJsonService` applies
 * over the static array, and caches under the same `common/fallback-lang`
 * key. Available capability: compiled and tested here, but NOT bound in
 * `@config/lang/lang.providers.ts` yet (that swap is a later, DB-gated task).
 */
@Injectable()
export class CommonGetFallbackLangFromTableService implements CoreGetFallbackLangService {
  constructor(
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly repository: CommonDrizzleLangRepository,
  ) {}

  async get<T>(): Promise<T> {
    // return cached fallback lang
    const lang = await this.cacheManager.get<T>('common/fallback-lang');
    if (lang) return lang;

    // get fallback lang from the table and return cached value once populated
    await this.init();
    return await this.cacheManager.get<T>('common/fallback-lang');
  }

  async init(): Promise<void> {
    await this.cacheManager.set('common/fallback-lang', await this.getTableFallbackLang());
  }

  async getTableFallbackLang(): Promise<CoreLang | undefined> {
    const fallbackLangIso6392 = this.configService.get<string>('APP_FALLBACK_LANG');
    const rows = await this.repository.get({
      queryStatement: { where: { iso6392: { eq: fallbackLangIso6392 } } },
    });
    const row = rows[0];
    return row ? commonMapLangRowToCoreLang(row) : undefined;
  }

  onApplicationBootstrap(): void {
    void this.init();
  }
}
