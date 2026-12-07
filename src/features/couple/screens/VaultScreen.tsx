import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';

import {
  AppButton,
  AppDatePicker,
  AppInput,
  AppModal,
  AppText,
  Screen,
} from '../../../design-system/components';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useAuthStore } from '../../auth/store/authStore';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { SoftCard } from '../components/SoftCard';
import { VoiceStickerPill } from '../components/VoiceStickerPill';
import { StrokeSketch } from '../components/StrokeSketch';
import { strokeViewBox } from '../model/doodle';
import {
  countdownParts,
  formatMemoryDate,
  mergeDateKeepingTime,
  padTime,
} from '../model/time';
import type { MemoryItem, VaultFilter } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';

const FILTERS: { id: VaultFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'doodle', label: 'Doodles' },
  { id: 'snap', label: 'Snaps' },
  { id: 'qa', label: 'Q&A' },
];

export function VaultScreen() {
  const theme = useTheme();
  const responsive = useResponsive();
  const { width } = useWindowDimensions();
  const meetupTitle = useCoupleStore(state => state.meetupTitle);
  const meetupAt = useCoupleStore(state => state.meetupAt);
  const setMeetup = useCoupleStore(state => state.setMeetup);
  const togetherDays = useCoupleStore(state => state.togetherDays);
  const milestones = useCoupleStore(state => state.milestones);
  const addMilestone = useCoupleStore(state => state.addMilestone);
  const memories = useCoupleStore(state => state.memories);
  const unlink = useCoupleStore(state => state.unlink);
  const logout = useAuthStore(state => state.logout);
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const [filter, setFilter] = useState<VaultFilter>('all');
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draftTitle, setDraftTitle] = useState(meetupTitle);
  const [draftDate, setDraftDate] = useState(() => new Date(meetupAt));
  const [milestoneName, setMilestoneName] = useState('');

  const columns = width >= 900 ? 3 : 2;
  const gap = theme.spacing.md;
  const contentWidth =
    Math.min(width, responsive.contentMaxWidth) -
    responsive.horizontalPadding * 2;
  const cardWidth = (contentWidth - gap * (columns - 1)) / columns;
  const visible = memories.filter(
    item => filter === 'all' || item.kind === filter,
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      <SoftCard>
        <AppText variant="label" color={theme.colors.textSecondary}>
          Next time together
        </AppText>
        <AppText variant="title">{meetupTitle}</AppText>
        <MeetupCountdown meetupAt={meetupAt} />
        <AppButton
          label="Edit Date"
          variant="secondary"
          onPress={() => {
            setDraftTitle(meetupTitle);
            setDraftDate(new Date(meetupAt));
            setEditing(true);
          }}
        />
      </SoftCard>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        <View
          style={{
            backgroundColor: theme.colors.primary,
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.spacing.lg,
            minHeight: Dimensions.touchTarget,
            justifyContent: 'center',
          }}
        >
          <AppText color={theme.colors.onPrimary}>
            {`❤️ ${togetherDays} Days Together`}
          </AppText>
        </View>
        {milestones
          .filter(item => item.id !== 'together')
          .map(item => (
            <View
              key={item.id}
              style={{
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.pill,
                paddingHorizontal: theme.spacing.lg,
                minHeight: Dimensions.touchTarget,
                justifyContent: 'center',
              }}
            >
              <AppText>{item.label}</AppText>
            </View>
          ))}
        <AppButton
          label="+ Add Milestone"
          variant="outline"
          fullWidth={false}
          onPress={() => setAdding(true)}
        />
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {FILTERS.map(option => {
          const selected = option.id === filter;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setFilter(option.id)}
              style={{
                minHeight: Dimensions.touchTarget,
                justifyContent: 'center',
                paddingHorizontal: theme.spacing.lg,
                borderRadius: theme.radius.pill,
                backgroundColor: selected
                  ? theme.colors.lavender
                  : theme.colors.surface,
              }}
            >
              <AppText color={selected ? '#2C2420' : theme.colors.text}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {visible.length === 0 ? (
        <AppText color={theme.colors.textSecondary}>
          Nothing in this filter yet. Send something from Today.
        </AppText>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
          {visible.map(item => (
            <MemoryCard key={item.id} item={item} width={cardWidth} />
          ))}
        </View>
      )}
      <AppButton
        label="Memory map"
        onPress={() => {
          const parent =
            navigation.getParent<
              NativeStackNavigationProp<CoupleStackParamList>
            >();
          (parent ?? navigation).navigate('MemoryMap');
        }}
      />
      <AppButton
        label="2026 Wrapped"
        variant="secondary"
        onPress={() => {
          const parent =
            navigation.getParent<
              NativeStackNavigationProp<CoupleStackParamList>
            >();
          (parent ?? navigation).navigate('WrappedRecap');
        }}
      />
      <AppButton
        label="Keepsake book"
        variant="outline"
        onPress={() => {
          const parent =
            navigation.getParent<
              NativeStackNavigationProp<CoupleStackParamList>
            >();
          (parent ?? navigation).navigate('KeepsakeBook');
        }}
      />
      <AppButton
        label="Themes"
        variant="ghost"
        onPress={() => {
          const parent =
            navigation.getParent<
              NativeStackNavigationProp<CoupleStackParamList>
            >();
          (parent ?? navigation).navigate('ThemeStudio');
        }}
      />
      <AppButton
        label="Wishlists"
        onPress={() => {
          const parent =
            navigation.getParent<
              NativeStackNavigationProp<CoupleStackParamList>
            >();
          (parent ?? navigation).navigate('Wishlist');
        }}
      />
      <AppButton
        label="Date jar"
        variant="secondary"
        onPress={() => {
          const parent =
            navigation.getParent<
              NativeStackNavigationProp<CoupleStackParamList>
            >();
          (parent ?? navigation).navigate('DateJar');
        }}
      />
      <AppButton
        label="Time capsules"
        variant="outline"
        onPress={() => {
          const parent =
            navigation.getParent<
              NativeStackNavigationProp<CoupleStackParamList>
            >();
          (parent ?? navigation).navigate('TimeCapsule');
        }}
      />
      <AppButton
        label="Sign out"
        variant="ghost"
        onPress={() => {
          unlink();
          void logout();
        }}
      />
      <AppModal
        visible={editing}
        title="Edit meetup"
        onClose={() => setEditing(false)}
      >
        <AppInput
          label="Title"
          value={draftTitle}
          onChangeText={setDraftTitle}
        />
        <AppDatePicker label="Date" value={draftDate} onChange={setDraftDate} />
        <AppButton
          label="Save"
          onPress={() => {
            const title = draftTitle.trim();
            if (title.length === 0) {
              return;
            }
            setMeetup(title, mergeDateKeepingTime(meetupAt, draftDate));
            setEditing(false);
          }}
        />
      </AppModal>
      <AppModal
        visible={adding}
        title="Add milestone"
        onClose={() => setAdding(false)}
      >
        <AppInput
          label="Name"
          value={milestoneName}
          onChangeText={setMilestoneName}
          placeholder="First visit"
        />
        <AppButton
          label="Add"
          onPress={() => {
            const name = milestoneName.trim();
            if (name.length === 0) {
              return;
            }
            addMilestone(name);
            setMilestoneName('');
            setAdding(false);
          }}
        />
      </AppModal>
    </Screen>
  );
}

function MeetupCountdown({ meetupAt }: { meetupAt: number }) {
  const theme = useTheme();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const countdown = countdownParts(meetupAt, now);
  return (
    <>
      <AppText variant="headline">
        {countdown.ended
          ? 'Today'
          : `${countdown.days} Days : ${padTime(
              countdown.hours,
            )} Hrs : ${padTime(countdown.minutes)} Mins`}
      </AppText>
      <AppText color={theme.colors.textSecondary}>
        {new Date(meetupAt).toLocaleString(undefined, {
          month: 'long',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })}
      </AppText>
    </>
  );
}

function MemoryCard({ item, width }: { item: MemoryItem; width: number }) {
  const theme = useTheme();
  const voice = useCoupleStore(state =>
    state.voiceNotes.find(note => note.id === item.voiceNoteId),
  );
  return (
    <View
      style={{
        width,
        backgroundColor: item.snap?.color ?? theme.colors.surface,
        borderRadius: theme.radius.xl,
        overflow: 'hidden',
        minHeight: 180,
        ...theme.shadows.sm,
      }}
    >
      <View style={{ height: 110 }}>
        {item.strokes && item.strokes.length > 0 ? (
          <StrokeSketch
            strokes={item.strokes}
            viewBox={strokeViewBox(item.strokes)}
          />
        ) : (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              padding: theme.spacing.md,
            }}
          >
            <AppText variant="title" align="center">
              {item.kind === 'qa'
                ? 'Q&A'
                : item.kind === 'mood'
                ? 'Mood'
                : item.title}
            </AppText>
          </View>
        )}
      </View>
      <View
        style={{
          padding: theme.spacing.md,
          gap: theme.spacing.xs,
          backgroundColor: theme.colors.surface,
        }}
      >
        <AppText variant="label">{item.title}</AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {formatMemoryDate(item.createdAt)}
        </AppText>
        {voice ? <VoiceStickerPill note={voice} /> : null}
        {item.reaction ? (
          <AppText accessibilityLabel={`Reaction ${item.reaction}`}>
            {item.reaction}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}
