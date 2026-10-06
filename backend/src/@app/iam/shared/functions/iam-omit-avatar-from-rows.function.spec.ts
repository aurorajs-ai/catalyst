import { iamOmitAvatarFromRows } from './iam-omit-avatar-from-rows.function.js';

const AVATAR = 'data:image/png;base64,iVBORw0KGgo=';

describe('iamOmitAvatarFromRows', () => {
  it('drops a top-level avatar from every row and keeps the other fields', () => {
    const rows = [
      { id: 'u1', name: 'Ada', avatar: AVATAR },
      { id: 'u2', name: 'Grace', avatar: null },
    ];

    const result = iamOmitAvatarFromRows(rows, ['avatar']);

    expect(result).toEqual([
      { id: 'u1', name: 'Ada' },
      { id: 'u2', name: 'Grace' },
    ]);
    // The key is gone, not just emptied: a page must not even carry `"avatar": null`.
    expect(result.every((row) => !('avatar' in row))).toBe(true);
  });

  it('drops user.avatar from every account row and keeps the rest of the user', () => {
    const rows = [
      { id: 'a1', username: 'ada', user: { id: 'u1', name: 'Ada', avatar: AVATAR } },
      { id: 'a2', username: 'svc', user: null },
      { id: 'a3', username: 'bare' },
    ];

    const result = iamOmitAvatarFromRows(rows, ['user', 'avatar']);

    expect(result).toEqual([
      { id: 'a1', username: 'ada', user: { id: 'u1', name: 'Ada' } },
      { id: 'a2', username: 'svc', user: null },
      { id: 'a3', username: 'bare' },
    ]);
    expect('avatar' in (result[0].user as object)).toBe(false);
  });

  it('does not touch an avatar outside the given path', () => {
    const rows = [{ id: 'a1', avatar: 'kept', user: { id: 'u1', avatar: AVATAR } }];

    expect(iamOmitAvatarFromRows(rows, ['user', 'avatar'])).toEqual([
      { id: 'a1', avatar: 'kept', user: { id: 'u1' } },
    ]);
  });

  it('does not mutate the rows it receives', () => {
    const rows = [{ id: 'a1', user: { id: 'u1', avatar: AVATAR } }];

    iamOmitAvatarFromRows(rows, ['user', 'avatar']);

    expect(rows[0].user.avatar).toBe(AVATAR);
  });

  it('returns an empty page for an empty page', () => {
    expect(iamOmitAvatarFromRows([], ['avatar'])).toEqual([]);
  });
});
