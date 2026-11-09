/**
 * TDD spec for the secret-template behaviour and the read-only status display of
 * FileStorageFormComponent (add-tools-file-storage, 8.1).
 *
 * Covers:
 *   - selecting a provider fills the secret with the get-secret-template result
 *   - on edit the secret starts empty (write-only) and "reload template" refills it
 *   - an empty secret in edit mode is OMITTED from the payload (the column is NOT NULL with
 *     minLength 1, so '' would be a 400)
 *   - the status is a read-only badge and never travels in the payload
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ToolsFileStorage } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, Subject } from 'rxjs';
import { FileStorageFormComponent } from './file-storage-form.component';

const SFTP_TEMPLATE =
  '{"host":"sftp.example.com","port":22,"basePath":"/archive","hostKeyFingerprint":"SHA256:...","credential":{"type":"PASSWORD","username":"","password":""}}';

function makeFileStorage(overrides: Partial<ToolsFileStorage> = {}): ToolsFileStorage {
  return {
    __typename: 'ToolsFileStorage',
    id: 'fs-1',
    rowId: 1,
    name: 'Purchase invoice archive',
    provider: 'SFTP',
    status: 'CONFIGURED',
    ...overrides,
  } as ToolsFileStorage;
}

const apolloQuery = vi.fn();

const templateAnswer = (template: string | null) =>
  of({ data: { toolsGetSecretTemplateFileStorage: { template } } });

describe('FileStorageFormComponent — secret template and status (TDD 8.1)', () => {
  let fixture: ComponentFixture<FileStorageFormComponent>;
  let component: FileStorageFormComponent;

  function create(mode: 'new' | 'edit', initial: ToolsFileStorage | null = null) {
    fixture = TestBed.createComponent(FileStorageFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', mode);
    fixture.componentRef.setInput('initial', initial);
    fixture.detectChanges();
  }

  async function submitAndCollect(): Promise<Record<string, unknown>[]> {
    const saved: Record<string, unknown>[] = [];
    component.save.subscribe((payload) => saved.push(payload as never));
    component.submit();
    await fixture.whenStable();
    return saved;
  }

  beforeEach(async () => {
    apolloQuery.mockImplementation((options: { variables: { provider: string } }) =>
      templateAnswer(options.variables.provider === 'SFTP' ? SFTP_TEMPLATE : null),
    );
    await TestBed.configureTestingModule({
      imports: [
        FileStorageFormComponent,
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

  // -- provider selection fills the template ---------------------------------

  it('selecting a provider asks for ITS template and fills the secret', async () => {
    create('new');

    await component.onProviderChange('SFTP');

    expect(apolloQuery).toHaveBeenCalledTimes(1);
    expect(apolloQuery.mock.calls[0][0].variables).toEqual({ provider: 'SFTP' });
    expect(component.signalForm.secret().value()).toBe(SFTP_TEMPLATE);
  });

  it('marks the form dirty once the template is filled, so Save becomes available', async () => {
    create('new');
    expect(component.signalForm().dirty()).toBe(false);

    await component.onProviderChange('SFTP');

    expect(component.signalForm().dirty()).toBe(true);
  });

  it('does not ask for a template when the provider did not change from the loaded record', async () => {
    create('edit', makeFileStorage());

    await component.onProviderChange('SFTP');

    expect(apolloQuery).not.toHaveBeenCalled();
    expect(component.signalForm.secret().value()).toBe('');
  });

  it('ignores a late template of a provider that is no longer the selected one', async () => {
    const pending = new Subject<unknown>();
    apolloQuery.mockReturnValueOnce(pending);
    create('new');

    const first = component.onProviderChange('SFTP');
    apolloQuery.mockReturnValueOnce(templateAnswer('{"second":true}'));
    await component.onProviderChange('OTHER');
    pending.next({ data: { toolsGetSecretTemplateFileStorage: { template: SFTP_TEMPLATE } } });
    pending.complete();
    await first;

    expect(component.signalForm.secret().value()).toBe('{"second":true}');
  });

  // -- write-only secret on edit + reload -------------------------------------

  it('starts the secret EMPTY on edit, whatever the record carries', () => {
    create('edit', makeFileStorage({ secret: 'masked-or-stored' }));

    expect(component.signalForm.secret().value()).toBe('');
  });

  it('reloadTemplate refills the secret with the template of the CURRENT provider', async () => {
    create('edit', makeFileStorage());

    await component.reloadTemplate();

    expect(apolloQuery.mock.calls[0][0].variables).toEqual({ provider: 'SFTP' });
    expect(component.signalForm.secret().value()).toBe(SFTP_TEMPLATE);
  });

  it('reloadTemplate does nothing while no provider is selected', async () => {
    create('new');

    await component.reloadTemplate();

    expect(apolloQuery).not.toHaveBeenCalled();
    expect(component.signalForm.secret().value()).toBe('');
  });

  it('renders the secret as a multi-line text area, never as a password input', () => {
    create('edit', makeFileStorage());

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('textarea#secret')).not.toBeNull();
    expect(el.querySelector('aurora-password-input')).toBeNull();
    expect(el.querySelector('input[type=password]')).toBeNull();
  });

  it('renders the reload-template button, disabled until a provider is selected', () => {
    create('new');

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[data-action="reload-template"]',
    );
    expect(button).not.toBeNull();
    expect(button?.disabled).toBe(true);
  });

  // -- payload ----------------------------------------------------------------

  it('edit mode: an empty secret is OMITTED from the payload (keeps the stored value)', async () => {
    create('edit', makeFileStorage());
    component.signalForm.name().value.set('Renamed');

    const saved = await submitAndCollect();

    expect(saved).toHaveLength(1);
    expect(saved[0]).not.toHaveProperty('secret');
    expect(saved[0]['name']).toBe('Renamed');
  });

  it('edit mode: a filled secret travels in the payload', async () => {
    create('edit', makeFileStorage());
    await component.reloadTemplate();

    const saved = await submitAndCollect();

    expect(saved[0]['secret']).toBe(SFTP_TEMPLATE);
  });

  it('new mode: an empty secret blocks the save', async () => {
    // No template, so picking the provider leaves the secret empty.
    apolloQuery.mockReturnValue(templateAnswer(null));
    create('new');
    component.signalForm.name().value.set('Archive');
    component.signalForm.provider().value.set('SFTP');

    const saved = await submitAndCollect();

    expect(saved).toHaveLength(0);
    expect(
      component.signalForm
        .secret()
        .errors()
        .map((e) => e.kind),
    ).toContain('required');
  });

  it('never sends a status: it is server-maintained', async () => {
    create('edit', makeFileStorage({ status: 'VERIFIED' as ToolsFileStorage['status'] }));
    component.signalForm.name().value.set('Renamed');

    const saved = await submitAndCollect();

    expect(saved[0]).not.toHaveProperty('status');
  });

  // -- read-only status -------------------------------------------------------

  it('shows the status badge of the loaded record, as a non-control element', () => {
    create('edit', makeFileStorage({ status: 'CONNECTION_ERROR' as ToolsFileStorage['status'] }));

    const badge = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="status"]');
    expect(badge?.getAttribute('data-status')).toBe('CONNECTION_ERROR');
    expect(badge?.matches('input, select, textarea, button')).toBe(false);
  });

  it('shows no status badge while the file storage is not saved yet', () => {
    create('new');

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[data-testid="status"]'),
    ).toBeNull();
  });
});
