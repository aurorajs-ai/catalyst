import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { auroraGraphqlErrorHandlerFactory } from './aurora-graphql-error.handler';

// The unit-test builder runs vitest with isolate:false, so spec files share the
// module registry: vi.mock() races against earlier real imports of the handler.
// Spying on the shared toast instance intercepts regardless of load order.
let toastError: ReturnType<typeof vi.spyOn>;

function setup() {
  const translate = vi.fn().mockReturnValue('Something went wrong');
  const injector = Injector.create({
    providers: [{ provide: TranslocoService, useValue: { translate } }],
  });
  const handler = runInInjectionContext(injector, () => auroraGraphqlErrorHandlerFactory());
  return { handler, translate };
}

describe('auroraGraphqlErrorHandlerFactory', () => {
  beforeEach(() => {
    toastError = vi.spyOn(toast, 'error').mockImplementation(() => undefined as never);
  });

  afterEach(() => {
    toastError.mockRestore();
  });

  it('shows a toast for each GraphQL error message', () => {
    const { handler } = setup();

    handler.handleGraphQLErrors([
      { statusCode: 400, message: 'First' },
      { statusCode: 409, message: 'Second' },
    ]);

    expect(toastError).toHaveBeenCalledTimes(2);
    expect(toastError).toHaveBeenNthCalledWith(1, 'First');
    expect(toastError).toHaveBeenNthCalledWith(2, 'Second');
  });

  it('toasts a generic translated message and logs on network error', () => {
    const { handler, translate } = setup();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    handler.handleNetworkError(new Error('boom'), 500);

    expect(translate).toHaveBeenCalledWith('SomethingWentWrong');
    expect(toastError).toHaveBeenCalledWith('Something went wrong');
    expect(consoleError).toHaveBeenCalled();

    consoleError.mockRestore();
  });
});
