import { useEffect } from 'react';
import { View } from 'react-native';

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
      ? 'PLAY!'
      : party.countdownValue === null
      ? 'Ready'
      : String(party.countdownValue);

  return (
    <PlayFrame kicker="Trip" title="Watch party">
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
        label="Show or film"
        value={party.titleHint}
        onChangeText={setWatchTitle}
        placeholder="Crime thriller episode"
      />
      <AppButton
        label={
          party.partnerReady
            ? `${partner} is ready to hit play`
            : `Mark ${partner} ready`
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
        label="Start 3... 2... 1... Play"
        disabled={party.status === 'counting' || !party.partnerReady}
        onPress={() => setWatchCountdown('counting', 3)}
      />
      <AppButton
        label="Replay"
        variant="ghost"
        disabled={party.status === 'counting'}
        onPress={() => setWatchCountdown('idle', null)}
      />
    </PlayFrame>
  );
}
