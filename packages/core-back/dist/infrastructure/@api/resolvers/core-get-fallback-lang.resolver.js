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
exports.CoreGetFallbackLangResolver = void 0;
const graphql_1 = require("@nestjs/graphql");
const handlers_1 = require("../handlers");
let CoreGetFallbackLangResolver = class CoreGetFallbackLangResolver {
    constructor(handler) {
        this.handler = handler;
    }
    main() {
        return this.handler.main();
    }
};
exports.CoreGetFallbackLangResolver = CoreGetFallbackLangResolver;
__decorate([
    (0, graphql_1.Query)('coreGetFallbackLang'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CoreGetFallbackLangResolver.prototype, "main", null);
exports.CoreGetFallbackLangResolver = CoreGetFallbackLangResolver = __decorate([
    (0, graphql_1.Resolver)(),
    __metadata("design:paramtypes", [handlers_1.CoreGetFallbackLangHandler])
], CoreGetFallbackLangResolver);
//# sourceMappingURL=core-get-fallback-lang.resolver.js.map