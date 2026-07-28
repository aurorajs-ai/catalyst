"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContentLanguage = void 0;
const common_1 = require("@nestjs/common");
const graphql_1 = require("@nestjs/graphql");
exports.ContentLanguage = (0, common_1.createParamDecorator)((_data, context) => {
    let request;
    if (context.getType() === 'graphql') {
        request = graphql_1.GqlExecutionContext.create(context).getContext().req;
    }
    else if (context.getType() === 'http') {
        request = context.switchToHttp().getRequest();
    }
    // all headers are lowercase
    return request.headers['content-language'];
});
//# sourceMappingURL=content-language.decorator.js.map