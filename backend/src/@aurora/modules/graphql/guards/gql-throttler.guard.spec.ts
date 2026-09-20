import type { Mock } from 'vitest';
import { ExecutionContext } from '@nestjs/common';

vi.mock('@aurorajs.dev/core-back', () => ({
  Api: { getRequestFromExecutionContext: vi.fn() },
}));

import { Api } from '@aurorajs.dev/core-back';
import { GqlThrottlerGuard } from './gql-throttler.guard.js';

type RequestResponse = { req: Record<string, unknown>; res: Record<string, unknown> };

describe('GqlThrottlerGuard', () => {
  afterEach(() => vi.clearAllMocks());

  // getRequestResponse is protected; instantiate without the ThrottlerGuard constructor deps
  // (the override does not touch them) and access the method through a narrowed cast.
  const callGetRequestResponse = (context: ExecutionContext): RequestResponse => {
    const guard = Object.create(GqlThrottlerGuard.prototype) as {
      getRequestResponse: (c: ExecutionContext) => RequestResponse;
    };
    return guard.getRequestResponse(context);
  };

  it('resolves { req, res } from the dual-context request via Api.getRequestFromExecutionContext', () => {
    const res = { setHeader: vi.fn() };
    const req = { ip: '203.0.113.7', res };
    (Api.getRequestFromExecutionContext as Mock).mockReturnValue(req);

    const result = callGetRequestResponse({} as ExecutionContext);

    expect(Api.getRequestFromExecutionContext).toHaveBeenCalledTimes(1);
    expect(result.req).toBe(req);
    expect(result.res).toBe(res);
  });
});
