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
exports.CoreEnvironmentInformationController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const node_process_1 = require("node:process");
const domain_1 = require("../../../domain");
let CoreEnvironmentInformationController = class CoreEnvironmentInformationController {
    main() {
        const packageFile = (0, domain_1.getPackageFile)();
        return {
            name: packageFile.name,
            version: packageFile.version,
            environment: node_process_1.env.NODE_ENV,
        };
    }
};
exports.CoreEnvironmentInformationController = CoreEnvironmentInformationController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get server environment information' }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Version of server obtained from the package.json file',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CoreEnvironmentInformationController.prototype, "main", null);
exports.CoreEnvironmentInformationController = CoreEnvironmentInformationController = __decorate([
    (0, swagger_1.ApiTags)('[core] environment information'),
    (0, common_1.Controller)('core/environment-information')
], CoreEnvironmentInformationController);
//# sourceMappingURL=core-environment-information.controller.js.map