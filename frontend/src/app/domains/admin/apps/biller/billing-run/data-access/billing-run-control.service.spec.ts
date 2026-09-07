/**
 * The control plane's reads, at the level of what they ASK the server for.
 *
 * The polling spec doubles this service, so nothing there sees the query statement. A relation that
 * the fragment selects but the statement never requests comes back null, and the screen silently
 * loses the data: measured on the run screen, where the unresolved-error rows showed a bare dash
 * instead of the customer and dropped the simulated-failure label with it.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { BillingRunControlService } from './billing-run-control.service';

const apollo = { query: vi.fn(), mutate: vi.fn() };

describe('BillingRunControlService', () => {
  let service: BillingRunControlService;

  beforeEach(() => {
    apollo.query.mockReturnValue(of({ data: { objects: [] } }));
    apollo.mutate.mockReturnValue(of({ data: {} }));

    TestBed.configureTestingModule({
      providers: [BillingRunControlService, { provide: Apollo, useValue: apollo }],
    });
    service = TestBed.inject(BillingRunControlService);
  });

  afterEach(() => vi.clearAllMocks());

  it('asks for the customer of every unresolved error, which the row needs to name it', () => {
    service.getUnresolvedErrors('run-1').subscribe();

    const { variables } = apollo.query.mock.calls[0][0];
    expect(variables.query.relations).toEqual({ customer: true });
    expect(variables.query.where).toEqual({
      billingRunId: { eq: 'run-1' },
      isResolved: { eq: false },
    });
  });

  it('reads the stages straight from the server, never from the cache', () => {
    service.getStages('run-1').subscribe();

    expect(apollo.query.mock.calls[0][0].fetchPolicy).toBe('network-only');
  });
});
