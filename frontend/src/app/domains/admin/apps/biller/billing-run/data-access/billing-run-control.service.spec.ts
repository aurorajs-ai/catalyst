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

  it('asks for EVERY error of the run, resolved included, with the customer the row needs to name it', () => {
    // The detail panel is the only screen showing the resolved history, so an `isResolved` filter
    // here would hide it with no other way to reach it.
    service.getErrors('run-1').subscribe();

    const { variables } = apollo.query.mock.calls[0][0];
    expect(variables.query.relations).toEqual({ customer: true });
    expect(variables.query.where).toEqual({ billingRunId: { eq: 'run-1' } });
  });

  it('orders the errors by when they were recorded, newest first', () => {
    // Without an explicit order the server returns none: an UPDATE moves the row inside the heap,
    // so marking one error resolved would shuffle the list under a poll that re-reads every 3s.
    service.getErrors('run-1').subscribe();

    expect(apollo.query.mock.calls[0][0].variables.query.order).toEqual([
      { field: 'recordedAt', dir: 'desc' },
    ]);
  });

  it('reads the stages straight from the server, never from the cache', () => {
    service.getStages('run-1').subscribe();

    expect(apollo.query.mock.calls[0][0].fetchPolicy).toBe('network-only');
  });

  describe('getActiveCycles', () => {
    it('asks only for the ACTIVE cycles of the master, never an inactive one', () => {
      service.getActiveCycles().subscribe();

      const { variables } = apollo.query.mock.calls[0][0];
      expect(variables.query.where).toEqual({ isActive: { eq: true } });
    });

    it('projects each row to the id the launch mutation needs and the code the operator reads', () => {
      apollo.query.mockReturnValueOnce(
        of({
          data: {
            objects: [
              { id: 'cycle-1', code: 'C01', name: 'Cycle 1', isActive: true },
              null,
              { id: 'cycle-2', code: 'C02', name: 'Cycle 2', isActive: true },
            ],
          },
        }),
      );

      let result: unknown;
      service.getActiveCycles().subscribe((value) => (result = value));

      expect(result).toEqual([
        { id: 'cycle-1', code: 'C01' },
        { id: 'cycle-2', code: 'C02' },
      ]);
    });

    it('reads straight from the server, never from the cache', () => {
      service.getActiveCycles().subscribe();

      expect(apollo.query.mock.calls[0][0].fetchPolicy).toBe('network-only');
    });
  });

  describe('findReservingRun', () => {
    it('resolves the pair through the run holding BOTH the cycle and the reserved period', () => {
      service.findReservingRun('202607', 'C01').subscribe();

      const { variables } = apollo.query.mock.calls[0][0];
      expect(variables.query.where).toEqual({
        and: [{ billingCycle: { code: { eq: 'C01' } } }, { reservedPeriod: { eq: '202607' } }],
      });
    });

    it('resolves to null when no run holds the pair', async () => {
      apollo.query.mockReturnValueOnce(of({ data: { objects: [] } }));

      let result: unknown;
      service.findReservingRun('202607', 'C01').subscribe((value) => (result = value));

      expect(result).toBeNull();
    });
  });
});
