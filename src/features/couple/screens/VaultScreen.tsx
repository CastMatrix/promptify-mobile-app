import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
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
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { QaBackdrop } from '../components/QaBackdrop';
import { SoftCard } from '../components/SoftCard';
import { VoiceStickerPill } from '../components/VoiceStickerPill';
import { StrokeSketch } from '../components/StrokeSketch';
import { strokeViewBox } from '../model/doodle';
import {
  countdownParts,
  formatMemoryDate,
  mergeDateKeepingTime,
} from '../model/time';
import type { MemoryItem, VaultFilter } from '../model/types';
import { useCoupleStore } from '../store/useCoupleStore';
import {
  formatDateTime,
  formatNumber,
  formatPaddedNumber,
} from '../../../localization/formatting';

const FILTERS: { id: VaultFilter; labelKey: string }[] = [
  { id: 'all', labelKey: 'vault.filters.all' },
  { id: 'doodle', labelKey: 'vault.filters.doodle' },
  { id: 'snap', labelKey: 'vault.filters.snap' },
  { id: 'qa', labelKey: 'vault.filters.qa' },
  { id: 'moment', labelKey: 'vault.filters.moment' },
];

export function VaultScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const responsive = useResponsive();
  const { width } = useWindowDimensions();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const meetupTitle = useCoupleStore(state => state.meetupTitle);
  const meetupAt = useCoupleStore(state => state.meetupAt);
  const setMeetup = useCoupleStore(state => state.setMeetup);
  const togetherDays = useCoupleStore(state => state.togetherDays);
  const milestones = useCoupleStore(state => state.milestones);
  const addMilestone = useCoupleStore(state => state.addMilestone);
  const memories = useCoupleStore(state => state.memories);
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

  const countdownWash = theme.mode === 'dark' ? '#3A2428' : '#FFF1F0';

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
            {t('vault.kicker')}
          </AppText>
          <AppText variant="headline">{t('tabs.vault')}</AppText>
        </View>
        <View
          style={{
            backgroundColor: theme.colors.primary,
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
          }}
        >
          <AppText variant="label" color={theme.colors.onPrimary}>
            {t('vault.togetherDays', { days: formatNumber(togetherDays) })}
          </AppText>
        </View>
      </View>
      <SoftCard style={{ backgroundColor: countdownWash }}>
        <AppText variant="caption" color={theme.colors.primary}>
          {t('vault.nextTogether')}
        </AppText>
        <AppText variant="title">{meetupTitle}</AppText>
        <MeetupCountdown meetupAt={meetupAt} />
        <AppButton
          label={t('vault.editDate')}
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
        {milestones
          .filter(item => item.id !== 'together')
          .map(item => (
            <View
              key={item.id}
              style={{
                backgroundColor: 'rgba(255,255,255,0.55)',
                borderWidth: 1,
                borderColor: theme.colors.border,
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
          label={t('vault.addMilestone')}
          variant="outline"
          fullWidth={false}
          onPress={() => setAdding(true)}
        />
      </View>
      <AppButton
        label={t('vault.saveMomentButton')}
        onPress={() => {
          const parent =
            navigation.getParent<
              NativeStackNavigationProp<CoupleStackParamList>
            >();
          (parent ?? navigation).navigate('SpecialMoment');
        }}
      />
      <View style={{ gap: theme.spacing.sm }}>
        <AppText variant="title">{t('vault.memoriesTitle')}</AppText>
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
                    : 'rgba(255,255,255,0.55)',
                  borderWidth: 1,
                  borderColor: selected
                    ? theme.colors.lavender
                    : 'rgba(255,255,255,0.7)',
                }}
              >
                <AppText color={selected ? '#2C2420' : theme.colors.text}>
                  {t(option.labelKey)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
      {visible.length === 0 ? (
        <SoftCard>
          <AppText variant="title">{t('vault.nothingHere')}</AppText>
          <AppText color={theme.colors.textSecondary}>
            {filter === 'moment'
              ? t('vault.emptyMoment')
              : t('vault.emptyDefault')}
          </AppText>
        </SoftCard>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
          {visible.map(item => (
            <MemoryCard key={item.id} item={item} width={cardWidth} />
          ))}
        </View>
      )}
      <AppModal
        visible={editing}
        title={t('vault.editMeetupTitle')}
        onClose={() => setEditing(false)}
      >
        <AppInput
          label={t('common.title')}
          value={draftTitle}
          onChangeText={setDraftTitle}
        />
        <AppDatePicker
          label={t('vault.dateField')}
          value={draftDate}
          onChange={setDraftDate}
        />
        <AppButton
          label={t('common.save')}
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
        title={t('vault.addMilestoneTitle')}
        onClose={() => setAdding(false)}
      >
        <AppInput
          label={t('vault.nameField')}
          value={milestoneName}
          onChangeText={setMilestoneName}
          placeholder={t('vault.milestonePlaceholder')}
        />
        <AppButton
          label={t('vault.addButton')}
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
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const countdown = countdownParts(meetupAt, now);
  const when = formatDateTime(meetupAt);
  if (countdown.ended) {
    return (
      <AppText variant="title" color={theme.colors.text}>
        {t('vault.todayLine', { when })}
      </AppText>
    );
  }
  const parts = [
    { value: formatNumber(countdown.days), label: t('vault.countDays') },
    {
      value: formatPaddedNumber(countdown.hours),
      label: t('vault.countHours'),
    },
    {
      value: formatPaddedNumber(countdown.minutes),
      label: t('vault.countMinutes'),
    },
  ];
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {parts.map(part => (
          <View
            key={part.label}
            style={{
              flex: 1,
              alignItems: 'center',
              borderRadius: theme.radius.lg,
              paddingVertical: theme.spacing.sm,
              backgroundColor: 'rgba(255,255,255,0.55)',
            }}
          >
            <AppText variant="title">{part.value}</AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {part.label}
            </AppText>
          </View>
        ))}
      </View>
      <AppText variant="caption" color={theme.colors.textSecondary}>
        {when}
      </AppText>
    </View>
  );
}

function MemoryCard({ item, width }: { item: MemoryItem; width: number }) {
  const theme = useTheme();
  const { t } = useTranslation();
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
              backgroundColor:
                item.kind === 'moment'
                  ? theme.mode === 'dark'
                    ? '#3A2A24'
                    : '#FFF4EA'
                  : item.kind === 'qa'
                  ? theme.mode === 'dark'
                    ? '#2A2440'
                    : '#F6F1FF'
                  : item.kind === 'mood'
                  ? theme.mode === 'dark'
                    ? '#3A3020'
                    : '#FFF6DE'
                  : 'transparent',
            }}
          >
            <AppText variant="title" align="center">
              {item.kind === 'moment'
                ? item.emoji ?? '✨'
                : item.kind === 'qa'
                ? t('play.tiles.qa.title')
                : item.kind === 'mood'
                ? t('vault.moodKind')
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
          <AppText
            accessibilityLabel={t('vault.reactionA11y', {
              emoji: item.reaction,
            })}
          >
            {item.reaction}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}
