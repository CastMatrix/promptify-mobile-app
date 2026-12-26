import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { AppIcon, AppText } from '../../../design-system/components';
import type { IconName } from '../../../design-system/components/AppIcon';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { formatNumber } from '../../../localization/formatting';
import {
  capsuleDaysRemaining,
  type CapsuleMediaType,
  type CapsuleViewItem,
} from '../model/capsule';

export type CapsuleListTab = 'all' | 'locked' | 'unlocked';

function mediaIcon(kind: CapsuleMediaType): IconName {
  if (kind === 'photo') {
    return 'today';
  }
  if (kind === 'video') {
    return 'play';
  }
  return 'mail';
}

function formatDay(when: Date, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(
    when,
  );
}

function unlockDateLabel(item: CapsuleViewItem, language: string): string {
  const when = new Date(item.unlockAt);
  if (!Number.isFinite(when.getTime())) {
    return '';
  }
  return formatDay(when, language);
}

function openedDateLabel(item: CapsuleViewItem, language: string): string {
  if (!item.openedAt) {
    return '';
  }
  const when = new Date(item.openedAt);
  if (!Number.isFinite(when.getTime())) {
    return '';
  }
  return formatDay(when, language);
}

function mediaLabel(t: TFunction, kind: CapsuleMediaType): string {
  return t(`capsule.media.${kind}`);
}

export function CapsuleFilterTabs({
  tab,
  onChange,
}: {
  tab: CapsuleListTab;
  onChange: (next: CapsuleListTab) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const tabs: { id: CapsuleListTab; label: string }[] = [
    { id: 'all', label: t('capsule.tabAll') },
    { id: 'locked', label: t('capsule.tabLocked') },
    { id: 'unlocked', label: t('capsule.tabUnlocked') },
  ];

  return (
    <View
      style={{
        flexDirection: 'row',
        alignSelf: 'flex-start',
        padding: 3,
        borderRadius: theme.radius.lg,
        backgroundColor: theme.colors.surface,
        gap: 2,
      }}
    >
      {tabs.map(option => {
        const selected = tab === option.id;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.id)}
            style={{
              paddingHorizontal: theme.spacing.md,
              minHeight: 30,
              borderRadius: theme.radius.md,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? theme.colors.primary : 'transparent',
            }}
          >
            <AppText
              variant="caption"
              color={selected ? theme.colors.onPrimary : theme.colors.text}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function CapsuleTimeline({
  items,
  partner,
  nowMs,
  language,
  onOpen,
}: {
  items: CapsuleViewItem[];
  partner: string;
  nowMs: number;
  language: string;
  onOpen: (id: string) => void;
}) {
  const theme = useTheme();

  return (
    <View>
      {items.map((item, index) => (
        <View
          key={item.id}
          style={{ flexDirection: 'row', alignItems: 'stretch' }}
        >
          <View
            style={{
              width: 28,
              alignItems: 'center',
            }}
          >
            <View style={{ marginTop: 18 }}>
              <AppIcon
                name="today"
                size="sm"
                filled
                color={
                  item.openedAt
                    ? theme.colors.textSecondary
                    : theme.colors.primary
                }
              />
            </View>
            {index < items.length - 1 ? (
              <View
                style={{
                  flex: 1,
                  width: 2,
                  marginTop: 4,
                  backgroundColor: theme.colors.border,
                }}
              />
            ) : null}
          </View>
          <View style={{ flex: 1, paddingBottom: theme.spacing.md }}>
            <CapsuleTimelineCard
              item={item}
              partner={partner}
              nowMs={nowMs}
              language={language}
              onPress={() => onOpen(item.id)}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

function CapsuleTimelineCard({
  item,
  partner,
  nowMs,
  language,
  onPress,
}: {
  item: CapsuleViewItem;
  partner: string;
  nowMs: number;
  language: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const opened = Boolean(item.openedAt);
  const ready = item.unlocked && !opened;
  const upcoming = !item.unlocked;
  const days = capsuleDaysRemaining(item, nowMs);

  const background = opened
    ? theme.mode === 'dark'
      ? '#1A1A20'
      : '#EFEAF6'
    : ready
    ? theme.mode === 'dark'
      ? '#3A3020'
      : '#FFF6DE'
    : theme.mode === 'dark'
    ? '#2A2440'
    : '#F6F1FF';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        padding: theme.spacing.lg,
        borderRadius: theme.radius.xl,
        backgroundColor: background,
        gap: theme.spacing.sm,
        opacity: opened ? 0.78 : 1,
        borderWidth: ready ? 1.5 : 0,
        borderColor: ready ? theme.colors.primary : 'transparent',
        shadowColor: ready ? theme.colors.primary : 'transparent',
        shadowOpacity: ready ? 0.35 : 0,
        shadowRadius: ready ? 10 : 0,
        shadowOffset: { width: 0, height: 0 },
        elevation: ready ? 4 : 0,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
        }}
      >
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.colors.surface,
          }}
        >
          <AppIcon
            name={mediaIcon(item.mediaType)}
            size="md"
            color={theme.colors.primary}
          />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {item.title}
          </AppText>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {mediaLabel(t, item.mediaType)}
            {' · '}
            {item.mine
              ? t('capsule.yours')
              : t('capsule.fromPartner', { partner })}
          </AppText>
        </View>
        {upcoming ? (
          <AppIcon name="lock" size="md" color={theme.colors.primary} />
        ) : ready ? (
          <AppIcon name="spark" size="md" color={theme.colors.primary} />
        ) : (
          <AppIcon name="check" size="md" color={theme.colors.textSecondary} />
        )}
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.sm,
        }}
      >
        <AppText
          variant="label"
          color={
            upcoming
              ? theme.colors.primary
              : ready
              ? theme.colors.primary
              : theme.colors.textSecondary
          }
        >
          {upcoming
            ? t('capsule.statusUpcoming')
            : ready
            ? t('capsule.statusReady')
            : t('capsule.statusOpened')}
        </AppText>
        {upcoming ? (
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('capsule.unlocksIn', {
              days: formatNumber(days),
              date: unlockDateLabel(item, language),
            })}
          </AppText>
        ) : opened ? (
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('capsule.openedOn', {
              date: openedDateLabel(item, language),
            })}
          </AppText>
        ) : (
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {unlockDateLabel(item, language)}
          </AppText>
        )}
      </View>
    </Pressable>
  );
}
