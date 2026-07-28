"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MockSeeder = void 0;
const common_1 = require("@nestjs/common");
const domain_1 = require("../../../domain");
let MockSeeder = class MockSeeder {
    get collectionResponse() {
        return this.collectionSource.map((item) => domain_1.Obj.removeUndefined(item.toDTO()));
    }
};
exports.MockSeeder = MockSeeder;
exports.MockSeeder = MockSeeder = __decorate([
    (0, common_1.Injectable)()
], MockSeeder);
//# sourceMappingURL=mock.seeder.js.map