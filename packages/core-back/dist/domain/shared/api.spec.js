"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const graphql_1 = require("@nestjs/graphql");
const api_1 = require("./api");
jest.mock('@nestjs/graphql', () => ({
    GqlExecutionContext: {
        create: jest.fn(),
    },
}));
describe('Api', () => {
    describe('getRequestFromExecutionContext', () => {
        test('should return the request from a graphql context', () => {
            const mockReq = { headers: { authorization: 'Bearer token' } };
            const context = {
                getType: jest.fn().mockReturnValue('graphql'),
            };
            graphql_1.GqlExecutionContext.create.mockReturnValue({
                getContext: () => ({ req: mockReq }),
            });
            const result = api_1.Api.getRequestFromExecutionContext(context);
            expect(graphql_1.GqlExecutionContext.create).toHaveBeenCalledWith(context);
            expect(result).toBe(mockReq);
        });
        test('should return the request from an http context', () => {
            const mockReq = { headers: { authorization: 'Bearer token' } };
            const context = {
                getType: jest.fn().mockReturnValue('http'),
                switchToHttp: jest.fn().mockReturnValue({
                    getRequest: () => mockReq,
                }),
            };
            const result = api_1.Api.getRequestFromExecutionContext(context);
            expect(context.switchToHttp).toHaveBeenCalled();
            expect(result).toBe(mockReq);
        });
        test('should return undefined for an unsupported context type', () => {
            const context = {
                getType: jest.fn().mockReturnValue('ws'),
            };
            const result = api_1.Api.getRequestFromExecutionContext(context);
            expect(result).toBeUndefined();
        });
    });
});
//# sourceMappingURL=api.spec.js.map