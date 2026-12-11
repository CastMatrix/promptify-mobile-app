import type { TFunction } from 'i18next';

import {
  createLoginSchema,
  createRegisterSchema,
} from '../../features/auth/schemas/authSchemas';
import i18n from '../../localization/i18n';

const t = i18n.t.bind(i18n) as TFunction;
const loginSchema = createLoginSchema(t);
const registerSchema = createRegisterSchema(t);

describe('loginSchema', () => {
  it('rejects an empty password', () => {
    const result = loginSchema.safeParse({
      email: 'ada@example.com',
      password: '',
    });
    expect(result.success).toBe(false);
  });

  it('accepts the password the server will check', () => {
    const result = loginSchema.safeParse({
      email: 'ada@example.com',
      password: 'Correct1Horse',
    });
    expect(result.success).toBe(true);
  });
});

describe('registerSchema', () => {
  it('requires the password rules confirmed by the API', () => {
    expect(
      registerSchema.safeParse({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'Correct1Horse',
      }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'Correct1Horse!',
      }).success,
    ).toBe(true);
  });
});
