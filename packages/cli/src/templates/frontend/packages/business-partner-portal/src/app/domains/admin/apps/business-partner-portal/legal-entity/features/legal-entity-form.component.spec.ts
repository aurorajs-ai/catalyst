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
  type ToolsMailbox,
} from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import { LegalEntityFormComponent } from './legal-entity-form.component';

describe('LegalEntityFormComponent — mailbox reference', () => {
  let fixture: ComponentFixture<LegalEntityFormComponent>;

  async function render(): Promise<void> {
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
      isActive: true,
    } as unknown as BusinessPartnerPortalLegalEntity);
    fixture.componentRef.setInput('mailboxOptions', [
      { id: 'mailbox-1', name: 'Invoices', address: 'invoices@acme.example' } as ToolsMailbox,
    ]);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('renders one mailbox selector and no provider, address or credentials control', async () => {
    await render();
    const root = fixture.nativeElement as HTMLElement;

    expect(fixture.debugElement.queryAll(By.directive(AsyncSearchSelect))).toHaveLength(1);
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
});
