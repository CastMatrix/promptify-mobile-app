import { useQuery } from '@tanstack/react-query';

import { fetchCurrentUser } from '../../../core/api/usersApi';
import { toUserMessage } from '../../../core/errors/AppError';
import {
  AppAvatar,
  AppErrorState,
  AppLoader,
  AppText,
  Screen,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';

export function ProfileScreen() {
  const theme = useTheme();
  const query = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: fetchCurrentUser,
  });

  if (query.isPending) {
    return <AppLoader label="Loading profile" />;
  }

  if (query.isError) {
    return (
      <Screen>
        <AppErrorState
          title="Profile unavailable"
          message={toUserMessage(query.error)}
          onAction={() => {
            void query.refetch();
          }}
        />
      </Screen>
    );
  }

  const user = query.data;
  const roles =
    user.roles.length > 0 ? user.roles.join(', ') : 'No roles assigned';

  return (
    <Screen>
      <AppAvatar name={user.name} size="lg" />
      <AppText variant="headline">{user.name}</AppText>
      <AppText color={theme.colors.textSecondary}>{user.email}</AppText>
      <AppText color={theme.colors.textSecondary}>{roles}</AppText>
    </Screen>
  );
}
