import axios from 'axios';

import { readFieldErrors, toApiError } from '../../core/api/apiError';

describe('API errors', () => {
  it('maps network failures to a safe message', () => {
    const error = toApiError(new axios.AxiosError('offline', 'ERR_NETWORK'));
    expect(error.isNetworkError).toBe(true);
    expect(error.userMessage).not.toContain('ERR_NETWORK');
  });

  it('reads only string field messages', () => {
    expect(
      readFieldErrors({ fields: { email: 'Already used', password: 12 } }),
    ).toEqual({
      email: 'Already used',
    });
  });

  it('maps validation details onto form fields', () => {
    expect(
      readFieldErrors({
        success: false,
        message: 'Request validation failed',
        error: {
          code: 'VALIDATION_ERROR',
          details: [
            { path: 'body.email', message: 'Invalid email address' },
            {
              path: 'body.password',
              message: 'Password must be at least 12 characters',
            },
          ],
        },
      }),
    ).toEqual({
      email: 'Invalid email address',
      password: 'Password must be at least 12 characters',
    });
  });
});
