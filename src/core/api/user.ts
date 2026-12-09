import { z } from 'zod';

import { ApiContractError } from '../errors/AppError';
import type { UserAccount } from './apiTypes';

const userSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  name: z.string(),
  status: z.enum(['active', 'suspended', 'deleted']),
  roles: z.array(z.string()),
  permissions: z.array(z.string()).optional(),
  lastLoginAt: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export function parseUser(payload: unknown): UserAccount {
  const parsed = userSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiContractError(
      'The account response was not in the expected shape.',
    );
  }
  return {
    ...parsed.data,
    permissions: parsed.data.permissions ?? [],
    lastLoginAt: parsed.data.lastLoginAt ?? null,
  };
}
