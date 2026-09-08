/**
 * AU-2 acceptance criterion #2: the loaded account must reach the rendered form, not just the
 * shell's internal signal. `AccountFormComponent`'s own template is stubbed out (shallow render)
 * so this stays a unit test of the `[initial]="shell.initial()"` binding rather than a re-test of
 * `account-form.component.spec.ts` — it still goes through a REAL `detectChanges()` on
 * `AccountDetailComponent`, so it fails if that binding is ever removed from the template.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type IamAccount } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { type AccountResolverData } from '../data-access/account.resolvers';
import AccountDetailComponent from './account-detail.component';
import { AccountFormComponent } from './account-form.component';

const ACCOUNT: IamAccount = { id: '1', username: 'jdoe' } as unknown as IamAccount;

function setup(routeData: { mode: 'new' | 'edit'; item?: AccountResolverData | null }) {
  TestBed.overrideComponent(AccountFormComponent, {
    set: { template: '<span data-testid="stub-form"></span>' },
  });
  TestBed.configureTestingModule({
    imports: [
      AccountDetailComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [
      {
        provide: Apollo,
        useValue: {
          query: () =>
            of({ data: { iamCheckUniqueEmailAccount: true, iamCheckUniqueUsernameAccount: true } }),
        },
      },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { data: { mode: routeData.mode, item: routeData.item } } },
      },
    ],
  });

  const fixture: ComponentFixture<AccountDetailComponent> =
    TestBed.createComponent(AccountDetailComponent);
  fixture.detectChanges();
  const formDebugEl = fixture.debugElement.query(By.directive(AccountFormComponent));
  return { formComponent: formDebugEl.componentInstance as AccountFormComponent };
}

describe('AccountDetailComponent — resolved item reaches the child form (AU-2)', () => {
  it("passes the loaded account all the way to `au-account-form`'s `initial` input", () => {
    const { formComponent } = setup({
      mode: 'edit',
      item: {
        item: ACCOUNT,
        tenantOptions: [],
        roleOptions: [],
        tagOptions: [],
        clientOptions: [],
        langOptions: [],
      },
    });

    expect(formComponent.initial()).toEqual(ACCOUNT);
  });

  it('does not force an account onto the child form in "new" mode', () => {
    const { formComponent } = setup({ mode: 'new' });

    expect(formComponent.initial()).toBeNull();
  });
});
