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
Object.defineProperty(exports, "__esModule", { value: true });
exports.CoreGetSearchKeyLangService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const types_1 = require("../types");
let CoreGetSearchKeyLangService = class CoreGetSearchKeyLangService {
    constructor(configService) {
        this.configService = configService;
    }
    get() {
        const appSearchKeyLang = this.configService.get('APP_SEARCH_KEY_LANG');
        if (!Object.values(types_1.CoreSearchKeyLang).includes(appSearchKeyLang)) {
            common_1.Logger.warn('APP_SEARCH_KEY_LANG not found with correct value (iso6392 | iso6393 | ietf) default value iso6392, has been set');
            return types_1.CoreSearchKeyLang.ISO6392;
        }
        return appSearchKeyLang;
    }
};
exports.CoreGetSearchKeyLangService = CoreGetSearchKeyLangService;
exports.CoreGetSearchKeyLangService = CoreGetSearchKeyLangService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], CoreGetSearchKeyLangService);
//# sourceMappingURL=core-get-search-key-lang.service.js.map