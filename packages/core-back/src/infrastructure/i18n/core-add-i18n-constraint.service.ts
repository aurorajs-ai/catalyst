import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cache } from 'cache-manager';
import { QueryStatement, RelationNode, RelationsBlock } from '../../domain/index.js';
import { CoreSearchKeyLang } from '../../domain/types/index.js';

/**
 * F5 D1 cascade (task 3.3) — retyped from the legacy `QueryStatement`
 * (Sequelize-shaped `include: [{association, required, where}]`) to the DSL
 * `QueryStatement` (`relations: Record<string, true | RelationNode>`).
 * This is NOT a mechanical type-rename: `QueryStatement` carries no
 * `include` key at all (design.md: "Carries no ORM-specific keys"), so the
 * body is ported to the `relations` shape. Zero semantic gap remains today
 * except one, unchanged since the port: Sequelize's `required: true` forced
 * an INNER JOIN (excluding parent rows with no matching translation); RQB
 * v2's `with`-shaping has no equivalent — a relation named in `relations` is
 * always LEFT JOIN LATERAL (present-but-null when no match), never a row
 * filter. A future consumer needing "only rows WITH a translation" must
 * express that as a `where` EXISTS-on-parent filter instead, not this
 * relation-shaping helper.
 *
 * `i18nRelationPath` (the second argument) is a relation PATH, dotted when
 * it reaches through an intermediate relation to a sub-record's own
 * companion table (`'country.countryI18n'`, i18n-table-through-relations,
 * T-182). Every segment before the last is walked and, if missing, created
 * as an object relation node; the last segment gets the language filter,
 * exactly like the single-segment (root) case did before this path support
 * existed. A path with no dot is the root case, unchanged.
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
    i18nRelationPath: string,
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
    constraint.relations = constraint.relations ?? {};

    const segments = i18nRelationPath.split('.');
    const companionRelation = segments[segments.length - 1];
    const intermediateSegments = segments.slice(0, -1);

    // Walk (or create) every intermediate relation node, ending on the
    // `RelationsBlock` that should hold the companion relation key. A path
    // with no dot never enters the loop: `parentRelations` stays the root
    // `constraint.relations` and the behaviour is exactly the pre-existing
    // root case.
    let parentRelations: RelationsBlock = constraint.relations;
    for (const segment of intermediateSegments) {
      const existingNode = parentRelations[segment];
      // missing → create `{}`; `true` → replace with `{}` (same meaning,
      // "load it", now able to carry `relations`); object → keep every key
      // it already has.
      const node: RelationNode =
        existingNode && existingNode !== true ? existingNode : {};
      node.relations = node.relations ?? {};
      parentRelations[segment] = node;
      parentRelations = node.relations;
    }

    // if contentLanguage is *, return all languages records
    // value from content-language header
    if (contentLanguage === '*') {
      // if the companion relation is already present, don't overwrite it
      if (!(companionRelation in parentRelations)) {
        parentRelations[companionRelation] = true;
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

    if (!(companionRelation in parentRelations)) {
      // add lang constraint if defined, to only shape this lang's translation row
      parentRelations[companionRelation] = lang ? { where: { langId: { eq: lang.id } } } : true;
    }

    return constraint;
  }
}
