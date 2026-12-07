import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import {
  AppButton,
  AppInput,
  AppModal,
  AppText,
  AppTextArea,
  Screen,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { SoftCard } from '../components/SoftCard';
import type { CapsuleMedia, TimeCapsule } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const OCCASIONS: { label: string; days: number }[] = [
  { label: 'Anniversary', days: 42 },
  { label: 'Birthday', days: 18 },
  { label: 'New Year', days: 24 },
  { label: 'Next visit', days: 7 },
];

const MEDIA: CapsuleMedia[] = ['letter', 'photo', 'video'];

function mediaLabel(kind: CapsuleMedia): string {
  if (kind === 'photo') {
    return 'Photo';
  }
  if (kind === 'video') {
    return 'Video';
  }
  return 'Letter';
}

export function TimeCapsuleScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const capsules = useCoupleStore(state => state.timeCapsules);
  const addTimeCapsule = useCoupleStore(state => state.addTimeCapsule);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [occasion, setOccasion] = useState(
    OCCASIONS[0] ?? { label: 'Anniversary', days: 42 },
  );
  const [media, setMedia] = useState<CapsuleMedia>('letter');
  const opened = capsules.find(item => item.id === openId) ?? null;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <AppText variant="headline">Time capsules</AppText>
        <AppButton
          label="Close"
          variant="ghost"
          fullWidth={false}
          onPress={() => navigation.goBack()}
        />
      </View>
      {capsules.map(item => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          onPress={() => setOpenId(item.id)}
          style={{
            padding: theme.spacing.lg,
            borderRadius: theme.radius.xl,
            backgroundColor: theme.colors.surface,
            gap: theme.spacing.xs,
          }}
        >
          <AppText variant="title">{item.title}</AppText>
          <AppText variant="label">{mediaLabel(item.mediaType)}</AppText>
          <AppText color={theme.colors.textSecondary}>
            {item.isUnlocked
              ? 'Unlocked'
              : `Unlocks in ${item.daysRemaining} days • ${item.unlockDateLabel}`}
          </AppText>
        </Pressable>
      ))}
      <AppButton
        label="Create Time Capsule"
        onPress={() => setCreating(true)}
      />
      <AppModal
        visible={creating}
        title="Create Time Capsule"
        onClose={() => setCreating(false)}
      >
        <AppInput label="Title" value={title} onChangeText={setTitle} />
        <AppText variant="label">Unlock occasion</AppText>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: theme.spacing.sm,
          }}
        >
          {OCCASIONS.map(option => (
            <AppButton
              key={option.label}
              label={option.label}
              variant={occasion.label === option.label ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => setOccasion(option)}
            />
          ))}
        </View>
        <AppText variant="label">Media</AppText>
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
              label={mediaLabel(option)}
              variant={media === option ? 'primary' : 'outline'}
              fullWidth={false}
              onPress={() => setMedia(option)}
            />
          ))}
        </View>
        <AppTextArea label="Note" value={note} onChangeText={setNote} />
        <AppButton
          label="Seal it"
          onPress={() => {
            if (title.trim().length === 0) {
              return;
            }
            addTimeCapsule({
              title: title.trim(),
              unlockDateLabel: occasion.label,
              daysRemaining: occasion.days,
              mediaType: media,
              previewText: note.trim() || 'A note for later.',
            });
            setTitle('');
            setNote('');
            setCreating(false);
          }}
        />
      </AppModal>
      <Reveal capsule={opened} onClose={() => setOpenId(null)} />
    </Screen>
  );
}

function Reveal({
  capsule,
  onClose,
}: {
  capsule: TimeCapsule | null;
  onClose: () => void;
}) {
  return (
    <AppModal
      visible={capsule !== null}
      title={capsule?.title ?? 'Capsule'}
      onClose={onClose}
    >
      {capsule?.isUnlocked ? (
        <>
          <AppText variant="label">{`${mediaLabel(
            capsule.mediaType,
          )} · Unlocked`}</AppText>
          <AppText>{capsule.previewText}</AppText>
        </>
      ) : (
        <SoftCard>
          <AppText variant="title">🔒 Sealed</AppText>
          <AppText>
            {`Unlocks in ${capsule?.daysRemaining ?? 0} days • ${
              capsule?.unlockDateLabel ?? ''
            }`}
          </AppText>
        </SoftCard>
      )}
    </AppModal>
  );
}
