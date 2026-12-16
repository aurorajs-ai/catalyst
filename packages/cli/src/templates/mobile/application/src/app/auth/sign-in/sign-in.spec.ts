import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthenticationService, SignInOutcome } from '@aurora/modules/authentication';
import { provideLang } from '@aurora/modules/lang';
import { provideIonicAngular } from '@ionic/angular';
import en from '../../../i18n/en.json';
import { SignIn } from './sign-in';

describe('SignIn page', () => {
  async function render(outcome: SignInOutcome | Promise<SignInOutcome>) {
    const signIn = vi.fn(async () => outcome);
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ mode: 'md' }),
        ...provideLang(),
        { provide: AuthenticationService, useValue: { signIn } },
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(SignIn);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const button = host.querySelector('ion-button') as HTMLIonButtonElement;
    const press = async (): Promise<void> => {
      button.click();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    const problem = () =>
      host.querySelector('[data-testid="sign-in-problem"]')?.textContent?.trim();
    return { button, press, problem, navigate, signIn, fixture };
  }

  it('goes to the root, replacing the entry in the history, when the sign-in succeeds', async () => {
    const { press, navigate, problem } = await render({ kind: 'signed-in' });

    await press();

    expect(navigate).toHaveBeenCalledWith('/', { replaceUrl: true });
    expect(problem()).toBeUndefined();
  });

  it('stays, without a message and with the button back, when the user cancels', async () => {
    const { button, press, navigate, problem } = await render({ kind: 'cancelled' });

    await press();

    expect(navigate).not.toHaveBeenCalled();
    expect(problem()).toBeUndefined();
    expect(button.disabled).toBe(false);
  });

  it.each([
    ['rejected', en.auth.SignInRejected],
    ['unavailable', en.auth.SignInUnavailable],
  ] as const)('says so and gives the button back when the sign-in is %s', async (kind, message) => {
    const { button, press, navigate, problem } = await render({ kind });

    await press();

    expect(navigate).not.toHaveBeenCalled();
    expect(problem()).toBe(message);
    expect(button.disabled).toBe(false);
  });

  it('disables the button while the sign-in runs, and gives it back afterwards', async () => {
    let finish: (outcome: SignInOutcome) => void = () => undefined;
    const { button, fixture } = await render(
      new Promise<SignInOutcome>((resolve) => (finish = resolve)),
    );

    button.click();
    fixture.detectChanges();
    expect(button.disabled).toBe(true);
    finish({ kind: 'cancelled' });

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(button.disabled).toBe(false);
    });
  });

  it('clears the previous message when it starts again', async () => {
    const { press, problem, signIn } = await render({ kind: 'rejected' });
    await press();
    expect(problem()).toBeDefined();
    signIn.mockResolvedValueOnce({ kind: 'cancelled' });

    await press();

    expect(problem()).toBeUndefined();
  });
});
