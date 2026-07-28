"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GqlRequest = void 0;
const common_1 = require("@nestjs/common");
const graphql_1 = require("@nestjs/graphql");
exports.GqlRequest = (0, common_1.createParamDecorator)((_data, context) => {
    const ctx = graphql_1.GqlExecutionContext.create(context);
    return ctx.getContext().req;
});
//# sourceMappingURL=gql-request.decorator.js.map