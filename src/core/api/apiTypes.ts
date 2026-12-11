export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt?: number;
}

export interface FieldErrors {
  [field: string]: string;
}

export type UserStatus = 'active' | 'suspended' | 'deleted';

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  /** Language preference: 'en' | 'ta' | 'hi'. */
  locale: string;
  avatarUrl: string | null;
  status: UserStatus;
  roles: string[];
  permissions: string[];
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface UserListQuery {
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'name' | 'email';
  sortOrder?: 'ASC' | 'DESC';
  search?: string;
  status?: 'active' | 'suspended';
}
