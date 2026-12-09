import { useEffect } from 'react';
import { Appearance, NativeModules, Platform } from 'react-native';

import { usePreferencesStore } from '../../settings/store/preferencesStore';
import { petTitle } from '../components/CompanionPetCard';
import { useCoupleStore } from '../store/useCoupleStore';

type HomeWidgetNative = {
  setSnapshot: (snapshot: string) => void;
};

function isDark(preference: 'system' | 'light' | 'dark'): boolean {
  if (preference === 'dark') {
    return true;
  }
  if (preference === 'light') {
    return false;
  }
  return Appearance.getColorScheme() === 'dark';
}

export function publishHomeWidget(): void {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') {
    return;
  }
  const bridge = NativeModules.HomeWidget as HomeWidgetNative | undefined;
  if (!bridge) {
    return;
  }
  const state = useCoupleStore.getState();
  const flight = state.flightTracker;
  const pet = state.companionPet;
  bridge.setSnapshot(
    JSON.stringify({
      title: `${state.you} & ${state.partner}`,
      mood: state.partnerMood,
      flight: `${flight.flightNumber}  ${flight.originCode} → ${flight.destinationCode}  ·  ${flight.progressPercent}%`,
      detail: `${petTitle(pet)}  ·  ${pet.streakDays}d streak  ·  ${
        state.nowPlaying.trackTitle
      }`,
      dark: isDark(usePreferencesStore.getState().theme),
    }),
  );
}

export function useHomeWidgetSync(): void {
  useEffect(() => {
    if (Platform.OS !== 'android' && Platform.OS !== 'ios') {
      return undefined;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        timer = null;
        publishHomeWidget();
      }, 400);
    };
    schedule();
    const unsubCouple = useCoupleStore.subscribe(schedule);
    const unsubPrefs = usePreferencesStore.subscribe(schedule);
    const appearance = Appearance.addChangeListener(schedule);
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
      unsubCouple();
      unsubPrefs();
      appearance.remove();
    };
  }, []);
}
