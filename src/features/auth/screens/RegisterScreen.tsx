import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { register } from '../../../core/auth/authManager';
import { establishSession } from '../../../core/auth/sessionManager';
import { toUserMessage } from '../../../core/errors/AppError';
import { logAnalyticsEvent } from '../../../core/firebase/analytics';
import {
  AppButton,
  AppInput,
  AppText,
  Screen,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import {
  registerSchema,
  type RegisterFormValues,
} from '../schemas/authSchemas';

export function RegisterScreen({ onLogin }: { onLogin: () => void }) {
  const theme = useTheme();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    try {
      const tokens = await register({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      await establishSession(tokens);
      await logAnalyticsEvent('registration_completed');
    } catch (error) {
      setFormError(toUserMessage(error));
    }
  });

  return (
    <Screen>
      <AppText variant="headline">Create account</AppText>
      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Name"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.name?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label="Email"
            autoCapitalize="none"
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
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.password?.message}
          />
        )}
      />
      {formError ? (
        <AppText color={theme.colors.error}>{formError}</AppText>
      ) : null}
      <AppButton
        label="Create account"
        loading={isSubmitting}
        onPress={() => void onSubmit()}
      />
      <AppButton
        label="I already have an account"
        variant="ghost"
        onPress={onLogin}
      />
    </Screen>
  );
}
