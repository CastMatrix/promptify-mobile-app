import { View } from 'react-native';

import { useTheme } from '../themes/ThemeContext';
import { AppButton } from './AppButton';
import { AppText } from './AppText';

interface StateProps {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function AppEmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: StateProps) {
  return (
    <StateView
      title={title}
      message={message}
      actionLabel={actionLabel}
      onAction={onAction}
    />
  );
}

export function AppErrorState({
  title,
  message,
  actionLabel = 'Try again',
  onAction,
}: StateProps) {
  return (
    <StateView
      title={title}
      message={message}
      actionLabel={actionLabel}
      onAction={onAction}
    />
  );
}

function StateView({ title, message, actionLabel, onAction }: StateProps) {
  const theme = useTheme();
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: theme.spacing.xxl,
        gap: theme.spacing.md,
        backgroundColor: theme.colors.background,
      }}
    >
      <AppText variant="title" align="center">
        {title}
      </AppText>
      <AppText variant="body" color={theme.colors.textSecondary} align="center">
        {message}
      </AppText>
      {actionLabel && onAction ? (
        <AppButton label={actionLabel} onPress={onAction} fullWidth={false} />
      ) : null}
    </View>
  );
}

export function AppDivider() {
  const theme = useTheme();
  return (
    <View
      style={{ height: 1, backgroundColor: theme.colors.border, width: '100%' }}
    />
  );
}

export function AppBadge({ label }: { label: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.pill,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.xs,
        borderWidth: 1,
        borderColor: theme.colors.border,
      }}
    >
      <AppText variant="caption">{label}</AppText>
    </View>
  );
}
