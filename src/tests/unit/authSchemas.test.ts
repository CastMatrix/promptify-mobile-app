import {
  loginSchema,
  registerSchema,
} from '../../features/auth/schemas/authSchemas';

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
