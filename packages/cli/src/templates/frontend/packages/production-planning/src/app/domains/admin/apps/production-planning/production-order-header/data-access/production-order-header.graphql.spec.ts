import '@angular/compiler';
import { type Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { mutateProvisionProductionOrderHeaderById } from './production-order-header.graphql';

describe('mutateProvisionProductionOrderHeaderById', () => {
  function fakeApollo(mutateSpy: ReturnType<typeof vi.fn>): Apollo {
    return { mutate: mutateSpy } as unknown as Apollo;
  }

  it('calls apollo.mutate with the id variable', async () => {
    const mutateSpy = vi
      .fn()
      .mockReturnValue(of({ data: { productionPlanningProvisionProductionOrderHeader: true } }));

    await mutateProvisionProductionOrderHeaderById(fakeApollo(mutateSpy), 'header-1');

    expect(mutateSpy).toHaveBeenCalledTimes(1);
    const arg = mutateSpy.mock.calls[0][0];
    expect(arg.variables).toEqual({ id: 'header-1' });
  });

  it('resolves once the mutation completes — no caller reads the raw boolean', async () => {
    const mutateSpy = vi
      .fn()
      .mockReturnValue(of({ data: { productionPlanningProvisionProductionOrderHeader: true } }));

    await expect(
      mutateProvisionProductionOrderHeaderById(fakeApollo(mutateSpy), 'header-1'),
    ).resolves.toBeUndefined();
  });
});
