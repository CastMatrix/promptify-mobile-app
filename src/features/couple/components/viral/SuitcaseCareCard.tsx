import { View } from 'react-native';

import {
  AppButton,
  AppInput,
  AppSwitch,
  AppText,
} from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { useCoupleStore } from '../../store/useCoupleStore';
import { LabCard } from './LabCard';

const SLIDES = [
  { kind: 'Voice', title: 'You are safe' },
  { kind: 'Voice', title: 'Breathe with me' },
  { kind: 'Voice', title: 'I am here' },
  { kind: 'Photo', title: 'Sunday window' },
  { kind: 'Photo', title: 'Tea cup' },
  { kind: 'Photo', title: 'Our bench' },
];

export function SuitcaseCareCard() {
  const theme = useTheme();
  const suitcase = useCoupleStore(state => state.petSuitcase);
  const care = useCoupleStore(state => state.carePackage);
  const setSuitcasePacked = useCoupleStore(state => state.setSuitcasePacked);
  const bringPetHome = useCoupleStore(state => state.bringPetHome);
  const setRoughDay = useCoupleStore(state => state.setRoughDay);
  const setSweetNote = useCoupleStore(state => state.setSweetNote);
  const setCareSlide = useCoupleStore(state => state.setCareSlide);
  const slide = SLIDES[care.activeSlideIndex] ?? SLIDES[0];

  return (
    <LabCard title="Suitcase lock-out & care package">
      <AppText>{suitcase.reason}</AppText>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {`Ignored check-ins: ${suitcase.partnerIgnoredCount}`}
      </AppText>
      <AppSwitch
        label="Suitcase packed"
        value={suitcase.suitcasePacked}
        onValueChange={setSuitcasePacked}
      />
      <AppButton
        label="Send Doodle to Bring Back"
        disabled={!suitcase.suitcasePacked}
        onPress={bringPetHome}
      />
      <AppSwitch
        label="Having a rough day"
        value={care.roughDayActive}
        onValueChange={setRoughDay}
      />
      <AppInput
        label="Sweet note"
        value={care.sweetNote}
        onChangeText={setSweetNote}
      />
      {slide ? (
        <View
          style={{
            minHeight: 88,
            borderRadius: theme.radius.lg,
            padding: theme.spacing.md,
            justifyContent: 'flex-end',
            backgroundColor: care.roughDayActive
              ? theme.colors.lavender
              : theme.colors.surfaceElevated,
          }}
        >
          <AppText variant="label">
            {`${slide.kind} ${care.activeSlideIndex + 1} of ${SLIDES.length}`}
          </AppText>
          <AppText variant="title">{slide.title}</AppText>
        </View>
      ) : null}
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {`${care.voiceCount} voice notes · ${care.photoCount} comfort photos`}
      </AppText>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <AppButton
          label="Previous"
          variant="outline"
          disabled={care.activeSlideIndex === 0}
          onPress={() => setCareSlide(care.activeSlideIndex - 1)}
        />
        <AppButton
          label="Next"
          disabled={care.activeSlideIndex >= SLIDES.length - 1}
          onPress={() => setCareSlide(care.activeSlideIndex + 1)}
        />
      </View>
    </LabCard>
  );
}
