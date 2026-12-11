import { apiClient } from './apiClient';
import { apiContract, fillPath } from './contracts/endpoints';
import { readPagination, readSuccessData } from './envelope';
import type { UserAccount, UserListQuery } from './apiTypes';
import { parsePermission, parseRole, type RoleRecord } from './role';
import { parseUser } from './user';
import { ApiContractError } from '../errors/AppError';

export interface UserPage {
  users: UserAccount[];
  pagination: ReturnType<typeof readPagination>;
}

function requireArray(data: unknown, label: string): unknown[] {
  if (!Array.isArray(data)) {
    throw new ApiContractError(`${label} was not in the expected shape.`);
  }
  return data;
}

export async function fetchCurrentUser(): Promise<UserAccount> {
  const response = await apiClient.get(apiContract.auth.session.path);
  return parseUser(readSuccessData(response.data));
}

export async function listUsers(query: UserListQuery = {}): Promise<UserPage> {
  const response = await apiClient.get(apiContract.users.list.path, {
    params: query,
  });
  return {
    users: requireArray(readSuccessData(response.data), 'The user list').map(
      parseUser,
    ),
    pagination: readPagination(response.data),
  };
}

export async function getUser(id: string): Promise<UserAccount> {
  const response = await apiClient.get(
    fillPath(apiContract.users.get.path, { id }),
  );
  return parseUser(readSuccessData(response.data));
}

export async function updateUserName(
  id: string,
  name: string,
): Promise<UserAccount> {
  const response = await apiClient.patch(
    fillPath(apiContract.users.update.path, { id }),
    { name },
  );
  return parseUser(readSuccessData(response.data));
}

export async function updateUserAvatar(
  id: string,
  avatarKey: string | null,
): Promise<UserAccount> {
  const response = await apiClient.patch(
    fillPath(apiContract.users.update.path, { id }),
    { avatarKey },
  );
  return parseUser(readSuccessData(response.data));
}

export async function updateUserLocale(
  id: string,
  locale: string,
): Promise<UserAccount> {
  const response = await apiClient.patch(
    fillPath(apiContract.users.update.path, { id }),
    { locale },
  );
  return parseUser(readSuccessData(response.data));
}

export async function deleteUser(id: string): Promise<void> {
  await apiClient.delete(fillPath(apiContract.users.remove.path, { id }));
}

export async function assignUserRole(
  id: string,
  role: string,
): Promise<RoleRecord> {
  const response = await apiClient.post(
    fillPath(apiContract.users.assignRole.path, { id }),
    { role },
  );
  return parseRole(readSuccessData(response.data));
}

export async function removeUserRole(
  id: string,
  roleId: string,
): Promise<void> {
  await apiClient.delete(
    fillPath(apiContract.users.removeRole.path, { id, roleId }),
  );
}

export async function listRoles(): Promise<RoleRecord[]> {
  const response = await apiClient.get(apiContract.roles.list.path);
  return requireArray(readSuccessData(response.data), 'The role list').map(
    parseRole,
  );
}

export async function listPermissions() {
  const response = await apiClient.get(apiContract.permissions.list.path);
  return requireArray(
    readSuccessData(response.data),
    'The permission list',
  ).map(parsePermission);
}
