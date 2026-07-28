"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GqlHeaders = void 0;
const common_1 = require("@nestjs/common");
const graphql_1 = require("@nestjs/graphql");
exports.GqlHeaders = (0, common_1.createParamDecorator)((_data, context) => {
    const ctx = graphql_1.GqlExecutionContext.create(context);
    return ctx.getContext().req.headers;
});
//# sourceMappingURL=gql-headers.decorator.js.map