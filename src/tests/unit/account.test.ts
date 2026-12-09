import { parseRole } from '../../core/api/role';
import { parseUser } from '../../core/api/user';

describe('account responses', () => {
  it('reads a user list row that has no permissions', () => {
    expect(
      parseUser({
        id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
        email: 'ada@example.com',
        name: 'Ada',
        status: 'active',
        roles: ['user'],
        lastLoginAt: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      }).permissions,
    ).toEqual([]);
  });

  it('reads a role with its permissions', () => {
    expect(
      parseRole({
        id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
        name: 'user',
        description: 'Standard account',
        isSystem: true,
        permissions: ['users:read'],
      }).name,
    ).toBe('user');
  });
});
