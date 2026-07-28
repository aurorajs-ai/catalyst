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
exports.KeysetPagination = void 0;
const swagger_1 = require("@nestjs/swagger");
class KeysetPagination {
}
exports.KeysetPagination = KeysetPagination;
__decorate([
    (0, swagger_1.ApiProperty)({
        type: Number,
        description: 'Info about the pagination, if has next page and the cursor to get the next page',
        example: { hasNext: true, nextCursor: 'cursor_value' },
    }),
    __metadata("design:type", Object)
], KeysetPagination.prototype, "pageInfo", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        type: Number,
        description: 'Total records of the query ',
        example: 100,
    }),
    __metadata("design:type", Number)
], KeysetPagination.prototype, "total", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        type: [Object],
        description: 'Rows obtained from the query',
        example: [
            { id: 1, name: 'John', surname: 'Doe' },
            { id: 2, name: 'Mike', surname: 'Tall' },
        ],
    }),
    __metadata("design:type", Array)
], KeysetPagination.prototype, "rows", void 0);
//# sourceMappingURL=keyset-pagination.js.map