/**
 * Spec of the connection-test button of FileStorageDetailComponent (add-tools-unsaved-secret-
 * connection-test, D7). Renders the REAL detail, form and shell; only Apollo, the route and the
 * router are stubbed.
 *
 * Covers:
 *   - the button shows in create and edit mode and stays enabled on a dirty form
 *   - an EDITED secret is tested through the stateless mutation with the form's data
 *   - an unedited secret in edit mode is tested by id and the shown status is refreshed WITHOUT
 *     reseeding the form, so unsaved edits survive
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ToolsFileStorage } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import FileStorageDetailComponent from './file-storage-detail.component';
import { FileStorageFormComponent } from './file-storage-form.component';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function makeFileStorage(status: string): ToolsFileStorage {
  return {
    __typename: 'ToolsFileStorage',
    id: 'fs-1',
    rowId: 1,
    name: 'Archive',
    provider: 'SFTP',
    status,
  } as ToolsFileStorage;
}

const operationName = (options: { mutation: { definitions: unknown[] } }): string =>
  (
    options.mutation.definitions[0] as {
      selectionSet: { selections: { name: { value: string } }[] };
    }
  ).selectionSet.selections[0].name.value;

const apollo = { query: vi.fn(), mutate: vi.fn() };

describe('FileStorageDetailComponent — connection test (D7)', () => {
  let fixture: ComponentFixture<FileStorageDetailComponent>;

  function create(mode: 'new' | 'edit', item: ToolsFileStorage | null = null) {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { data: { mode, item } } } });
    fixture = TestBed.createComponent(FileStorageDetailComponent);
    fixture.detectChanges();
  }

  const form = () =>
    fixture.debugElement.query(By.directive(FileStorageFormComponent))
      .componentInstance as FileStorageFormComponent;

  const button = () =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[data-action="test-connection"]',
    );

  function typeSecret(text: string): void {
    const textarea = (fixture.nativeElement as HTMLElement).querySelector<HTMLTextAreaElement>(
      'textarea#secret',
    )!;
    textarea.value = text;
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  async function clickTest(): Promise<void> {
    button()!.click();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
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
    apollo.query.mockReturnValue(of({ data: { object: makeFileStorage('VERIFIED') } }));
    TestBed.configureTestingModule({
      imports: [
        FileStorageDetailComponent,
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

  it('shows the button in create mode, disabled until a provider and a secret are there', () => {
    create('new');
    expect(button()).not.toBeNull();
    expect(button()!.disabled).toBe(true);

    typeSecret('{"host":"h"}');
    expect(button()!.disabled).toBe(true); // secret without provider

    form().signalForm.provider().value.set('SFTP');
    fixture.detectChanges();
    expect(button()!.disabled).toBe(false);
  });

  it('create mode: tests the form data through the stateless mutation', async () => {
    create('new');
    form().signalForm.provider().value.set('SFTP');
    typeSecret('{"host":"typed"}');

    await clickTest();

    expect(mutationsCalled()).toEqual(['toolsTestUnsavedConnectionFileStorage']);
    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({
      payload: { provider: 'SFTP', secret: '{"host":"typed"}' },
    });
  });

  it('edit mode: the button stays enabled on a dirty form', () => {
    create('edit', makeFileStorage('CONFIGURED'));
    form().signalForm.name().value.set('Renamed');
    form().signalForm.name().markAsDirty();
    fixture.detectChanges();

    expect(form().signalForm().dirty()).toBe(true);
    expect(button()!.disabled).toBe(false);
  });

  it('edit mode with an EDITED secret: tests the form data, not the stored one', async () => {
    create('edit', makeFileStorage('CONFIGURED'));
    typeSecret('{"host":"typed"}');

    await clickTest();

    expect(mutationsCalled()).toEqual(['toolsTestUnsavedConnectionFileStorage']);
    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({
      payload: { provider: 'SFTP', secret: '{"host":"typed"}' },
    });
    expect(apollo.query).not.toHaveBeenCalled(); // no status changed: no reload
  });

  it('edit mode with an emptied secret: falls back to the id-based test', async () => {
    create('edit', makeFileStorage('CONFIGURED'));
    typeSecret('{"host":"typed"}');
    typeSecret('');

    await clickTest();

    expect(mutationsCalled()).toEqual(['toolsTestConnectionFileStorage']);
    expect(apollo.mutate.mock.calls[0][0].variables).toEqual({ payload: { id: 'fs-1' } });
  });

  it('id-based test: refreshes the shown status and keeps the unsaved edits', async () => {
    create('edit', makeFileStorage('CONFIGURED'));
    form().signalForm.name().value.set('Renamed');
    form().signalForm.name().markAsDirty();
    fixture.detectChanges();

    await clickTest();

    expect(mutationsCalled()).toEqual(['toolsTestConnectionFileStorage']);
    expect(apollo.query).toHaveBeenCalledTimes(1);
    const badge = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="status"]');
    expect(badge?.getAttribute('data-status')).toBe('VERIFIED');
    expect(form().signalForm.name().value()).toBe('Renamed');
    expect(form().signalForm().dirty()).toBe(true);
  });
});
