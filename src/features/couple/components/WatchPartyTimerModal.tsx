import { useEffect } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '../../../localization/formatting';

import {
  AppButton,
  AppInput,
  AppText,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { PlayFrame } from './PlayFrame';
import type { WatchPlatform } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const PLATFORMS: WatchPlatform[] = [
  'Netflix',
  'JioHotstar',
  'YouTube',
  'Prime',
];

export function WatchPartyTimerModal() {
  const theme = useTheme();
  const { t } = useTranslation();
  const partner = useCoupleStore(state => state.partner);
  const party = useCoupleStore(state => state.watchParty);
  const setWatchPlatform = useCoupleStore(state => state.setWatchPlatform);
  const setWatchTitle = useCoupleStore(state => state.setWatchTitle);
  const setPartnerReady = useCoupleStore(state => state.setPartnerReady);
  const setWatchCountdown = useCoupleStore(state => state.setWatchCountdown);

  useEffect(() => {
    if (party.status !== 'counting' || party.countdownValue === null) {
      return undefined;
    }
    const timer = setTimeout(() => {
      if (party.countdownValue === null) {
        return;
      }
      if (party.countdownValue <= 1) {
        setWatchCountdown('playing', null);
        return;
      }
      setWatchCountdown('counting', party.countdownValue - 1);
    }, 900);
    return () => clearTimeout(timer);
  }, [party.countdownValue, party.status, setWatchCountdown]);

  const headline =
    party.status === 'playing'
      ? t('watchParty.playHeadline')
      : party.countdownValue === null
      ? t('watchParty.readyHeadline')
      : formatNumber(party.countdownValue);

  return (
    <PlayFrame
      kicker={t('play.segments.trip')}
      title={t('play.tiles.watchParty.title')}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {PLATFORMS.map(platform => (
          <AppButton
            key={platform}
            label={platform}
            variant={
              party.selectedPlatform === platform ? 'primary' : 'outline'
            }
            fullWidth={false}
            onPress={() => setWatchPlatform(platform)}
          />
        ))}
      </View>
      <AppInput
        label={t('watchParty.showField')}
        value={party.titleHint}
        onChangeText={setWatchTitle}
        placeholder={t('watchParty.showPlaceholder')}
      />
      <AppButton
        label={
          party.partnerReady
            ? t('watchParty.partnerReady', { partner })
            : t('watchParty.markReady', { partner })
        }
        variant={party.partnerReady ? 'secondary' : 'outline'}
        onPress={() => setPartnerReady(!party.partnerReady)}
      />
      <View
        style={{
          minHeight: 140,
          borderRadius: theme.radius.xl,
          backgroundColor: theme.colors.primary,
          borderWidth: 6,
          borderColor: 'rgba(255,255,255,0.35)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppText variant="display" color={theme.colors.onPrimary}>
          {headline}
        </AppText>
      </View>
      <AppButton
        label={t('watchParty.startButton')}
        disabled={party.status === 'counting' || !party.partnerReady}
        onPress={() => setWatchCountdown('counting', 3)}
      />
      <AppButton
        label={t('watchParty.replayButton')}
        variant="ghost"
        disabled={party.status === 'counting'}
        onPress={() => setWatchCountdown('idle', null)}
      />
    </PlayFrame>
  );
}
