"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const masked_property_query_error_1 = require("./masked-property-query.error");
describe('MaskedPropertyQueryError', () => {
    it('is an HttpException with status 403', () => {
        const error = new masked_property_query_error_1.MaskedPropertyQueryError({
            property: 'token',
            aggregate: 'OAuthAccessToken',
        });
        expect(error).toBeInstanceOf(common_1.HttpException);
        expect(error.getStatus()).toBe(403);
    });
    it('the body matches the design D6 shape exactly', () => {
        const error = new masked_property_query_error_1.MaskedPropertyQueryError({
            property: 'token',
            aggregate: 'OAuthAccessToken',
        });
        expect(error.getResponse()).toEqual({
            statusCode: 403,
            error: 'Forbidden',
            message: 'Query on masked property "token" of OAuthAccessToken is not allowed.',
            translation: 'Errors.MaskedPropertyNotQueryable',
            params: { property: 'token', aggregate: 'OAuthAccessToken' },
        });
    });
    it('getStatus() equals body.statusCode', () => {
        const error = new masked_property_query_error_1.MaskedPropertyQueryError({ property: 'password', aggregate: 'IamUser' });
        const body = error.getResponse();
        expect(error.getStatus()).toBe(body.statusCode);
    });
    it('the body carries no fragment of a stored value, no SQL, and no bound parameters', () => {
        const error = new masked_property_query_error_1.MaskedPropertyQueryError({
            property: 'token',
            aggregate: 'OAuthAccessToken',
        });
        const serialized = JSON.stringify(error.getResponse());
        expect(serialized).not.toMatch(/SELECT|INSERT|UPDATE|DELETE|WHERE/i);
        expect(serialized).not.toContain('$1');
    });
});
//# sourceMappingURL=masked-property-query.error.spec.js.map