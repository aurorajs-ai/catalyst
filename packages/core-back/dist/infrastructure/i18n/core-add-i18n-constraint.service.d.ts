import { ConfigService } from '@nestjs/config';
import { Cache } from 'cache-manager';
import { QueryStatement } from '../../domain';
import { CoreSearchKeyLang } from '../../domain/types';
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
export declare class CoreAddI18nConstraintService {
    private cacheManager;
    private readonly configService;
    constructor(cacheManager: Cache, configService: ConfigService);
    add(constraint: QueryStatement, i18NRelation: string, contentLanguage: string, { searchKeyLang, defineDefaultLanguage, }?: {
        searchKeyLang?: CoreSearchKeyLang;
        defineDefaultLanguage?: boolean;
    }): Promise<QueryStatement>;
}
//# sourceMappingURL=core-add-i18n-constraint.service.d.ts.map