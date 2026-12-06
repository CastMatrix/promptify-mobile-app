import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { login } from '../../../core/auth/authManager';
import { establishSession } from '../../../core/auth/sessionManager';
import { toApiError } from '../../../core/api/apiError';
import { ApiContractError, toUserMessage } from '../../../core/errors/AppError';
import { logAnalyticsEvent } from '../../../core/firebase/analytics';
import {
  AppButton,
  AppInput,
  AppText,
  Screen,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { loginSchema, type LoginFormValues } from '../schemas/authSchemas';

export function LoginScreen({ onRegister }: { onRegister: () => void }) {
  const theme = useTheme();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    try {
      const tokens = await login(values);
      await establishSession(tokens);
      await logAnalyticsEvent('login_succeeded');
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.fieldErrors.email) {
        setError('email', { message: apiError.fieldErrors.email });
      }
      if (apiError.fieldErrors.password) {
        setError('password', { message: apiError.fieldErrors.password });
      }
      setFormError(
        error instanceof ApiContractError
          ? error.userMessage
          : toUserMessage(apiError),
      );
    }
  });

  return (
    <Screen>
      <AppText variant="display">Promptify</AppText>
      <AppText color={theme.colors.textSecondary}>
        Sign in with your Promptify account.
      </AppText>
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.email?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Password"
            secureTextEntry
            autoComplete="password"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.password?.message}
          />
        )}
      />
      {formError ? (
        <AppText color={theme.colors.error} accessibilityRole="alert">
          {formError}
        </AppText>
      ) : null}
      <AppButton
        label="Sign in"
        loading={isSubmitting}
        onPress={() => void onSubmit()}
      />
      <AppButton
        label="Create an account"
        variant="ghost"
        onPress={onRegister}
      />
    </Screen>
  );
}
