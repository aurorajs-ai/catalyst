import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { AuthenticationService } from '@aurora';
import { DataTableViewsStore, NoDataTableViewsStore } from '@aurora/components';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { type IamAccount } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { EMPTY, of, throwError } from 'rxjs';
import { USER_LIST_CONFIG } from '../../user';
import AccountListComponent from './account-list.component';

const ACCOUNT = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'j@example.com',
  user: { id: '22222222-2222-4222-8222-222222222222' },
} as IamAccount;

describe('AccountListComponent delete user', () => {
  let apollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> };
  let toastSuccess: ReturnType<typeof vi.spyOn>;

  function createComponent(): AccountListComponent {
    // the template is irrelevant here: the tests drive the real component methods
    TestBed.overrideComponent(AccountListComponent, { set: { template: '', imports: [] } });
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthenticationService, useValue: { impersonate: vi.fn() } },
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: {}, queryParamMap: convertToParamMap({}) },
            queryParamMap: of(convertToParamMap({})),
          },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: Apollo, useValue: apollo },
        {
          provide: TranslocoService,
          useValue: { translate: (key: string) => key, langChanges$: EMPTY, events$: EMPTY },
        },
      ],
    });
    return TestBed.createComponent(AccountListComponent).componentInstance;
  }

  beforeEach(() => {
    apollo = {
      query: vi.fn(() => of({ data: { pagination: { total: 0, count: 0, rows: [] } } })),
      mutate: vi.fn(() => of({ data: { iamDeleteUserById: ACCOUNT.user } })),
    };
    toastSuccess = vi.spyOn(toast, 'success').mockImplementation(() => undefined as never);
  });

  afterEach(() => vi.restoreAllMocks());

  it('sends nothing until the user confirms', () => {
    const component = createComponent();

    component.onDeleteUser(ACCOUNT);

    expect(component.accountToDeleteUser()).toBe(ACCOUNT);
    expect(apollo.mutate).not.toHaveBeenCalled();
  });

  it('deletes by the id of the USER, not of the account, and reloads the list', async () => {
    const component = createComponent();
    component.onDeleteUser(ACCOUNT);
    apollo.query.mockClear();

    await component.onConfirmDeleteUser();

    expect(apollo.mutate).toHaveBeenCalledOnce();
    const request = apollo.mutate.mock.calls[0][0];
    expect(request.mutation).toBe(USER_LIST_CONFIG.mutationDeleteObjectById);
    expect(request.variables.id).toBe(ACCOUNT.user?.id);
    expect(apollo.query).toHaveBeenCalled();
    expect(toastSuccess).toHaveBeenCalledOnce();
    expect(component.accountToDeleteUser()).toBeNull();
  });

  it('shows no success and clears the selection when the API refuses', async () => {
    apollo.mutate.mockReturnValue(throwError(() => new Error('refused')));
    const component = createComponent();
    component.onDeleteUser(ACCOUNT);

    await component.onConfirmDeleteUser();

    expect(toastSuccess).not.toHaveBeenCalled();
    expect(component.accountToDeleteUser()).toBeNull();
  });
});
