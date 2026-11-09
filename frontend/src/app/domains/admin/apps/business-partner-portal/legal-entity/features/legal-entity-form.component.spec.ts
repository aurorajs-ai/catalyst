/**
 * The legal entity references a catalog mailbox and stores no connection: the form offers one
 * async selector for it and none of the old provider, address or credentials controls. The
 * template is rendered (not only the schema) so a leftover control would show up here.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AsyncSearchSelect, CustomFieldCatalogService } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  type BusinessPartnerPortalLegalEntity,
  type ToolsFileStorage,
  type ToolsMailbox,
} from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import { LegalEntityFormComponent } from './legal-entity-form.component';

describe('LegalEntityFormComponent — mailbox reference', () => {
  let fixture: ComponentFixture<LegalEntityFormComponent>;

  async function render(archiveFileStorageId: string | null = null): Promise<void> {
    TestBed.configureTestingModule({
      imports: [
        LegalEntityFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: CustomFieldCatalogService, useValue: { fetch: () => of({ groups: [] }) } },
      ],
    });
    fixture = TestBed.createComponent(LegalEntityFormComponent);
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('initial', {
      id: 'legal-entity-1',
      code: 'ES-MAD-01',
      name: 'Acme Iberia',
      tin: 'B12345678',
      countryId: 'country-1',
      mailboxId: 'mailbox-1',
      archiveFileStorageId,
      isActive: true,
    } as unknown as BusinessPartnerPortalLegalEntity);
    fixture.componentRef.setInput('mailboxOptions', [
      { id: 'mailbox-1', name: 'Invoices', address: 'invoices@acme.example' } as ToolsMailbox,
    ]);
    fixture.componentRef.setInput('archiveFileStorageOptions', [
      { id: 'fs-1', name: 'Invoice archive' } as ToolsFileStorage,
    ]);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function submitted(): Promise<Record<string, unknown>> {
    const saved: Record<string, unknown>[] = [];
    fixture.componentInstance.save.subscribe((value) => saved.push(value as never));
    fixture.componentInstance.submit();
    await fixture.whenStable();
    expect(saved).toHaveLength(1);
    return saved[0];
  }

  it('renders one mailbox selector and no provider, address or credentials control', async () => {
    await render();
    const root = fixture.nativeElement as HTMLElement;

    // The mailbox and the archive file storage are the only two async selectors.
    expect(fixture.debugElement.queryAll(By.directive(AsyncSearchSelect))).toHaveLength(2);
    expect(root.querySelector('#mailboxId')).not.toBeNull();
    for (const removed of ['mailboxProvider', 'mailboxAddress', 'mailboxCredentials']) {
      expect(root.querySelector(`#${removed}`)).toBeNull();
    }
  });

  it('submits the mailbox reference and none of the removed fields', async () => {
    await render();
    const saved: Record<string, unknown>[] = [];
    fixture.componentInstance.save.subscribe((value) => saved.push(value as never));

    fixture.componentInstance.submit();
    await fixture.whenStable();

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ mailboxId: 'mailbox-1' });
    for (const removed of ['mailboxProvider', 'mailboxAddress', 'mailboxCredentials']) {
      expect(saved[0]).not.toHaveProperty(removed);
    }
  });

  it('renders the archive file storage selector', async () => {
    await render();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('#archiveFileStorageId'),
    ).not.toBeNull();
  });

  it('offers the file storages labelled by their name (the display field)', async () => {
    await render();

    const selects = fixture.debugElement.queryAll(By.directive(AsyncSearchSelect));
    const archive = selects.find(
      (s) => (s.nativeElement as HTMLElement).querySelector('#archiveFileStorageId') !== null,
    );
    const options = archive?.injector.get(AsyncSearchSelect).options();
    expect(options).toEqual([expect.objectContaining({ value: 'fs-1', label: 'Invoice archive' })]);
  });

  it('allows no archive file storage: the reference is NULL and the form still saves', async () => {
    await render(null);

    const payload = await submitted();

    expect(payload).toHaveProperty('archiveFileStorageId', null);
  });

  it('submits the linked archive file storage id', async () => {
    await render('fs-1');

    const payload = await submitted();

    expect(payload).toMatchObject({ archiveFileStorageId: 'fs-1' });
  });
});
