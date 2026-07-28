"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CurrentAccount = void 0;
const common_1 = require("@nestjs/common");
const graphql_1 = require("@nestjs/graphql");
// normally user is implements for @apps/o-auth/shared/strategies/jwt.strategy.ts in validate method
exports.CurrentAccount = (0, common_1.createParamDecorator)((data = { accountContainer: 'user' }, context) => {
    if (context.getType() === 'graphql') {
        const ctx = graphql_1.GqlExecutionContext.create(context);
        return ctx.getContext().req[data.accountContainer];
    }
    else if (context.getType() === 'http') {
        return context.switchToHttp().getRequest()[data.accountContainer];
    }
});
//# sourceMappingURL=current-account.decorator.js.map