import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { WISH_STATUSES, type WishStatus } from '../../model/wishlist';

export function DreamProgressStepper({
  status,
  onSelect,
}: {
  status: WishStatus;
  onSelect: (status: WishStatus) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const currentIndex = WISH_STATUSES.indexOf(status);

  return (
    <View style={{ gap: theme.spacing.md }}>
      <AppText variant="label">{t('wishlist.progressTitle')}</AppText>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        {WISH_STATUSES.map((step, index) => {
          const reached = index <= currentIndex;
          const active = step === status;
          return (
            <View key={step} style={{ flex: 1, alignItems: 'center' }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  width: '100%',
                }}
              >
                <View
                  style={{
                    flex: 1,
                    height: 2,
                    backgroundColor:
                      index === 0
                        ? 'transparent'
                        : reached
                        ? theme.colors.primary
                        : theme.colors.border,
                  }}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={t(`wishlist.statuses.${step}`)}
                  onPress={() => onSelect(step)}
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: reached
                      ? theme.colors.primary
                      : theme.colors.surface,
                    borderWidth: 2,
                    borderColor: reached
                      ? theme.colors.primary
                      : theme.colors.border,
                  }}
                />
                <View
                  style={{
                    flex: 1,
                    height: 2,
                    backgroundColor:
                      index === WISH_STATUSES.length - 1
                        ? 'transparent'
                        : index < currentIndex
                        ? theme.colors.primary
                        : theme.colors.border,
                  }}
                />
              </View>
              <AppText
                variant="caption"
                align="center"
                color={active ? theme.colors.text : theme.colors.textSecondary}
                style={{ marginTop: theme.spacing.xs }}
              >
                {t(`wishlist.statuses.${step}`)}
              </AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
}
