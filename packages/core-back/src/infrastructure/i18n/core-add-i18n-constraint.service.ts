import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cache } from 'cache-manager';
import { QueryStatement } from '../../domain/index.js';
import { CoreSearchKeyLang } from '../../domain/types/index.js';

/**
 * F5 D1 cascade (task 3.3) — retyped from the legacy `QueryStatement`
 * (Sequelize-shaped `include: [{association, required, where}]`) to the DSL
 * `QueryStatement` (`relations: Record<string, true | RelationNode>`).
 * This is NOT a mechanical type-rename: `QueryStatement` carries no
 * `include` key at all (design.md: "Carries no ORM-specific keys"), so the
 * body is ported to the `relations` shape. Confirmed UNUSED today (no
 * `.add(...)` call site in the consumer backend — only registered as a
 * provider in `shared.module.ts`) — zero blast radius for the one semantic
 * gap this port cannot close: Sequelize's `required: true` forced an INNER
 * JOIN (excluding parent rows with no matching translation); RQB v2's
 * `with`-shaping has no equivalent — a relation named in `relations` is
 * always LEFT JOIN LATERAL (present-but-null when no match), never a row
 * filter. A future consumer needing "only rows WITH a translation" must
 * express that as a `where` EXISTS-on-parent filter instead, not this
 * relation-shaping helper.
 */
@Injectable()
export class CoreAddI18nConstraintService {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
  ) {}

  // method that adds the constraint of i18n to the query
  public async add(
    constraint: QueryStatement,
    i18NRelation: string,
    contentLanguage: string,
    {
      searchKeyLang = CoreSearchKeyLang.ISO6392,
      defineDefaultLanguage = true,
    }: {
      searchKeyLang?: CoreSearchKeyLang;
      defineDefaultLanguage?: boolean;
    } = {},
  ): Promise<QueryStatement> {
    if (!constraint) constraint = {};

    const relations = constraint.relations ?? {};

    // if contentLanguage is *, return all languages records
    // value from content-language header
    if (contentLanguage === '*') {
      // if i18n relation is already present, don't overwrite it
      if (!(i18NRelation in relations)) {
        constraint.relations = { ...relations, [i18NRelation]: true };
      }

      return constraint;
    }

    // get langs from cache manager, previously
    // loaded in coreGetLangs service
    const langs: {
      id: string;
      iso6392: string;
      iso6393: string;
      ietf: string;
    }[] = (await this.cacheManager.get('common/langs')) || [];

    // try get lang from content-language header
    let lang = langs.find((lang) => lang[searchKeyLang] === contentLanguage);

    // if lang is not defined, try get lang from APP_FALLBACK_LANG .env variable
    // to get object from this lang
    if (!lang && defineDefaultLanguage) {
      lang = langs.find(
        (lang) =>
          lang[CoreSearchKeyLang.ISO6392] === this.configService.get<string>('APP_FALLBACK_LANG'),
      );
    }

    // error if lang is not defined and should be defined default language APP_FALLBACK_LANG
    if (!lang && defineDefaultLanguage) {
      throw new InternalServerErrorException(
        'APP_FALLBACK_LANG must be defined in iso6392 lang code format in .env file, not found contentLanguage: ',
        contentLanguage,
      );
    }

    if (!(i18NRelation in relations)) {
      // add lang constraint if defined, to only shape this lang's translation row
      constraint.relations = {
        ...relations,
        [i18NRelation]: lang ? { where: { langId: { eq: lang.id } } } : true,
      };
    }

    return constraint;
  }
}
