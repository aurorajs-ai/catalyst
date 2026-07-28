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
exports.CoreGetContentLanguageObjectService = void 0;
const cache_manager_1 = require("@nestjs/cache-manager");
const common_1 = require("@nestjs/common");
const domain_1 = require("../../domain");
let CoreGetContentLanguageObjectService = class CoreGetContentLanguageObjectService {
    constructor(cacheManager, coreGetSearchKeyLangService) {
        this.cacheManager = cacheManager;
        this.coreGetSearchKeyLangService = coreGetSearchKeyLangService;
    }
    // method that adds the constraint of i18n to the query
    async get(contentLanguage) {
        // get langs from cache manager, previously
        // loaded in coreGetLangs service
        const langs = (await this.cacheManager.get('common/langs')) || [];
        // try get lang from content-language header
        return langs.find((lang) => lang[this.coreGetSearchKeyLangService.get()] === contentLanguage);
    }
};
exports.CoreGetContentLanguageObjectService = CoreGetContentLanguageObjectService;
exports.CoreGetContentLanguageObjectService = CoreGetContentLanguageObjectService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [Object, domain_1.CoreGetSearchKeyLangService])
], CoreGetContentLanguageObjectService);
//# sourceMappingURL=core-get-content-language-object.service.js.map