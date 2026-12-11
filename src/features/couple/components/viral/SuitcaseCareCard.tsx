import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '../../../../localization/formatting';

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

const SLIDE_TITLE_KEYS = [
  'suitcase.slideTitles.voice1',
  'suitcase.slideTitles.voice2',
  'suitcase.slideTitles.voice3',
  'suitcase.slideTitles.photo1',
  'suitcase.slideTitles.photo2',
  'suitcase.slideTitles.photo3',
] as const;

export function SuitcaseCareCard() {
  const theme = useTheme();
  const { t } = useTranslation();
  const suitcase = useCoupleStore(state => state.petSuitcase);
  const care = useCoupleStore(state => state.carePackage);
  const setSuitcasePacked = useCoupleStore(state => state.setSuitcasePacked);
  const bringPetHome = useCoupleStore(state => state.bringPetHome);
  const setRoughDay = useCoupleStore(state => state.setRoughDay);
  const setSweetNote = useCoupleStore(state => state.setSweetNote);
  const setCareSlide = useCoupleStore(state => state.setCareSlide);
  const slide = SLIDES[care.activeSlideIndex] ?? SLIDES[0];

  return (
    <LabCard title={t('suitcase.title')}>
      <AppText>{suitcase.reason}</AppText>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {t('suitcase.ignoredLine', {
          count: formatNumber(suitcase.partnerIgnoredCount),
        })}
      </AppText>
      <AppSwitch
        label={t('suitcase.packedSwitch')}
        value={suitcase.suitcasePacked}
        onValueChange={setSuitcasePacked}
      />
      <AppButton
        label={t('suitcase.sendDoodleButton')}
        disabled={!suitcase.suitcasePacked}
        onPress={bringPetHome}
      />
      <AppSwitch
        label={t('suitcase.roughDaySwitch')}
        value={care.roughDayActive}
        onValueChange={setRoughDay}
      />
      <AppInput
        label={t('suitcase.sweetNoteField')}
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
            {t('suitcase.slideLine', {
              kind:
                slide.kind === 'Photo'
                  ? t('suitcase.slidePhoto')
                  : t('suitcase.slideVoice'),
              current: formatNumber(care.activeSlideIndex + 1),
              total: formatNumber(SLIDES.length),
            })}
          </AppText>
          <AppText variant="title">
            {t(SLIDE_TITLE_KEYS[care.activeSlideIndex] ?? SLIDE_TITLE_KEYS[0], {
              defaultValue: slide.title,
            })}
          </AppText>
        </View>
      ) : null}
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {t('suitcase.countsLine', {
          voice: formatNumber(care.voiceCount),
          photos: formatNumber(care.photoCount),
        })}
      </AppText>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <AppButton
          label={t('suitcase.previousButton')}
          variant="outline"
          disabled={care.activeSlideIndex === 0}
          onPress={() => setCareSlide(care.activeSlideIndex - 1)}
        />
        <AppButton
          label={t('suitcase.nextButton')}
          disabled={care.activeSlideIndex >= SLIDES.length - 1}
          onPress={() => setCareSlide(care.activeSlideIndex + 1)}
        />
      </View>
    </LabCard>
  );
}
