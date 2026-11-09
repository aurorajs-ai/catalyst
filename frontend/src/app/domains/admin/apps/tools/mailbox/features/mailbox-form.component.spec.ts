/**
 * TDD spec for the secret-template behaviour and the read-only status display of
 * MailboxFormComponent (add-tools-mailbox-catalog, group 8).
 *
 * Covers:
 *   8.1 — selecting a provider fills THAT direction's secret with the get-secret-template result
 *   8.1 — on edit the secret starts empty (write-only) and "reload template" refills it
 *   8.1 — an empty secret in edit mode is dropped from the payload (keep the stored value)
 *   8.1 — statuses are read-only badges, one per configured direction
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ToolsMailbox } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, Subject } from 'rxjs';
import { MailboxFormComponent } from './mailbox-form.component';

const IMAP_TEMPLATE = '{"host":"imap.example.com","port":993,"user":"","password":""}';
const SMTP_TEMPLATE = '{"host":"smtp.example.com","port":587}';

const templates: Record<string, string> = {
  'INBOUND:IMAP': IMAP_TEMPLATE,
  'OUTBOUND:SMTP': SMTP_TEMPLATE,
  'INBOUND:MICROSOFT_365': '{"tenantId":""}',
};

function makeMailbox(overrides: Partial<ToolsMailbox> = {}): ToolsMailbox {
  return {
    __typename: 'ToolsMailbox',
    id: 'mb-1',
    rowId: 1,
    name: 'Supplier invoices',
    address: 'invoices@example.com',
    inboundProvider: null,
    inboundStatus: null,
    outboundProvider: null,
    outboundStatus: null,
    ...overrides,
  } as ToolsMailbox;
}

const apolloQuery = vi.fn();

describe('MailboxFormComponent — secret template and status (TDD 8.1)', () => {
  let fixture: ComponentFixture<MailboxFormComponent>;
  let component: MailboxFormComponent;

  function create(mode: 'new' | 'edit', initial: ToolsMailbox | null = null) {
    fixture = TestBed.createComponent(MailboxFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', mode);
    fixture.componentRef.setInput('initial', initial);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    apolloQuery.mockImplementation(
      (options: { variables: { direction: string; provider: string } }) =>
        of({
          data: {
            toolsGetSecretTemplateMailbox: {
              template: templates[`${options.variables.direction}:${options.variables.provider}`],
            },
          },
        }),
    );
    await TestBed.configureTestingModule({
      imports: [
        MailboxFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [{ provide: Apollo, useValue: { query: apolloQuery } }],
    }).compileComponents();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ── provider selection fills the template ─────────────────────────────────

  it('selecting an inbound provider asks for the INBOUND template of that provider and fills inboundSecret', async () => {
    create('new');

    await component.onProviderChange('inbound', 'IMAP');

    expect(apolloQuery).toHaveBeenCalledTimes(1);
    expect(apolloQuery.mock.calls[0][0].variables).toEqual({
      direction: 'INBOUND',
      provider: 'IMAP',
    });
    expect(component.signalForm.inboundSecret().value()).toBe(IMAP_TEMPLATE);
  });

  it('selecting an outbound provider fills ONLY outboundSecret', async () => {
    create('new');

    await component.onProviderChange('outbound', 'SMTP');

    expect(apolloQuery.mock.calls[0][0].variables).toEqual({
      direction: 'OUTBOUND',
      provider: 'SMTP',
    });
    expect(component.signalForm.outboundSecret().value()).toBe(SMTP_TEMPLATE);
    expect(component.signalForm.inboundSecret().value()).toBe('');
  });

  it('marks the form dirty once the template is filled, so Save becomes available', async () => {
    create('new');
    expect(component.signalForm().dirty()).toBe(false);

    await component.onProviderChange('inbound', 'IMAP');

    expect(component.signalForm().dirty()).toBe(true);
  });

  it('does not ask for a template when the provider did not change from the loaded record', async () => {
    create('edit', makeMailbox({ inboundProvider: 'IMAP' as ToolsMailbox['inboundProvider'] }));

    await component.onProviderChange('inbound', 'IMAP');

    expect(apolloQuery).not.toHaveBeenCalled();
    expect(component.signalForm.inboundSecret().value()).toBe('');
  });

  it('ignores a late template of a provider that is no longer the selected one', async () => {
    const pending = new Subject<unknown>();
    apolloQuery.mockReturnValueOnce(pending);
    create('new');

    const first = component.onProviderChange('inbound', 'IMAP');
    await component.onProviderChange('inbound', 'MICROSOFT_365');
    pending.next({ data: { toolsGetSecretTemplateMailbox: { template: IMAP_TEMPLATE } } });
    pending.complete();
    await first;

    expect(component.signalForm.inboundSecret().value()).toBe('{"tenantId":""}');
  });

  // ── write-only secret on edit + reload ────────────────────────────────────

  it('starts the secrets EMPTY on edit, whatever the record carries', () => {
    create(
      'edit',
      makeMailbox({
        inboundProvider: 'IMAP' as ToolsMailbox['inboundProvider'],
        inboundSecret: 'masked-or-stored',
        outboundProvider: 'SMTP' as ToolsMailbox['outboundProvider'],
        outboundSecret: 'masked-or-stored',
      }),
    );

    expect(component.signalForm.inboundSecret().value()).toBe('');
    expect(component.signalForm.outboundSecret().value()).toBe('');
  });

  it('reloadTemplate refills the secret with the template of the CURRENT provider', async () => {
    create('edit', makeMailbox({ inboundProvider: 'IMAP' as ToolsMailbox['inboundProvider'] }));

    await component.reloadTemplate('inbound');

    expect(apolloQuery.mock.calls[0][0].variables).toEqual({
      direction: 'INBOUND',
      provider: 'IMAP',
    });
    expect(component.signalForm.inboundSecret().value()).toBe(IMAP_TEMPLATE);
  });

  it('reloadTemplate does nothing while the direction has no provider', async () => {
    create('edit', makeMailbox());

    await component.reloadTemplate('inbound');

    expect(apolloQuery).not.toHaveBeenCalled();
    expect(component.signalForm.inboundSecret().value()).toBe('');
  });

  it('renders the secrets as multi-line text areas, never as password inputs', () => {
    create('edit', makeMailbox());

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('textarea#inboundSecret')).not.toBeNull();
    expect(el.querySelector('textarea#outboundSecret')).not.toBeNull();
    expect(el.querySelector('aurora-password-input')).toBeNull();
    expect(el.querySelector('input[type=password]')).toBeNull();
  });

  it('renders one reload-template button per direction', () => {
    create('edit', makeMailbox());

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('button[data-action="reload-inbound-template"]')).not.toBeNull();
    expect(el.querySelector('button[data-action="reload-outbound-template"]')).not.toBeNull();
  });

  // ── payload ───────────────────────────────────────────────────────────────

  it('edit mode: an empty secret is dropped from the payload (keeps the stored value)', async () => {
    create('edit', makeMailbox({ inboundProvider: 'IMAP' as ToolsMailbox['inboundProvider'] }));
    component.signalForm.name().value.set('Renamed');
    const saved: unknown[] = [];
    component.save.subscribe((payload) => saved.push(payload));

    component.submit();
    await fixture.whenStable();

    expect(saved).toHaveLength(1);
    const payload = saved[0] as Record<string, unknown>;
    expect(payload).not.toHaveProperty('inboundSecret');
    expect(payload).not.toHaveProperty('outboundSecret');
    expect(payload['name']).toBe('Renamed');
  });

  it('edit mode: a filled secret travels in the payload', async () => {
    create('edit', makeMailbox({ inboundProvider: 'IMAP' as ToolsMailbox['inboundProvider'] }));
    await component.reloadTemplate('inbound');
    const saved: unknown[] = [];
    component.save.subscribe((payload) => saved.push(payload));

    component.submit();
    await fixture.whenStable();

    expect((saved[0] as Record<string, unknown>)['inboundSecret']).toBe(IMAP_TEMPLATE);
  });

  it('never sends a status: statuses are server-maintained', async () => {
    create('edit', makeMailbox({ inboundStatus: 'VERIFIED' as ToolsMailbox['inboundStatus'] }));
    component.signalForm.name().value.set('Renamed');
    const saved: unknown[] = [];
    component.save.subscribe((payload) => saved.push(payload));

    component.submit();
    await fixture.whenStable();

    const payload = saved[0] as Record<string, unknown>;
    expect(payload).not.toHaveProperty('inboundStatus');
    expect(payload).not.toHaveProperty('outboundStatus');
  });

  // ── read-only status per direction ────────────────────────────────────────

  it('shows the status badge of each CONFIGURED direction and nothing for the other one', () => {
    create(
      'edit',
      makeMailbox({
        inboundProvider: 'IMAP' as ToolsMailbox['inboundProvider'],
        inboundStatus: 'CONNECTION_ERROR' as ToolsMailbox['inboundStatus'],
      }),
    );

    const el = fixture.nativeElement as HTMLElement;
    const inbound = el.querySelector('[data-testid="inbound-status"]');
    expect(inbound?.getAttribute('data-status')).toBe('CONNECTION_ERROR');
    expect(el.querySelector('[data-testid="outbound-status"]')).toBeNull();
  });

  it('shows the outbound status independently of the inbound one', () => {
    create(
      'edit',
      makeMailbox({
        inboundStatus: 'VERIFIED' as ToolsMailbox['inboundStatus'],
        outboundStatus: 'CONFIGURED' as ToolsMailbox['outboundStatus'],
      }),
    );

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="inbound-status"]')?.getAttribute('data-status')).toBe(
      'VERIFIED',
    );
    expect(el.querySelector('[data-testid="outbound-status"]')?.getAttribute('data-status')).toBe(
      'CONFIGURED',
    );
  });

  it('the status badges are not form controls', () => {
    create('edit', makeMailbox({ inboundStatus: 'VERIFIED' as ToolsMailbox['inboundStatus'] }));

    const badge = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="inbound-status"]',
    );
    expect(badge?.matches('input, select, textarea, button')).toBe(false);
  });

  // -- edited secret and unsaved-test input per direction (D7) ----------------

  /** Types into a secret textarea like a user does, so the field becomes dirty. */
  function typeSecret(direction: 'inbound' | 'outbound', text: string): void {
    const textarea = (fixture.nativeElement as HTMLElement).querySelector<HTMLTextAreaElement>(
      `textarea#${direction}Secret`,
    )!;
    textarea.value = text;
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  const configured = () =>
    makeMailbox({
      inboundProvider: 'IMAP' as ToolsMailbox['inboundProvider'],
      outboundProvider: 'SMTP' as ToolsMailbox['outboundProvider'],
    });

  it('both secretEdited computeds are false on load', () => {
    create('edit', configured());

    expect(component.inboundSecretEdited()).toBe(false);
    expect(component.outboundSecretEdited()).toBe(false);
  });

  it('typing in one direction edits ONLY that direction', () => {
    create('edit', configured());

    typeSecret('inbound', '{"host":"h"}');

    expect(component.inboundSecretEdited()).toBe(true);
    expect(component.outboundSecretEdited()).toBe(false);
  });

  it('loading a template marks that direction as edited', async () => {
    create('new');

    await component.onProviderChange('outbound', 'SMTP');

    expect(component.outboundSecretEdited()).toBe(true);
    expect(component.inboundSecretEdited()).toBe(false);
  });

  it('emptying the field (or leaving only whitespace) is not an edit', () => {
    create('edit', configured());
    typeSecret('outbound', '{"host":"h"}');

    typeSecret('outbound', '');
    expect(component.outboundSecretEdited()).toBe(false);

    typeSecret('outbound', '  ');
    expect(component.outboundSecretEdited()).toBe(false);
  });

  it('a reseed with a new record resets both edited states', () => {
    create('edit', configured());
    typeSecret('inbound', '{"host":"h"}');
    typeSecret('outbound', '{"host":"s"}');

    fixture.componentRef.setInput('initial', { ...configured(), name: 'Reloaded' });
    fixture.detectChanges();

    expect(component.inboundSecretEdited()).toBe(false);
    expect(component.outboundSecretEdited()).toBe(false);
  });

  it('unsaved test inputs carry the direction provider, its secret and the form address', () => {
    create('edit', configured());
    component.signalForm.address().value.set('typed@example.com');
    typeSecret('inbound', '{"host":"imap"}');
    typeSecret('outbound', '{"host":"smtp"}');

    expect(component.unsavedInboundTestInput()).toEqual({
      provider: 'IMAP',
      secret: '{"host":"imap"}',
      address: 'typed@example.com',
    });
    expect(component.unsavedOutboundTestInput()).toEqual({
      provider: 'SMTP',
      secret: '{"host":"smtp"}',
      address: 'typed@example.com',
    });
  });

  it('an unsaved test input is null while its direction has no provider', () => {
    create('new');
    typeSecret('inbound', '{"host":"imap"}');

    expect(component.unsavedInboundTestInput()).toBeNull();
    expect(component.unsavedOutboundTestInput()).toBeNull();
  });

  it('shows the statuses of the refreshed record without touching the typed edits', () => {
    create('edit', {
      ...configured(),
      inboundStatus: 'CONFIGURED' as ToolsMailbox['inboundStatus'],
    });
    component.signalForm.name().value.set('Edited name');
    typeSecret('inbound', '{"host":"typed"}');

    fixture.componentRef.setInput('refreshed', {
      ...configured(),
      inboundStatus: 'VERIFIED' as ToolsMailbox['inboundStatus'],
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="inbound-status"]')?.getAttribute('data-status')).toBe(
      'VERIFIED',
    );
    expect(component.signalForm.name().value()).toBe('Edited name');
    expect(component.inboundSecretEdited()).toBe(true);
  });
});
