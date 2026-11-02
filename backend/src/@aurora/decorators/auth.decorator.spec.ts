import { authenticationGuards } from '@config/authentication/index.js';
import { Auth } from './auth.decorator.js';

describe('Auth', () => {
  it('protects with the guards the @config/authentication composition point selects', () => {
    class Protected {}

    (Auth('iam.account.get') as ClassDecorator)(Protected);

    expect(Reflect.getMetadata('__guards__', Protected)).toEqual(authenticationGuards);
  });
});
