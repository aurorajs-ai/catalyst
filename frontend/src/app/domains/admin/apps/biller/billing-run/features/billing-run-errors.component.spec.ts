import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  BillerBillingRunErrorStageEnum as ErrorStage,
  type BillerBillingRunError,
  type BillerCustomer,
} from '@src/src/app/aurora.types';
import { BillingRunErrorsComponent } from './billing-run-errors.component';

const RETRY = 'biller.billingRun.retryCustomer';

function makeCustomer(overrides: Partial<BillerCustomer> = {}): BillerCustomer {
  return {
    __typename: 'BillerCustomer',
    id: 'customer-1',
    code: 'C1',
    name: 'Ana',
    surname: 'García',
    isBillingFailureSimulated: false,
    ...overrides,
  } as BillerCustomer;
}

function makeError(overrides: Partial<BillerBillingRunError> = {}): BillerBillingRunError {
  return {
    __typename: 'BillerBillingRunError',
    id: 'err-1',
    billingRunId: 'run-1',
    stage: ErrorStage.CUSTOMER,
    customerId: 'customer-1',
    customer: makeCustomer(),
    jobId: 'job-1',
    attempts: 3,
    error: 'SimulatedFailureError: demo',
    isResolved: false,
    ...overrides,
  } as BillerBillingRunError;
}

describe('BillingRunErrorsComponent', () => {
  let fixture: ComponentFixture<BillingRunErrorsComponent>;

  function setup(errors: BillerBillingRunError[], permissions: string[] = [RETRY]) {
    TestBed.configureTestingModule({
      imports: [
        BillingRunErrorsComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        {
          provide: CurrentAccountService,
          useValue: { hasPermission: (p: string) => permissions.includes(p) },
        },
      ],
    });

    fixture = TestBed.createComponent(BillingRunErrorsComponent);
    fixture.componentRef.setInput('errors', errors);
    fixture.detectChanges();
  }

  function rows(): HTMLElement[] {
    return [...fixture.nativeElement.querySelectorAll('[data-testid="error-row"]')];
  }

  function retryButtons(): HTMLButtonElement[] {
    return [...fixture.nativeElement.querySelectorAll('[data-testid="error-retry"]')];
  }

  it('names the customer, the stage, the attempts and the error text', () => {
    setup([makeError()]);

    const text = rows()[0].textContent ?? '';
    expect(text).toContain('C1');
    expect(text).toContain('Ana');
    expect(text).toContain('3');
    expect(text).toContain('SimulatedFailureError: demo');
    expect(rows()[0].dataset['stage']).toBe(ErrorStage.CUSTOMER);
  });

  it('emits retry with the customer id of the row pressed, and only that one', () => {
    setup([
      makeError({ id: 'err-1', customerId: 'customer-1' }),
      makeError({
        id: 'err-2',
        customerId: 'customer-2',
        customer: makeCustomer({ id: 'customer-2', code: 'C2' }),
      }),
    ]);
    const emitted: unknown[] = [];
    fixture.componentInstance.retry.subscribe((value) => emitted.push(value));

    retryButtons()[1].click();

    expect(emitted).toEqual([{ customerId: 'customer-2' }]);
  });

  it('offers no retry control for an error that is already resolved', () => {
    setup([makeError({ isResolved: true })]);

    expect(retryButtons()).toHaveLength(0);
  });

  it('offers no retry control for an error with no customer to retry', () => {
    setup([makeError({ customerId: null, customer: null })]);

    expect(retryButtons()).toHaveLength(0);
  });

  it('marks a simulated failure as a demonstration', () => {
    setup([makeError({ customer: makeCustomer({ isBillingFailureSimulated: true }) })]);

    expect(rows()[0].querySelector('[data-testid="error-simulated"]')).not.toBeNull();
  });

  it('carries no simulation label on a real failure', () => {
    setup([makeError({ customer: makeCustomer({ isBillingFailureSimulated: false }) })]);

    expect(rows()[0].querySelector('[data-testid="error-simulated"]')).toBeNull();
  });

  it('marks a resolved error as resolved', () => {
    setup([makeError({ isResolved: true })]);

    expect(rows()[0].querySelector('[data-testid="error-resolved"]')).not.toBeNull();
  });

  it('carries no resolved marker on an error still open', () => {
    setup([makeError({ isResolved: false })]);

    expect(rows()[0].querySelector('[data-testid="error-resolved"]')).toBeNull();
  });

  it('lists the errors still open before the resolved ones, whatever order they arrive in', () => {
    // The operator acts on what is still failing; the resolved rows are history below it.
    setup([
      makeError({ id: 'err-resolved', isResolved: true }),
      makeError({ id: 'err-open', isResolved: false }),
    ]);

    expect(rows().map((el) => el.dataset['resolved'])).toEqual(['false', 'true']);
  });

  it('states explicitly that the run has no error at all', () => {
    setup([]);

    expect(rows()).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('[data-testid="errors-empty"]')).not.toBeNull();
    expect(retryButtons()).toHaveLength(0);
  });

  it('offers no retry control without the retryCustomer permission', () => {
    setup([makeError()], []);

    expect(rows()).toHaveLength(1);
    expect(retryButtons()).toHaveLength(0);
  });
});
