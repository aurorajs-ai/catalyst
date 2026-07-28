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
exports.CoreGetSearchKeyLangController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const handlers_1 = require("../handlers");
let CoreGetSearchKeyLangController = class CoreGetSearchKeyLangController {
    constructor(handler) {
        this.handler = handler;
    }
    main() {
        return this.handler.main();
    }
};
exports.CoreGetSearchKeyLangController = CoreGetSearchKeyLangController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get search key lang' }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'The record has been successfully returned.',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CoreGetSearchKeyLangController.prototype, "main", null);
exports.CoreGetSearchKeyLangController = CoreGetSearchKeyLangController = __decorate([
    (0, swagger_1.ApiTags)('[core] search key lang'),
    (0, common_1.Controller)('core/search-key-lang'),
    __metadata("design:paramtypes", [handlers_1.CoreGetSearchKeyLangHandler])
], CoreGetSearchKeyLangController);
//# sourceMappingURL=core-get-search-key-lang.controller.js.map