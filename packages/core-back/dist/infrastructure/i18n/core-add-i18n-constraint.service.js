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
exports.CoreAddI18nConstraintService = void 0;
const cache_manager_1 = require("@nestjs/cache-manager");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const types_1 = require("../../domain/types");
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
let CoreAddI18nConstraintService = class CoreAddI18nConstraintService {
    constructor(cacheManager, configService) {
        this.cacheManager = cacheManager;
        this.configService = configService;
    }
    // method that adds the constraint of i18n to the query
    async add(constraint, i18NRelation, contentLanguage, { searchKeyLang = types_1.CoreSearchKeyLang.ISO6392, defineDefaultLanguage = true, } = {}) {
        if (!constraint)
            constraint = {};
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
        const langs = (await this.cacheManager.get('common/langs')) || [];
        // try get lang from content-language header
        let lang = langs.find((lang) => lang[searchKeyLang] === contentLanguage);
        // if lang is not defined, try get lang from APP_FALLBACK_LANG .env variable
        // to get object from this lang
        if (!lang && defineDefaultLanguage) {
            lang = langs.find((lang) => lang[types_1.CoreSearchKeyLang.ISO6392] === this.configService.get('APP_FALLBACK_LANG'));
        }
        // error if lang is not defined and should be defined default language APP_FALLBACK_LANG
        if (!lang && defineDefaultLanguage) {
            throw new common_1.InternalServerErrorException('APP_FALLBACK_LANG must be defined in iso6392 lang code format in .env file, not found contentLanguage: ', contentLanguage);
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
};
exports.CoreAddI18nConstraintService = CoreAddI18nConstraintService;
exports.CoreAddI18nConstraintService = CoreAddI18nConstraintService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [Object, config_1.ConfigService])
], CoreAddI18nConstraintService);
//# sourceMappingURL=core-add-i18n-constraint.service.js.map