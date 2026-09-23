import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cache } from 'cache-manager';
import {
  DEFAULT_MAX_DEPTH,
  LOGICAL_OPERATOR,
  OrderClause,
  QueryStatement,
  RelationNode,
  RelationsBlock,
  WhereClause,
} from '../../domain/index.js';
import { CoreSearchKeyLang } from '../../domain/types/index.js';

/**
 * Mutable memo shared across every recursive `rewriteWhereTree` call (and both statements) inside
 * ONE `rewriteI18nFieldReferences` invocation, so `resolveLangIdLazily` resolves the request
 * language at most once per call, only once a translated field reference is actually found.
 */
interface LangIdBox {
  promise?: Promise<string | undefined>;
}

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
 * companion table (e.g. `'country.countryI18n'`). Every segment before the
 * last is walked and, if missing, created as an object relation node; the
 * last segment gets the language filter. A path with no dot targets the
 * aggregate's own companion relation.
 *
 * `rewriteI18nFieldReferences` (openspec change `i18n-table-search-and-sort`, design D1-D4) is the
 * companion operation for search/sort: `add()` only shapes WHICH translation row loads, it never
 * touches a client's `where`/`order`. A client keeps using the field name it reads after the
 * flatten (`name`, or `country.name` through a relation) — it never learns the companion table
 * exists or its own language resolution — so the framework rewrites that reference into
 * `countryI18n.name` (root) or `country.countryI18n.name` (through a relation), in the SAME
 * request language `add()` resolves. The where-tree walk (nested `and`/`or`/`not`, several
 * translated fields collapsing into one companion node, a client's own companion filter combined
 * rather than overwritten) is generic logic that would otherwise be regenerated, untested as logic,
 * into every `table`-i18n read handler — it lives and is tested once here instead (golden rule 1:
 * the generated handler only states WHICH fields are translated, taken from the YAML).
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

    // An explicit client node is extended, never replaced, so a client
    // `where` on an intermediate relation keeps narrowing what it loads.
    let parentRelations: RelationsBlock = constraint.relations;
    for (const segment of intermediateSegments) {
      const existingNode = parentRelations[segment];
      // missing → create `{}`; `true` → replace with `{}` (same meaning,
      // "load it", now able to carry `relations`); object → keep every key
      // it already has.
      const node: RelationNode = existingNode && existingNode !== true ? existingNode : {};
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

    const langId = await this.resolveLangId(contentLanguage, {
      searchKeyLang,
      defineDefaultLanguage,
    });

    if (!(companionRelation in parentRelations)) {
      // add lang constraint if defined, to only shape this lang's translation row
      parentRelations[companionRelation] = langId ? { where: { langId: { eq: langId } } } : true;
    }

    return constraint;
  }

  /**
   * Turns a client `where`/`order` reference to a `table`-i18n field (the name it reads after the
   * flatten, e.g. `name` or `country.name`) into a reference to the companion relation
   * (`countryI18n.name` / `country.countryI18n.name`), scoped to the request language — the same
   * resolution `add()` uses. Runs on both `queryStatement` and `constraint` (the GraphQL
   * `constraint` argument is client input too, design D3 rule 5) and returns NEW statements: the
   * inputs are never mutated.
   *
   * `i18nRelationPath` has the same format as `add()`'s second argument: every segment before the
   * last names the relation to walk from the root, the last segment is the companion relation
   * label. `i18nFieldNames` is the target's queryable translated field list (masked-on-read types
   * excluded by the caller, design D9/D11).
   *
   * Where rewrite (design D3): walks `and`/`or`/`not` at every level while looking for the node
   * reached by the relation path; at that target node, every key in `i18nFieldNames` is removed and
   * collected into ONE companion node (several translated fields in the same node match the SAME
   * translation row); a `where` subtree under any OTHER relation key is left untouched; an existing
   * client `<label>` key at the target node is combined under `and`, never overwritten. The walk runs
   * BEFORE `QueryDslValidator`, so a shape it does not recognise (`and`/`or` not an array, `not` not
   * an object, a relation key holding a non-object value, …) is left untouched instead of crashing —
   * the same contract `masked-property-query.guard.ts` documents — leaving the validator to produce
   * its own error for it later.
   *
   * Order rewrite (design D4): a top-level `order` clause whose `field` equals the path (`name`, or
   * `country.name` through a relation) is rewritten to route through the companion
   * (`countryI18n.name`, `country.countryI18n.name`); every other clause, and a malformed `order`
   * block or clause, is left untouched. The clause carries no language of its own — `DrizzleCriteria`
   * takes it from the SAME relation node this rewrite (or `add()`) writes into `relations` — so a
   * matching clause is rejected HERE, naming the field the client sent, whenever that node cannot
   * exist: under `Content-Language: *` (no single translation row to sort by, D6), or, through a
   * relation, when the relation itself was not requested (the scope node `add()` writes only then,
   * D7 — checked against `relations` on EITHER statement, the same presence check the generated
   * handler runs before calling `add()`).
   *
   * The request language is resolved AT MOST once per call, and only once a translated field is
   * actually found in either statement's `where` — a statement that never references one never reads
   * the langs cache.
   */
  public async rewriteI18nFieldReferences(
    {
      queryStatement,
      constraint,
    }: { queryStatement?: QueryStatement; constraint?: QueryStatement },
    i18nRelationPath: string,
    i18nFieldNames: string[],
    contentLanguage: string,
  ): Promise<{ queryStatement?: QueryStatement; constraint?: QueryStatement }> {
    const fieldNames = new Set(i18nFieldNames);
    const allLanguages = contentLanguage === '*';
    const langBox: LangIdBox = {};

    const segments = i18nRelationPath.split('.');
    const intermediateSegments = segments.slice(0, -1);
    const relationRequested =
      intermediateSegments.length === 0 ||
      this.isRelationRequested(intermediateSegments[0], queryStatement, constraint);

    const rewrittenQueryStatement = await this.rewriteStatement(
      queryStatement,
      i18nRelationPath,
      fieldNames,
      langBox,
      contentLanguage,
      allLanguages,
      relationRequested,
    );
    const rewrittenConstraint = await this.rewriteStatement(
      constraint,
      i18nRelationPath,
      fieldNames,
      langBox,
      contentLanguage,
      allLanguages,
      relationRequested,
    );

    return { queryStatement: rewrittenQueryStatement, constraint: rewrittenConstraint };
  }

  private async rewriteStatement(
    statement: QueryStatement | undefined,
    i18nRelationPath: string,
    fieldNames: Set<string>,
    langBox: LangIdBox,
    contentLanguage: string,
    allLanguages: boolean,
    relationRequested: boolean,
  ): Promise<QueryStatement | undefined> {
    if (!statement) return statement;

    const segments = i18nRelationPath.split('.');
    const companionRelation = segments[segments.length - 1];
    const intermediateSegments = segments.slice(0, -1);

    const rewritten: QueryStatement = { ...statement };
    if (statement.where !== undefined) {
      rewritten.where = await this.rewriteWhereTree(
        statement.where,
        intermediateSegments,
        companionRelation,
        fieldNames,
        langBox,
        contentLanguage,
        allLanguages,
        0,
      );
    }
    if (Array.isArray(statement.order)) {
      rewritten.order = this.rewriteOrderClauses(
        statement.order,
        intermediateSegments,
        companionRelation,
        fieldNames,
        allLanguages,
        relationRequested,
      );
    }

    return rewritten;
  }

  /**
   * Recursive `where` tree walk (design D3, "Mechanism"). `pathSegments` is what remains of the
   * relation path still to walk before reaching the target node — empty once there. `and`/`or`/
   * `not` fan out with the SAME remaining path at every depth, so a target relation key nested
   * anywhere under a logical connector is still found. Depth-capped at {@link DEFAULT_MAX_DEPTH},
   * like the DSL validator and the masked-property guard: a node past the cap is returned
   * untouched rather than walked further.
   *
   * Runs BEFORE `QueryDslValidator`, on unvalidated client input (same seam as the masked-property
   * guard): `isWalkableObject` gates every recursion, so a node whose TYPE diverges from what the
   * DSL declares (not a plain object — a string, a number, an array in `not`'s place, …) is returned
   * as-is instead of being walked, leaving the validator to reject it with its own path-annotated
   * error later.
   */
  private async rewriteWhereTree(
    node: WhereClause | undefined,
    pathSegments: string[],
    label: string,
    fieldNames: Set<string>,
    langBox: LangIdBox,
    contentLanguage: string,
    allLanguages: boolean,
    depth: number,
  ): Promise<WhereClause | undefined> {
    if (!node) return node;
    if (depth > DEFAULT_MAX_DEPTH) return node;
    if (!this.isWalkableObject(node)) return node;

    const source = node;
    const result: Record<string, unknown> = {};
    const collected: Record<string, unknown> = {};
    let hasCollected = false;

    for (const [key, value] of Object.entries(source)) {
      if (key === LOGICAL_OPERATOR.AND || key === LOGICAL_OPERATOR.OR) {
        result[key] = Array.isArray(value)
          ? await Promise.all(
              value.map((child) =>
                this.rewriteWhereTree(
                  child,
                  pathSegments,
                  label,
                  fieldNames,
                  langBox,
                  contentLanguage,
                  allLanguages,
                  depth + 1,
                ),
              ),
            )
          : value;
        continue;
      }
      if (key === LOGICAL_OPERATOR.NOT) {
        result[key] = await this.rewriteWhereTree(
          value as WhereClause,
          pathSegments,
          label,
          fieldNames,
          langBox,
          contentLanguage,
          allLanguages,
          depth + 1,
        );
        continue;
      }

      if (pathSegments.length > 0) {
        // Walking down to the target node: only the NEXT path segment descends: a `where`
        // subtree under any other relation/field key belongs to another table (design D3 rule 2).
        result[key] =
          key === pathSegments[0]
            ? await this.rewriteWhereTree(
                value as WhereClause,
                pathSegments.slice(1),
                label,
                fieldNames,
                langBox,
                contentLanguage,
                allLanguages,
                depth + 1,
              )
            : value;
        continue;
      }

      // pathSegments is empty: this IS the target node.
      if (fieldNames.has(key)) {
        collected[key] = value;
        hasCollected = true;
        continue;
      }
      result[key] = value;
    }

    if (pathSegments.length === 0 && hasCollected) {
      const companionLeaf: Record<string, unknown> = { ...collected };
      if (!allLanguages) {
        const langId = await this.resolveLangIdLazily(langBox, contentLanguage);
        if (langId !== undefined) companionLeaf.langId = { eq: langId };
      }

      if (label in result) {
        // design D3 rule 3: a client-written companion filter is combined under `and`, never
        // overwritten by the rewrite's own companion node.
        const existing = result[label];
        delete result[label];
        result[LOGICAL_OPERATOR.AND] = [
          ...((result[LOGICAL_OPERATOR.AND] as WhereClause[]) ?? []),
          { [label]: existing } as WhereClause,
          { [label]: companionLeaf } as WhereClause,
        ];
      } else {
        result[label] = companionLeaf;
      }
    }

    return result as WhereClause;
  }

  /**
   * Design D4: a top-level `order` clause whose `field` matches the relation path (bare field name
   * at the root, or `<intermediate>.<field>` through a relation) is rewritten to route through the
   * companion. Every other clause — including a field that merely shares a prefix, or one whose
   * shape diverges from `OrderClause` (not an object, a non-string `field`) — is left untouched, the
   * same "unrecognised shape passes through" contract `rewriteWhereTree` follows.
   *
   * A matching clause is rejected instead of rewritten when the companion it would route through
   * cannot exist: under `Content-Language: *` (design D6 — `add()` writes the companion relation as
   * `true`, with no scoping `where` to select one row), or, through a relation, when that relation
   * was not requested (design D7 — the scope node `add()` writes only then). Both errors name the
   * field the CLIENT sent, never the rewritten companion path, since a client cannot act on an
   * internal name it never wrote.
   */
  private rewriteOrderClauses(
    order: OrderClause[],
    intermediateSegments: string[],
    label: string,
    fieldNames: Set<string>,
    allLanguages: boolean,
    relationRequested: boolean,
  ): OrderClause[] {
    const matchPrefix = intermediateSegments.length > 0 ? `${intermediateSegments.join('.')}.` : '';
    const replacePrefix =
      intermediateSegments.length > 0 ? `${intermediateSegments.join('.')}.${label}.` : `${label}.`;

    return order.map((clause) => {
      const field = this.readStringProperty(clause, 'field');
      if (field === undefined || !field.startsWith(matchPrefix)) return clause;

      const fieldName = field.slice(matchPrefix.length);
      if (fieldName.includes('.') || !fieldNames.has(fieldName)) return clause;

      if (allLanguages) {
        throw new InternalServerErrorException(
          `Cannot sort by "${field}" — a translated field cannot be sorted when every language is ` +
            'requested (Content-Language: *).',
        );
      }
      if (!relationRequested) {
        throw new InternalServerErrorException(
          `Cannot sort by "${field}" — sorting by it requires requesting the ` +
            `"${intermediateSegments[0]}" relation.`,
        );
      }

      return { ...(clause as OrderClause), field: `${replacePrefix}${fieldName}` };
    });
  }

  /**
   * Narrows `unknown` to a walkable PLAIN object — same seam as `masked-property-query.guard.ts`
   * and `isPlainObject` in `query-dsl-validator.ts`. Excludes arrays: `and`/`or` are the only DSL
   * shapes that are legitimately arrays, and they are handled by their own dedicated branch before
   * this guard runs — everywhere else (a `where` root, `not`, a relation key), an array is not a
   * shape `Object.entries` should walk, or it would silently rebuild into an indexed object.
   */
  private isWalkableObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  /** Reads a string property off an otherwise-unknown-shaped value, or `undefined` if it is not one. */
  private readStringProperty(value: unknown, key: string): string | undefined {
    if (!this.isWalkableObject(value)) return undefined;
    const property = value[key];
    return typeof property === 'string' ? property : undefined;
  }

  /** The same `relations` presence check the generated handler runs before calling `add()` — a
   * relation requested on EITHER the client's `queryStatement` or the server's `constraint` counts. */
  private isRelationRequested(
    relationName: string,
    queryStatement: QueryStatement | undefined,
    constraint: QueryStatement | undefined,
  ): boolean {
    return Boolean(
      queryStatement?.relations?.[relationName] || constraint?.relations?.[relationName],
    );
  }

  /**
   * Resolves the request language AT MOST once per `rewriteI18nFieldReferences` call, and only the
   * first time a translated field reference is actually found — `langBox` is the mutable memo shared
   * across every `rewriteWhereTree` recursion (and both statements) in that call. Memoises the
   * IN-FLIGHT PROMISE, not just its resolved value: sibling `and`/`or` children are rewritten
   * concurrently via `Promise.all`, and each runs synchronously up to this call before yielding, so
   * a check-then-await-then-set on a resolved value would let every sibling see "not resolved yet"
   * and each start its own `resolveLangId` call. Storing the promise on first call means every later
   * caller in the same tick awaits the SAME promise instead.
   */
  private resolveLangIdLazily(
    langBox: LangIdBox,
    contentLanguage: string,
  ): Promise<string | undefined> {
    langBox.promise ??= this.resolveLangId(contentLanguage);
    return langBox.promise;
  }

  /**
   * Shared language resolution (design D2): `Content-Language` → the langs cache → optionally
   * `APP_FALLBACK_LANG`. Extracted from `add()`'s own inline logic so `add()` and
   * `rewriteI18nFieldReferences` stay identical — the `*` case (every translation, no `langId`) is
   * handled by each caller BEFORE reaching this method, since it means something different in each
   * ("load every translation" vs "match any translation").
   */
  private async resolveLangId(
    contentLanguage: string,
    {
      searchKeyLang = CoreSearchKeyLang.ISO6392,
      defineDefaultLanguage = true,
    }: {
      searchKeyLang?: CoreSearchKeyLang;
      defineDefaultLanguage?: boolean;
    } = {},
  ): Promise<string | undefined> {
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

    return lang?.id;
  }
}
