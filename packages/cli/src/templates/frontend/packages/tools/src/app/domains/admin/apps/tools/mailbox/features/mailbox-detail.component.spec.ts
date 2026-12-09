/**
 * Spec of the connection-test buttons of MailboxDetailComponent (add-tools-unsaved-secret-
 * connection-test, D7). Renders the REAL detail, form and shell; only Apollo, the route and the
 * router are stubbed.
 *
 * Covers:
 *   - both buttons show in create and edit mode and stay enabled on a dirty form
 *   - each direction decides ALONE between the stateless test (secret edited) and the id-based one
 *   - a direction without provider, or in create mode without an edited secret, is disabled
 *   - the outbound test still asks for the recipient before sending anything
 *   - an id-based test refreshes the shown statuses WITHOUT reseeding the form
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ToolsMailbox } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import MailboxDetailComponent from './mailbox-detail.component';
import { MailboxFormComponent } from './mailbox-form.component';
import { MailboxTestOutboundDialogComponent } from './mailbox-test-outbound-dialog.component';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function makeMailbox(overrides: Partial<ToolsMailbox> = {}): ToolsMailbox {
  return {
    __typename: 'ToolsMailbox',
    id: 'mb-1',
    rowId: 1,
    name: 'Supplier invoices',
    address: 'invoices@example.com',
    inboundProvider: 'IMAP',
    inboundStatus: 'CONFIGURED',
    outboundProvider: 'SMTP',
    outboundStatus: 'CONFIGURED',
    ...overrides,
  } as unknown as ToolsMailbox;
}

const operationName = (options: { mutation: { definitions: unknown[] } }): string =>
  (
    options.mutation.definitions[0] as {
      selectionSet: { selections: { name: { value: string } }[] };
    }
  ).selectionSet.selections[0].name.value;

const apollo = { query: vi.fn(), mutate: vi.fn() };

describe('MailboxDetailComponent — connection tests (D7)', () => {
  let fixture: ComponentFixture<MailboxDetailComponent>;

  function create(mode: 'new' | 'edit', item: ToolsMailbox | null = null) {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { data: { mode, item } } } });
    fixture = TestBed.createComponent(MailboxDetailComponent);
    fixture.detectChanges();
  }

  const form = () =>
    fixture.debugElement.query(By.directive(MailboxFormComponent))
      .componentInstance as MailboxFormComponent;

  const button = (action: 'test-inbound' | 'test-outbound') =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      `button[data-action="${action}"]`,
    )!;

  function typeSecret(direction: 'inbound' | 'outbound', text: string): void {
    const textarea = (fixture.nativeElement as HTMLElement).querySelector<HTMLTextAreaElement>(
      `textarea#${direction}Secret`,
    )!;
    textarea.value = text;
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  }

  async function click(action: 'test-inbound' | 'test-outbound'): Promise<void> {
    button(action).click();
    await settle();
  }

  /** Emits what the recipient dialog emits when the user confirms a valid address. */
  async function confirmRecipient(recipient: string): Promise<void> {
    fixture.debugElement
      .query(By.directive(MailboxTestOutboundDialogComponent))
      .triggerEventHandler('confirmed', recipient);
    await settle();
  }

  const mutationsCalled = () => apollo.mutate.mock.calls.map((call) => operationName(call[0]));

  beforeEach(() => {
    // The Spartan select observes its trigger size; jsdom has no ResizeObserver.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      },
    );
    apollo.mutate.mockImplementation((options) => {
      const name = operationName(options);
      return of({ data: { [name]: { success: true, errorCode: null } } });
    });
    apollo.query.mockReturnValue(
      of({
        data: {
          object: makeMailbox({
            inboundStatus: 'VERIFIED' as ToolsMailbox['inboundStatus'],
            outboundStatus: 'VERIFIED' as ToolsMailbox['outboundStatus'],
          }),
        },
      }),
    );
    TestBed.configureTestingModule({
      imports: [
        MailboxDetailComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: Apollo, useValue: apollo },
      ],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('create mode: both buttons show, disabled without provider and edited secret', () => {
    create('new');

    expect(button('test-inbound').disabled).toBe(true);
    expect(button('test-outbound').disabled).toBe(true);

    form().signalForm.inboundProvider().value.set('IMAP');
    fixture.detectChanges();
    expect(button('test-inbound').disabled).toBe(true); // provider but no secret yet

    typeSecret('inbound', '{"host":"h"}');
    expect(button('test-inbound').disabled).toBe(false);
    expect(button('test-outbound').disabled).toBe(true); // the other direction decides alone
  });

  it('create mode: the inbound test sends provider, secret and address of the form', async () => {
    create('new');
    form().signalForm.address().value.set('typed@example.com');
    form().signalForm.inboundProvider().value.set('IMAP');
    typeSecret('inbound', '{"host":"typed"}');

    await click('test-inbound');

    expect(mutationsCalled()).toEqual(['toolsTestUnsavedInboundConnectionMailbox']);
    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({
      payload: { provider: 'IMAP', secret: '{"host":"typed"}', address: 'typed@example.com' },
    });
  });

  it('edit mode: the buttons stay enabled on a dirty form', () => {
    create('edit', makeMailbox());
    form().signalForm.name().value.set('Renamed');
    form().signalForm.name().markAsDirty();
    fixture.detectChanges();

    expect(form().signalForm().dirty()).toBe(true);
    expect(button('test-inbound').disabled).toBe(false);
    expect(button('test-outbound').disabled).toBe(false);
  });

  it('edit mode: a direction without provider in the form is disabled', () => {
    create('edit', makeMailbox({ outboundProvider: null }));

    expect(button('test-inbound').disabled).toBe(false);
    expect(button('test-outbound').disabled).toBe(true);
  });

  it('each direction decides alone: edited inbound goes stateless, unedited outbound by id', async () => {
    create('edit', makeMailbox());
    typeSecret('inbound', '{"host":"typed"}');

    await click('test-inbound');
    expect(mutationsCalled()).toEqual(['toolsTestUnsavedInboundConnectionMailbox']);
    expect(apollo.query).not.toHaveBeenCalled(); // a stateless test changes no status

    await click('test-outbound');
    expect(mutationsCalled()).toEqual(['toolsTestUnsavedInboundConnectionMailbox']); // dialog pending

    await confirmRecipient('ops@example.com');
    expect(mutationsCalled()).toEqual([
      'toolsTestUnsavedInboundConnectionMailbox',
      'toolsTestOutboundConnectionMailbox',
    ]);
    expect(apollo.mutate.mock.calls[1][0].variables).toEqual({
      payload: { id: 'mb-1', recipient: 'ops@example.com' },
    });
  });

  it('edited outbound secret: asks for the recipient, then sends the stateless test', async () => {
    create('edit', makeMailbox());
    typeSecret('outbound', '{"host":"smtp"}');

    await click('test-outbound');
    expect(mutationsCalled()).toEqual([]); // nothing is sent before the recipient is given

    await confirmRecipient('ops@example.com');
    expect(mutationsCalled()).toEqual(['toolsTestUnsavedOutboundConnectionMailbox']);
    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({
      payload: {
        provider: 'SMTP',
        secret: '{"host":"smtp"}',
        address: 'invoices@example.com',
        recipient: 'ops@example.com',
      },
    });
  });

  it('id-based inbound test: refreshes the shown statuses and keeps the unsaved edits', async () => {
    create('edit', makeMailbox());
    form().signalForm.name().value.set('Renamed');
    form().signalForm.name().markAsDirty();
    fixture.detectChanges();

    await click('test-inbound');

    expect(mutationsCalled()).toEqual(['toolsTestInboundConnectionMailbox']);
    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({ payload: { id: 'mb-1' } });
    expect(apollo.query).toHaveBeenCalledTimes(1);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="inbound-status"]')?.getAttribute('data-status')).toBe(
      'VERIFIED',
    );
    expect(form().signalForm.name().value()).toBe('Renamed');
    expect(form().signalForm().dirty()).toBe(true);
  });
});
