/**
 * The detail screen owns two behaviours the spec pins down: the incomplete-configuration banner
 * (it names a failing mailbox) and the mailbox selector, which may only offer mailboxes with an
 * inbound provider. The Apollo client is faked so the query variables actually sent are asserted.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { CustomFieldCatalogService } from '@aurora';
import {
  DataTableLayoutStore,
  DataTableViewsStore,
  NoDataTableViewsStore,
  SessionStorageDataTableLayoutStore,
} from '@aurora/components';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import {
  ToolsMailboxInboundStatusEnum,
  type BusinessPartnerPortalLegalEntity,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { MAILBOX_LIST_CONFIG } from '../../../tools/mailbox';
import LegalEntityDetailComponent from './legal-entity-detail.component';
import { LegalEntityFormComponent } from './legal-entity-form.component';

vi.mock('@spartan-ng/brain/sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const BANNER_TITLE = 'business-partner-portal.legal-entity.ConfigurationIncomplete';
const ISSUE_PREFIX = 'business-partner-portal.legal-entity.ConfigurationIssue.';

function legalEntity(
  inboundStatus: ToolsMailboxInboundStatusEnum,
): BusinessPartnerPortalLegalEntity {
  return {
    id: 'legal-entity-1',
    code: 'ES-MAD-01',
    name: 'Acme Iberia',
    tin: 'B12345678',
    countryId: 'country-1',
    externalId: '1000',
    mailboxId: 'mailbox-1',
    mailbox: { id: 'mailbox-1', inboundStatus },
    isActive: true,
  } as unknown as BusinessPartnerPortalLegalEntity;
}

describe('LegalEntityDetailComponent', () => {
  const apolloQuery = vi.fn();
  let fixture: ComponentFixture<LegalEntityDetailComponent>;

  async function render(
    item: BusinessPartnerPortalLegalEntity,
    mutate: () => unknown = () => of({ data: {} }),
  ): Promise<void> {
    apolloQuery.mockReturnValue(of({ data: {} }));
    TestBed.configureTestingModule({
      imports: [
        LegalEntityDetailComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {},
            es: {},
          },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore },
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
        provideRouter([]),
        {
          provide: Apollo,
          useValue: { query: apolloQuery, mutate: vi.fn(mutate) },
        },
        { provide: CustomFieldCatalogService, useValue: { fetch: () => of({ groups: [] }) } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: { mode: 'edit', item: { item, mailboxOptions: [] } },
              paramMap: { get: () => item.id },
            },
          },
        },
      ],
    });
    fixture = TestBed.createComponent(LegalEntityDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => vi.clearAllMocks());

  it('shows the incomplete banner naming the mailbox connection error', async () => {
    await render(legalEntity(ToolsMailboxInboundStatusEnum.CONNECTION_ERROR));
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain(BANNER_TITLE);
    expect(text).toContain(`${ISSUE_PREFIX}MAILBOX_CONNECTION_ERROR`);
  });

  it('shows no banner when the configuration is complete', async () => {
    await render(legalEntity(ToolsMailboxInboundStatusEnum.VERIFIED));
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).not.toContain(BANNER_TITLE);
    expect(text).not.toContain(ISSUE_PREFIX);
  });

  it('offers the linked mailbox even when it is not in the first page of options', async () => {
    await render(legalEntity(ToolsMailboxInboundStatusEnum.VERIFIED));

    const form = fixture.debugElement.query(By.directive(LegalEntityFormComponent));
    const ids = form.componentInstance.mailboxOptions().map((option: { id: string }) => option.id);

    expect(ids).toEqual(['mailbox-1']);
  });

  it('restricts the mailbox selector to mailboxes with an inbound provider', async () => {
    await render(legalEntity(ToolsMailboxInboundStatusEnum.VERIFIED));
    apolloQuery.mockClear();

    fixture.debugElement
      .query(By.directive(LegalEntityFormComponent))
      .componentInstance.mailboxSearch.emit('');
    await fixture.whenStable();

    const call = apolloQuery.mock.calls
      .map(([arg]) => arg)
      .find((arg) => arg.query === MAILBOX_LIST_CONFIG.queryPagination);
    expect(call).toBeDefined();
    expect(call.variables.query.where).toEqual({ inboundProvider: { isNull: false } });
  });

  describe('testing the mailbox connection', () => {
    const KEY = 'business-partner-portal.legal-entity.';
    const result = (createdFolders: string[]) => () =>
      of({
        data: {
          businessPartnerPortalTestMailboxConnectionLegalEntity: { success: true, createdFolders },
        },
      });

    let translate: ReturnType<typeof vi.spyOn>;

    async function runTest(createdFolders: string[]): Promise<void> {
      await render(legalEntity(ToolsMailboxInboundStatusEnum.VERIFIED), result(createdFolders));
      translate = vi
        .spyOn(TestBed.inject(TranslocoService), 'translate')
        .mockImplementation((key) => String(key));
      await fixture.componentInstance['onTestMailboxConnection']();
    }

    it('names the folders the test created in the success message', async () => {
      await runTest(['Inbox/Processed']);

      expect(toast.success).toHaveBeenCalledTimes(1);
      expect(translate).toHaveBeenCalledWith(`${KEY}TestMailboxConnectionFolderCreated`, {
        folders: 'Inbox/Processed',
      });
      expect(toast.success).toHaveBeenCalledWith(`${KEY}TestMailboxConnectionFolderCreated`);
    });

    it('shows the plain success message when nothing was created', async () => {
      await runTest([]);

      expect(toast.success).toHaveBeenCalledWith(`${KEY}TestMailboxConnectionSuccess`);
    });
  });
});
