import { z } from 'zod';
import type { TFunction } from 'i18next';

/**
 * Validation schemas built with the active translator so error copy
 * follows the user's language. Screens memoize these on `t`.
 */
export function createLoginSchema(t: TFunction) {
  return z.object({
    email: z.email({ error: t('validation.emailInvalid') }),
    password: z.string().min(1, { error: t('validation.passwordRequired') }),
  });
}

export function createRegisterSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, { error: t('validation.nameRequired') }),
    email: z.email({ error: t('validation.emailInvalid') }),
    password: z
      .string()
      .min(12, { error: t('validation.passwordTooShort') })
      .regex(/[a-z]/, { error: t('validation.passwordLowercase') })
      .regex(/[A-Z]/, { error: t('validation.passwordUppercase') })
      .regex(/[0-9]/, { error: t('validation.passwordNumber') })
      .regex(/[^A-Za-z0-9]/, { error: t('validation.passwordSymbol') }),
  });
}

export type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>;
export type RegisterFormValues = z.infer<
  ReturnType<typeof createRegisterSchema>
>;
