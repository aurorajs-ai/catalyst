import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthenticationService, SignInOutcome } from '@aurora/modules/authentication';
import { provideIonicAngular } from '@ionic/angular';
import { AuthCallback } from './callback';

describe('AuthCallback page', () => {
  async function open(outcome: SignInOutcome) {
    const completeSignIn = vi.fn(async () => outcome);
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ mode: 'md' }),
        { provide: AuthenticationService, useValue: { completeSignIn } },
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(AuthCallback);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    return { completeSignIn, navigate };
  }

  it('hands the address it was opened with to the sign-in', async () => {
    const { completeSignIn } = await open({ kind: 'signed-in' });

    expect(completeSignIn).toHaveBeenCalledWith(window.location.href);
  });

  it('goes to the root, replacing the callback in the history, once signed in', async () => {
    const { navigate } = await open({ kind: 'signed-in' });

    expect(navigate).toHaveBeenCalledWith('/', { replaceUrl: true });
  });

  it.each(['cancelled', 'rejected', 'unavailable'] as const)(
    'returns to the sign-in page when the outcome is %s',
    async (kind) => {
      const { navigate } = await open({ kind });

      expect(navigate).toHaveBeenCalledWith('/auth/sign-in', { replaceUrl: true });
    },
  );
});
