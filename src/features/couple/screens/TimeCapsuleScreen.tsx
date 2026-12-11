import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import {
  AppButton,
  AppInput,
  AppModal,
  AppText,
  AppTextArea,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { CapsuleMail } from '../components/CapsuleMail';
import { PlayFrame } from '../components/PlayFrame';
import type { CapsuleMedia, TimeCapsule } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';
import { formatNumber } from '../../../localization/formatting';

const OCCASIONS: { labelKey: string; days: number }[] = [
  { labelKey: 'capsule.occasions.anniversary', days: 42 },
  { labelKey: 'capsule.occasions.birthday', days: 18 },
  { labelKey: 'capsule.occasions.newYear', days: 24 },
  { labelKey: 'capsule.occasions.nextVisit', days: 7 },
];

const MEDIA: CapsuleMedia[] = ['letter', 'photo', 'video'];

function mediaLabel(t: TFunction, kind: CapsuleMedia): string {
  return t(`capsule.media.${kind}`);
}

export function TimeCapsuleScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const partner = useCoupleStore(state => state.partner);
  const capsules = useCoupleStore(state => state.timeCapsules);
  const addTimeCapsule = useCoupleStore(state => state.addTimeCapsule);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [occasion, setOccasion] = useState(
    OCCASIONS[0] ?? { labelKey: 'capsule.occasions.anniversary', days: 42 },
  );
  const [media, setMedia] = useState<CapsuleMedia>('letter');
  const opened = capsules.find(item => item.id === openId) ?? null;

  const letterWash = theme.mode === 'dark' ? '#2A2440' : '#F6F1FF';

  return (
    <PlayFrame
      kicker={t('play.segments.dates')}
      title={t('play.tiles.timeCapsules.title')}
    >
      {capsules.map(item => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          onPress={() => setOpenId(item.id)}
          style={{
            padding: theme.spacing.lg,
            borderRadius: theme.radius.xl,
            backgroundColor: item.isUnlocked
              ? theme.mode === 'dark'
                ? '#3A3020'
                : '#FFF6DE'
              : letterWash,
            gap: theme.spacing.xs,
          }}
        >
          <AppText variant="title">{item.title}</AppText>
          <AppText variant="label">{mediaLabel(t, item.mediaType)}</AppText>
          <AppText color={theme.colors.textSecondary}>
            {item.isUnlocked
              ? t('capsule.unlocked')
              : t('capsule.unlocksIn', {
                  days: formatNumber(item.daysRemaining),
                  date: item.unlockDateLabel,
                })}
          </AppText>
        </Pressable>
      ))}
      <AppButton
        label={t('capsule.createTitle')}
        onPress={() => setCreating(true)}
      />
      <AppModal
        visible={creating}
        title={t('capsule.createTitle')}
        onClose={() => setCreating(false)}
      >
        <AppInput
          label={t('common.title')}
          value={title}
          onChangeText={setTitle}
        />
        <AppText variant="label">{t('capsule.unlockOccasion')}</AppText>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: theme.spacing.sm,
          }}
        >
          {OCCASIONS.map(option => (
            <AppButton
              key={option.labelKey}
              label={t(option.labelKey)}
              variant={
                occasion.labelKey === option.labelKey ? 'primary' : 'outline'
              }
              fullWidth={false}
              onPress={() => setOccasion(option)}
            />
          ))}
        </View>
        <AppText variant="label">{t('capsule.mediaHeading')}</AppText>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: theme.spacing.sm,
          }}
        >
          {MEDIA.map(option => (
            <AppButton
              key={option}
              label={mediaLabel(t, option)}
              variant={media === option ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => setMedia(option)}
            />
          ))}
        </View>
        <AppTextArea
          label={t('common.note')}
          value={note}
          onChangeText={setNote}
        />
        <AppButton
          label={t('capsule.sealIt')}
          onPress={() => {
            if (title.trim().length === 0) {
              return;
            }
            addTimeCapsule({
              title: title.trim(),
              unlockDateLabel: t(occasion.labelKey),
              daysRemaining: occasion.days,
              mediaType: media,
              previewText: note.trim() || t('capsule.defaultPreview'),
            });
            setTitle('');
            setNote('');
            setCreating(false);
          }}
        />
      </AppModal>
      <Reveal
        capsule={opened}
        partner={partner}
        onClose={() => setOpenId(null)}
      />
    </PlayFrame>
  );
}

function Reveal({
  capsule,
  partner,
  onClose,
}: {
  capsule: TimeCapsule | null;
  partner: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AppModal
      visible={capsule !== null}
      title={capsule?.title ?? t('capsule.revealFallback')}
      onClose={onClose}
    >
      {capsule ? <CapsuleMail capsule={capsule} partner={partner} /> : null}
    </AppModal>
  );
}
