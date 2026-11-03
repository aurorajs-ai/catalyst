/**
 * Specs for the pure logic of the account profile dialog (capability `frontend-account-profile`):
 * what is sent when the owner saves, which passwords are acceptable, which files may become a
 * photo, and how a cropped Blob becomes the data URI the API stores.
 */
import {
  AVATAR_ALLOWED_TYPES,
  blobToDataUri,
  buildAvatarPayload,
  buildProfilePayload,
  failedPasswordRules,
  isAllowedAvatarFile,
  isEmailChange,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULES,
  passwordsMatch,
  profileValuesFromAccount,
  type ProfileValues,
} from './account-profile.derive';

const values = (overrides: Partial<ProfileValues> = {}): ProfileValues => ({
  email: 'ana@example.com',
  username: 'ana',
  name: 'Ana',
  surname: 'López',
  mobile: '600123123',
  langId: 'lang-es',
  currentPassword: '',
  ...overrides,
});

describe('profileValuesFromAccount', () => {
  it('reads the personal fields of the session account', () => {
    expect(
      profileValuesFromAccount({
        id: 'acc-1',
        email: 'ana@example.com',
        username: 'ana',
        user: { id: 'u1', name: 'Ana', surname: 'López', mobile: '600', langId: 'lang-es' },
      }),
    ).toEqual({
      email: 'ana@example.com',
      username: 'ana',
      name: 'Ana',
      surname: 'López',
      mobile: '600',
      langId: 'lang-es',
      currentPassword: '',
    });
  });

  it('turns missing values into blanks, and a missing language into null', () => {
    expect(profileValuesFromAccount(null)).toEqual({
      email: '',
      username: '',
      name: '',
      surname: '',
      mobile: '',
      langId: null,
      currentPassword: '',
    });
    expect(
      profileValuesFromAccount({
        email: 'a@b.c',
        username: 'a',
        user: { name: 'A', surname: null, mobile: null, langId: null },
      }),
    ).toMatchObject({ surname: '', mobile: '', langId: null });
  });
});

describe('buildProfilePayload', () => {
  it('holds only personal fields and never an id', () => {
    const payload = buildProfilePayload(
      values({ email: 'new@example.com', username: 'new' }),
      true,
      values(),
    );

    expect(payload).toEqual({
      email: 'new@example.com',
      username: 'new',
      currentPassword: '',
      user: { name: 'Ana', surname: 'López', mobile: '600123123', langId: 'lang-es' },
    });
    expect(JSON.stringify(payload)).not.toMatch(/"(id|accountId|roleIds|tenantIds|password)"/);
  });

  it('sends currentPassword with a changed email, and only then', () => {
    const changed = buildProfilePayload(
      values({ email: 'new@example.com', currentPassword: 'Secret-1!' }),
      true,
      values(),
    );
    const unchanged = buildProfilePayload(
      values({ username: 'new', currentPassword: 'Secret-1!' }),
      true,
      values(),
    );

    expect(changed.currentPassword).toBe('Secret-1!');
    expect(unchanged).not.toHaveProperty('currentPassword');
  });

  it('does not touch the photo: a profile save leaves user.avatar out', () => {
    expect(buildProfilePayload(values(), true, values()).user).not.toHaveProperty('avatar');
  });

  it('lower-cases and trims a changed email and username, trims the name', () => {
    const payload = buildProfilePayload(
      values({ email: '  Ana@Example.COM ', username: ' ANA ', name: ' Ana ' }),
      true,
      values({ email: 'old@example.com', username: 'old' }),
    );

    expect(payload.email).toBe('ana@example.com');
    expect(payload.username).toBe('ana');
    expect(payload.user?.name).toBe('Ana');
  });

  it('omits email and username when they are unchanged, so a stored mixed-case value survives', () => {
    const original = values({ email: 'John.Doe@Acme.com', username: 'John.Doe@Acme.com' });

    const payload = buildProfilePayload(values({ ...original, surname: 'Smith' }), true, original);

    expect(payload).not.toHaveProperty('email');
    expect(payload).not.toHaveProperty('username');
    expect(payload.user?.surname).toBe('Smith');
  });

  it('treats surrounding whitespace alone as no change', () => {
    const original = values({ username: 'John.Doe' });

    const payload = buildProfilePayload(values({ username: ' John.Doe ' }), true, original);

    expect(payload).not.toHaveProperty('username');
  });

  it('sends only the one of email and username that changed', () => {
    const original = values({ email: 'John.Doe@Acme.com' });

    const payload = buildProfilePayload(values({ email: 'john@acme.com' }), true, original);

    expect(payload.email).toBe('john@acme.com');
    expect(payload).not.toHaveProperty('username');
  });

  it('sends null for a blank optional field so the column is cleared, not set to blanks', () => {
    const payload = buildProfilePayload(values({ surname: '  ', mobile: '' }), true, values());

    expect(payload.user?.surname).toBeNull();
    expect(payload.user?.mobile).toBeNull();
  });

  it('omits the user block for an account that has no user', () => {
    const payload = buildProfilePayload(values({ email: 'new@example.com' }), false, values());

    expect(payload).toEqual({ email: 'new@example.com', currentPassword: '' });
  });
});

describe('buildAvatarPayload', () => {
  it('carries only the photo, as the data URI it is given', () => {
    const uri = 'data:image/webp;base64,UklGRg==';

    expect(buildAvatarPayload(uri)).toEqual({ user: { avatar: uri } });
  });

  it('sends null to remove the photo', () => {
    expect(buildAvatarPayload(null)).toEqual({ user: { avatar: null } });
  });
});

describe('password rules', () => {
  it('uses the same set as the account administration form', () => {
    expect(PASSWORD_RULES).toEqual({
      minLength: 8,
      digit: true,
      specialCharacter: true,
      lowerCase: true,
      upperCase: true,
    });
    expect([PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH]).toEqual([8, 30]);
  });

  it('accepts a password that meets every rule', () => {
    expect(failedPasswordRules('Abcdef1!')).toEqual([]);
  });

  it.each([
    ['Abcdefg!', 'digit'],
    ['Abcdefg1', 'specialCharacter'],
    ['ABCDEFG1!', 'lowerCase'],
    ['abcdefg1!', 'upperCase'],
  ])('flags %s as missing %s', (password, rule) => {
    expect(failedPasswordRules(password)).toEqual([rule]);
  });

  it('reports every missing rule, in the order the strength indicator lists them', () => {
    expect(failedPasswordRules('abc')).toEqual(['digit', 'specialCharacter', 'upperCase']);
  });

  it('accepts exactly the special characters of the administration form', () => {
    for (const special of '!@#$%^&*()+_-=}{[]|:;"/?.><,`~') {
      expect(failedPasswordRules(`Abcdef1${special}`), special).toEqual([]);
    }
    expect(failedPasswordRules('Abcdef1 €')).toEqual(['specialCharacter']);
  });
});

describe('passwordsMatch', () => {
  it('requires the repetition to equal the new password', () => {
    expect(passwordsMatch('Abcdef1!', 'Abcdef1!')).toBe(true);
    expect(passwordsMatch('Abcdef1!', 'Abcdef1?')).toBe(false);
    expect(passwordsMatch('Abcdef1!', '')).toBe(false);
  });
});

describe('isAllowedAvatarFile', () => {
  it('accepts exactly PNG, JPEG and WebP', () => {
    expect(AVATAR_ALLOWED_TYPES).toEqual(['image/png', 'image/jpeg', 'image/webp']);
    for (const type of AVATAR_ALLOWED_TYPES) {
      expect(isAllowedAvatarFile({ type })).toBe(true);
    }
  });

  it.each(['image/gif', 'image/svg+xml', 'application/pdf', 'text/plain', ''])(
    'refuses %j',
    (type) => {
      expect(isAllowedAvatarFile({ type })).toBe(false);
    },
  );
});

describe('blobToDataUri', () => {
  it('encodes a WebP Blob as a data:image/webp;base64 URI of the same bytes', async () => {
    const blob = new Blob([new Uint8Array([0x52, 0x49, 0x46, 0x46])], { type: 'image/webp' });

    await expect(blobToDataUri(blob)).resolves.toBe('data:image/webp;base64,UklGRg==');
  });

  it('keeps the Blob type in the URI prefix', async () => {
    const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });

    await expect(blobToDataUri(blob)).resolves.toBe('data:image/png;base64,AQID');
  });
});

describe('isEmailChange', () => {
  it('is true only when the trimmed email differs from the stored one', () => {
    expect(isEmailChange('new@example.com', 'ana@example.com')).toBe(true);
    expect(isEmailChange('  ana@example.com ', 'ana@example.com')).toBe(false);
  });

  it('ignores case, as the payload lowercases the email the backend then stores', () => {
    expect(isEmailChange('Ana@Example.com', 'ana@example.com')).toBe(false);
    expect(isEmailChange('Ana@Example.com', 'Ana@Example.com')).toBe(false);
  });
});
