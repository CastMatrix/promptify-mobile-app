import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { login } from '../../../core/auth/authManager';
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
  createLoginSchema,
  type LoginFormValues,
} from '../schemas/authSchemas';

export function LoginScreen({ onRegister }: { onRegister: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const schema = useMemo(() => createLoginSchema(t), [t]);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    try {
      const tokens = await login({
        email: values.email,
        password: values.password,
      });
      await establishSession(tokens);
      await logAnalyticsEvent('login_succeeded');
    } catch (error) {
      setFormError(toUserMessage(error));
    }
  });

  return (
    <Screen>
      <AppText variant="display">Promptify</AppText>
      <AppText color={theme.colors.textSecondary}>{t('auth.tagline')}</AppText>
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <AppInput
            label={t('auth.email')}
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
            label={t('auth.password')}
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
        label={t('auth.signIn')}
        loading={isSubmitting}
        onPress={() => void onSubmit()}
      />
      <AppButton
        label={t('auth.createAnAccount')}
        variant="ghost"
        onPress={onRegister}
      />
    </Screen>
  );
}
