import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';

function Half({
  url,
  label,
  sealed,
}: {
  url: string | null;
  label: string;
  sealed: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={{ flex: 1 }}>
      {url ? (
        <Image
          source={{ uri: url }}
          style={{
            width: '100%',
            aspectRatio: 3 / 4,
            backgroundColor: theme.colors.surfaceElevated,
          }}
        />
      ) : (
        <View
          style={{
            width: '100%',
            aspectRatio: 3 / 4,
            backgroundColor: theme.mode === 'dark' ? '#2A2140' : '#E7D7F8',
            alignItems: 'center',
            justifyContent: 'center',
            padding: theme.spacing.md,
          }}
        >
          <AppText
            variant="caption"
            color={theme.colors.textSecondary}
            align="center"
          >
            {sealed ? t('splitSnap.sealed') : '—'}
          </AppText>
        </View>
      )}
      <AppText
        variant="caption"
        color={theme.colors.textSecondary}
        align="center"
        style={{ marginTop: theme.spacing.xs }}
      >
        {label}
      </AppText>
    </View>
  );
}

/** One photograph made from both partners' independent captures. */
export function SplitPhotograph({
  yourUrl,
  partnerUrl,
  partnerName,
  partnerSealed,
}: {
  yourUrl: string | null;
  partnerUrl: string | null;
  partnerName: string;
  partnerSealed: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View
      style={{
        flexDirection: 'row',
        overflow: 'hidden',
        borderRadius: theme.radius.xl,
        backgroundColor: theme.colors.surface,
      }}
    >
      <Half url={yourUrl} label={t('splitSnap.yourSplit')} sealed={false} />
      <View
        style={{
          width: 3,
          backgroundColor: theme.colors.primary,
        }}
      />
      <Half url={partnerUrl} label={partnerName} sealed={partnerSealed} />
    </View>
  );
}
