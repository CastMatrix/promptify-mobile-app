import { z } from 'zod';

export const emailSchema = z.email({ error: 'Enter a valid email address.' });

export const loginPasswordSchema = z
  .string()
  .min(1, { error: 'Enter your password.' });

export const registerPasswordSchema = z
  .string()
  .min(12, { error: 'Use at least 12 characters.' })
  .regex(/[a-z]/, { error: 'Include a lowercase letter.' })
  .regex(/[A-Z]/, { error: 'Include an uppercase letter.' })
  .regex(/[0-9]/, { error: 'Include a number.' })
  .regex(/[^A-Za-z0-9]/, { error: 'Include a symbol.' });

export const loginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, { error: 'Enter your name.' }),
  email: emailSchema,
  password: registerPasswordSchema,
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
