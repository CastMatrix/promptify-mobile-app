import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';

import {
  AppButton,
  AppDatePicker,
  AppInput,
  AppText,
  AppTextArea,
  Screen,
  useToast,
} from '../../../design-system/components';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { QaBackdrop } from '../components/QaBackdrop';
import { SoftCard } from '../components/SoftCard';
import { formatMemoryDate } from '../model/time';
import { useCoupleStore } from '../store/useCoupleStore';

const OCCASIONS = [
  { emoji: '💍', labelKey: 'specialMoment.occasions.anniversary' },
  { emoji: '✈️', labelKey: 'specialMoment.occasions.trip' },
  { emoji: '💋', labelKey: 'specialMoment.occasions.first' },
  { emoji: '😂', labelKey: 'specialMoment.occasions.laugh' },
  { emoji: '🌧️', labelKey: 'specialMoment.occasions.rain' },
  { emoji: '🏠', labelKey: 'specialMoment.occasions.home' },
  { emoji: '🎂', labelKey: 'specialMoment.occasions.birthday' },
  { emoji: '🌙', labelKey: 'specialMoment.occasions.night' },
] as const;

const fallbackOccasion = {
  emoji: '✨',
  labelKey: 'specialMoment.occasions.us',
};

export function SpecialMomentScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation();
  const toast = useToast();
  const partner = useCoupleStore(state => state.partner);
  const addMemory = useCoupleStore(state => state.addMemory);
  const memories = useCoupleStore(state => state.memories);
  const moments = memories.filter(item => item.kind === 'moment');
  const opening = OCCASIONS[0] ?? fallbackOccasion;
  const [occasion, setOccasion] = useState<(typeof OCCASIONS)[number]>(opening);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [when, setWhen] = useState(() => new Date());
  const wash = theme.mode === 'dark' ? '#3A2A24' : '#FFF4EA';

  const save = () => {
    const typed = title.trim();
    const name = typed.length > 0 ? typed : t(occasion.labelKey);
    const story = note.trim();
    const occurred = Number.isNaN(when.getTime()) ? new Date() : when;
    addMemory({
      id: `moment-${Date.now()}`,
      kind: 'moment',
      emoji: occasion.emoji,
      title: name,
      note: story.length > 0 ? story : undefined,
      createdAt: occurred.toISOString(),
    });
    setTitle('');
    setNote('');
    toast.show(t('specialMoment.savedToast', { partner }));
  };

  return (
    <Screen edges={['top', 'left', 'right']} backdrop={<QaBackdrop />}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: theme.spacing.md,
        }}
      >
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('specialMoment.kicker')}
          </AppText>
          <AppText variant="headline">
            {t('play.tiles.specialMoment.title')}
          </AppText>
        </View>
        <AppButton
          label={t('common.close')}
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
      <SoftCard style={{ backgroundColor: wash, alignItems: 'center' }}>
        <AppText variant="headline">{occasion.emoji}</AppText>
        <AppText variant="title">{t(occasion.labelKey)}</AppText>
        <AppText
          variant="caption"
          color={theme.colors.textSecondary}
          align="center"
        >
          {t('specialMoment.staysInVault', { partner })}
        </AppText>
      </SoftCard>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {OCCASIONS.map(option => {
          const selected = option.emoji === occasion.emoji;
          return (
            <Pressable
              key={option.labelKey}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t(option.labelKey)}
              onPress={() => setOccasion(option)}
              style={{
                minHeight: Dimensions.touchTarget,
                minWidth: Dimensions.touchTarget,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.pill,
                borderWidth: 1,
                borderColor: selected
                  ? theme.colors.primary
                  : 'rgba(255,255,255,0.7)',
                backgroundColor: selected
                  ? theme.colors.primary
                  : 'rgba(255,255,255,0.55)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText variant="label">{option.emoji}</AppText>
            </Pressable>
          );
        })}
      </View>
      <AppInput
        label={t('specialMoment.nameField')}
        value={title}
        onChangeText={setTitle}
        placeholder={t(occasion.labelKey)}
        helperText={t('specialMoment.nameHelper')}
        maxLength={60}
      />
      <AppTextArea
        label={t('specialMoment.whatHappened')}
        value={note}
        onChangeText={setNote}
        placeholder={t('specialMoment.notePlaceholder')}
        maxLength={280}
      />
      <AppDatePicker
        label={t('specialMoment.whenField')}
        value={when}
        onChange={setWhen}
      />
      <AppButton label={t('specialMoment.saveMoment')} onPress={save} />
      {moments.length > 0 ? (
        <View style={{ gap: theme.spacing.sm }}>
          <AppText variant="title">{t('specialMoment.alreadyKept')}</AppText>
          {moments.map(item => (
            <SoftCard key={item.id}>
              <AppText variant="label">
                {`${item.emoji ?? '✨'}  ${item.title}`}
              </AppText>
              {item.note ? (
                <AppText variant="caption" color={theme.colors.textSecondary}>
                  {item.note}
                </AppText>
              ) : null}
              <AppText variant="caption" color={theme.colors.textSecondary}>
                {formatMemoryDate(item.createdAt)}
              </AppText>
            </SoftCard>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
