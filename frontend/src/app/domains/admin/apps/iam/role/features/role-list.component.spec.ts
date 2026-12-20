import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { DataTableViewsStore, NoDataTableViewsStore } from '@aurora/components';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { type IamRole } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { EMPTY, of } from 'rxjs';
import RoleListComponent from './role-list.component';
import {
  NoKnownPermissionsError,
  RolePermissionsTransfer,
} from './role-permissions-transfer.service';

const ROLE = { id: '11111111-1111-4111-8111-111111111111', name: 'Admin' } as IamRole;
const P1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const P2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

interface FakeClipboardItem {
  items: Record<string, Promise<Blob>>;
}

describe('RoleListComponent permissions transfer', () => {
  let transfer: {
    readPermissionIds: ReturnType<typeof vi.fn>;
    importPermissions: ReturnType<typeof vi.fn>;
  };
  let clipboard: { readText: ReturnType<typeof vi.fn>; write: ReturnType<typeof vi.fn> };
  let toastError: ReturnType<typeof vi.spyOn>;
  let toastSuccess: ReturnType<typeof vi.spyOn>;

  function createComponent(): RoleListComponent {
    // the template is irrelevant here: the tests drive the real component methods
    TestBed.overrideComponent(RoleListComponent, { set: { template: '', imports: [] } });
    TestBed.configureTestingModule({
      providers: [
        { provide: RolePermissionsTransfer, useValue: transfer },
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: {}, queryParamMap: convertToParamMap({}) },
            queryParamMap: of(convertToParamMap({})),
          },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: Apollo, useValue: { query: () => of({ data: {} }), mutate: () => of({}) } },
        {
          provide: TranslocoService,
          useValue: { translate: (key: string) => key, langChanges$: EMPTY, events$: EMPTY },
        },
      ],
    });
    return TestBed.createComponent(RoleListComponent).componentInstance;
  }

  beforeEach(() => {
    transfer = { readPermissionIds: vi.fn(), importPermissions: vi.fn() };
    clipboard = { readText: vi.fn(), write: vi.fn() };
    Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
    // jsdom has no ClipboardItem: keep the items so the tests can await their blobs
    vi.stubGlobal(
      'ClipboardItem',
      class {
        constructor(public readonly items: Record<string, Promise<Blob>>) {}
      },
    );
    toastError = vi.spyOn(toast, 'error').mockImplementation(() => undefined as never);
    toastSuccess = vi.spyOn(toast, 'success').mockImplementation(() => undefined as never);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('onImportPermissions', () => {
    it.each([
      ['not JSON', 'hello'],
      ['an empty list', '[]'],
    ])('rejects a clipboard holding %s without staging an import', async (_label, text) => {
      clipboard.readText.mockResolvedValue(text);
      const component = createComponent();

      await component.onImportPermissions(ROLE);

      expect(toastError).toHaveBeenCalledWith('iam.role.InvalidPermissionsClipboard');
      expect(component.permissionsImport()).toBeNull();
      expect(transfer.importPermissions).not.toHaveBeenCalled();
    });

    it('rejects an unreadable clipboard like an invalid one', async () => {
      clipboard.readText.mockRejectedValue(new Error('denied'));
      const component = createComponent();

      await component.onImportPermissions(ROLE);

      expect(toastError).toHaveBeenCalledWith('iam.role.InvalidPermissionsClipboard');
      expect(component.permissionsImport()).toBeNull();
    });

    it('stages the parsed ids for confirmation when the clipboard is valid', async () => {
      clipboard.readText.mockResolvedValue(JSON.stringify([P1, P2, P1]));
      const component = createComponent();

      await component.onImportPermissions(ROLE);

      expect(toastError).not.toHaveBeenCalled();
      expect(component.permissionsImport()).toEqual({ role: ROLE, ids: [P1, P2] });
      // nothing is written until the user confirms
      expect(transfer.importPermissions).not.toHaveBeenCalled();
    });
  });

  describe('onConfirmImportPermissions', () => {
    it('shows an error toast when no imported id exists in this environment', async () => {
      transfer.importPermissions.mockRejectedValue(new NoKnownPermissionsError());
      clipboard.readText.mockResolvedValue(JSON.stringify([P1]));
      const component = createComponent();
      await component.onImportPermissions(ROLE);

      await component.onConfirmImportPermissions();

      expect(transfer.importPermissions).toHaveBeenCalledWith(ROLE.id, [P1]);
      expect(toastError).toHaveBeenCalledWith('iam.role.NoKnownPermissionsToImport');
      expect(toastSuccess).not.toHaveBeenCalled();
      expect(component.permissionsImport()).toBeNull();
    });

    it('stays silent on other errors: the global handler already showed them', async () => {
      transfer.importPermissions.mockRejectedValue(new Error('graphql'));
      clipboard.readText.mockResolvedValue(JSON.stringify([P1]));
      const component = createComponent();
      await component.onImportPermissions(ROLE);

      await component.onConfirmImportPermissions();

      expect(toastError).not.toHaveBeenCalled();
    });
  });

  describe('onCopyPermissions', () => {
    // Mimics the browser: write() settles when the item's blob promise does.
    function settleWriteWithBlob() {
      clipboard.write.mockImplementation(async (items: FakeClipboardItem[]) => {
        await items[0].items['text/plain'];
      });
    }

    it('calls clipboard.write synchronously, before the read resolves', () => {
      settleWriteWithBlob();
      transfer.readPermissionIds.mockReturnValue(new Promise(() => undefined));
      const component = createComponent();

      void component.onCopyPermissions(ROLE);

      // transient user activation is lost after an awaited round-trip (Safari)
      expect(clipboard.write).toHaveBeenCalledOnce();
    });

    it('copies the ids as a JSON array and confirms', async () => {
      settleWriteWithBlob();
      transfer.readPermissionIds.mockResolvedValue([P1, P2]);
      const component = createComponent();
      const translate = vi.spyOn(TestBed.inject(TranslocoService), 'translate');

      await component.onCopyPermissions(ROLE);

      const item = clipboard.write.mock.calls[0][0][0] as FakeClipboardItem;
      const blob = await item.items['text/plain'];
      expect(JSON.parse(await blob.text())).toEqual([P1, P2]);
      expect(translate).toHaveBeenCalledWith('iam.role.PermissionsCopied', { count: 2 });
      expect(toastSuccess).toHaveBeenCalledWith('iam.role.PermissionsCopied');
    });

    it('does not copy a role without permissions and says so', async () => {
      settleWriteWithBlob();
      transfer.readPermissionIds.mockResolvedValue([]);
      const component = createComponent();

      await component.onCopyPermissions(ROLE);

      expect(toastError).toHaveBeenCalledWith('iam.role.RoleHasNoPermissionsToCopy');
      expect(toastError).not.toHaveBeenCalledWith('iam.role.PermissionsCopyFailed');
      expect(toastSuccess).not.toHaveBeenCalled();
    });

    it('stays silent when the read fails: the global handler already showed it', async () => {
      settleWriteWithBlob();
      transfer.readPermissionIds.mockRejectedValue(new Error('graphql'));
      const component = createComponent();

      await component.onCopyPermissions(ROLE);

      expect(toastError).not.toHaveBeenCalled();
      expect(toastSuccess).not.toHaveBeenCalled();
    });

    it('shows an error toast when the clipboard refuses the write', async () => {
      clipboard.write.mockRejectedValue(new Error('NotAllowedError'));
      transfer.readPermissionIds.mockResolvedValue([P1]);
      const component = createComponent();

      await component.onCopyPermissions(ROLE);

      expect(toastError).toHaveBeenCalledWith('iam.role.PermissionsCopyFailed');
      expect(toastSuccess).not.toHaveBeenCalled();
    });
  });
});
