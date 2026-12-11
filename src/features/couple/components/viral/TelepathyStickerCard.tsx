import { useEffect } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '../../../../localization/formatting';

import {
  AppButton,
  AppInput,
  AppText,
} from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { useCoupleStore } from '../../store/useCoupleStore';
import { LabCard } from './LabCard';

export function TelepathyStickerCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const game = useCoupleStore(state => state.telepathyGame);
  const stickers = useCoupleStore(state => state.customStickers);
  const setTelepathyEntry = useCoupleStore(state => state.setTelepathyEntry);
  const startTelepathy = useCoupleStore(state => state.startTelepathy);
  const tickTelepathy = useCoupleStore(state => state.tickTelepathy);
  const addCutoutSticker = useCoupleStore(state => state.addCutoutSticker);
  const revealed = !game.isRunning && game.secondsLeft === 0;
  let timerLabel = formatNumber(10);
  if (game.isRunning) {
    timerLabel = formatNumber(game.secondsLeft);
  } else if (revealed) {
    timerLabel = t('telepathy.revealWord');
  }

  useEffect(() => {
    if (!game.isRunning) {
      return undefined;
    }
    const timer = setInterval(() => tickTelepathy(), 1000);
    return () => clearInterval(timer);
  }, [game.isRunning, tickTelepathy]);

  return (
    <LabCard title={t('telepathy.title')}>
      <AppText variant="label">{game.prompt}</AppText>
      <AppText variant="display">{timerLabel}</AppText>
      <AppInput
        label={t('telepathy.answerField')}
        value={game.myEntry}
        onChangeText={setTelepathyEntry}
        placeholder={t('telepathy.answerPlaceholder')}
        editable={!game.isRunning || game.secondsLeft > 0}
      />
      <AppButton
        label={t('telepathy.startButton')}
        disabled={game.isRunning}
        onPress={startTelepathy}
      />
      {revealed ? (
        <View
          style={{
            gap: theme.spacing.xs,
            padding: theme.spacing.md,
            borderRadius: theme.radius.lg,
            backgroundColor: theme.colors.surfaceElevated,
          }}
        >
          <AppText>
            {t('telepathy.youLine', { entry: game.myEntry || '—' })}
          </AppText>
          <AppText>
            {t('telepathy.partnerLine', { entry: game.partnerEntry })}
          </AppText>
          <AppText
            variant="label"
            color={
              game.matchedBadgeUnlocked
                ? theme.colors.primary
                : theme.colors.textSecondary
            }
          >
            {game.matchedBadgeUnlocked
              ? t('telepathy.matchBadge')
              : t('telepathy.notMatch')}
          </AppText>
        </View>
      ) : (
        <AppText color={theme.colors.textSecondary}>
          {t('telepathy.hiddenLine')}
        </AppText>
      )}
      <AppButton
        label={t('telepathy.cutoutButton')}
        onPress={addCutoutSticker}
      />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {stickers.map(sticker => (
          <View
            key={sticker.id}
            style={{
              minWidth: 88,
              minHeight: 64,
              borderRadius: theme.radius.lg,
              alignItems: 'center',
              justifyContent: 'center',
              padding: theme.spacing.sm,
              backgroundColor: sticker.cutoutReady
                ? theme.colors.secondary
                : theme.colors.surfaceElevated,
            }}
          >
            <AppText variant="title">{sticker.emojiOrTag}</AppText>
            <AppText variant="caption">{sticker.label}</AppText>
          </View>
        ))}
      </View>
    </LabCard>
  );
}
