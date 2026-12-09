import { z } from 'zod';

import { ApiContractError } from '../errors/AppError';

const roleSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  isSystem: z.boolean(),
  permissions: z.array(z.string()),
});

const permissionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
});

export interface RoleRecord {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: string[];
}

export interface PermissionRecord {
  id: string;
  name: string;
  description: string;
}

export function parseRole(payload: unknown): RoleRecord {
  const parsed = roleSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiContractError(
      'The role response was not in the expected shape.',
    );
  }
  return parsed.data;
}

export function parsePermission(payload: unknown): PermissionRecord {
  const parsed = permissionSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiContractError(
      'The permission response was not in the expected shape.',
    );
  }
  return parsed.data;
}
