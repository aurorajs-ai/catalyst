import type { Mock } from 'vitest';
import { ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Api } from './api.js';

vi.mock('@nestjs/graphql', () => ({
  GqlExecutionContext: {
    create: vi.fn(),
  },
}));

describe('Api', () => {
  describe('getRequestFromExecutionContext', () => {
    test('should return the request from a graphql context', () => {
      const mockReq = { headers: { authorization: 'Bearer token' } };
      const context = {
        getType: vi.fn().mockReturnValue('graphql'),
      } as unknown as ExecutionContext;

      (GqlExecutionContext.create as Mock).mockReturnValue({
        getContext: () => ({ req: mockReq }),
      });

      const result = Api.getRequestFromExecutionContext(context);

      expect(GqlExecutionContext.create).toHaveBeenCalledWith(context);
      expect(result).toBe(mockReq);
    });

    test('should return the request from an http context', () => {
      const mockReq = { headers: { authorization: 'Bearer token' } };
      const context = {
        getType: vi.fn().mockReturnValue('http'),
        switchToHttp: vi.fn().mockReturnValue({
          getRequest: () => mockReq,
        }),
      } as unknown as ExecutionContext;

      const result = Api.getRequestFromExecutionContext(context);

      expect(context.switchToHttp).toHaveBeenCalled();
      expect(result).toBe(mockReq);
    });

    test('should return undefined for an unsupported context type', () => {
      const context = {
        getType: vi.fn().mockReturnValue('ws'),
      } as unknown as ExecutionContext;

      const result = Api.getRequestFromExecutionContext(context);

      expect(result).toBeUndefined();
    });
  });
});
