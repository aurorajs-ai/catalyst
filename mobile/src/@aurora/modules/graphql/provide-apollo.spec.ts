import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { gql } from '@apollo/client/core';
import { ToastController } from '@ionic/angular';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { AuthenticationService } from '../authentication/authentication.service';
import { provideLang } from '../lang';
import { provideApollo } from './provide-apollo';

const QUERY = gql`
  query Sample {
    sample
  }
`;

describe('provideApollo', () => {
  const create = vi.fn(async () => ({ present: vi.fn(async () => undefined) }));

  beforeEach(() => {
    create.mockClear();
    TestBed.configureTestingModule({
      providers: [
        ...provideLang(),
        provideApollo(),
        { provide: ToastController, useValue: { create } },
        {
          provide: AuthenticationService,
          useValue: { accessToken: () => null, renew: async () => 'rejected' },
        },
      ],
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('presents a translated Ionic toast when the network is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await TestBed.inject(ApplicationInitStatus).donePromise;

    const result = await firstValueFrom(TestBed.inject(Apollo).query({ query: QUERY }));

    expect(result.error).toBeDefined();

    expect(create).toHaveBeenCalledTimes(1);
    const options = (create.mock.calls[0] as unknown[])[0] as { message: string };
    expect(options.message).toMatch(/\S/);
    expect(options.message).not.toBe('NetworkError');
  });
});
