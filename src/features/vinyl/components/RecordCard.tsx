import { Image, Pressable, View } from 'react-native';

import { AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { clock } from '../hooks/useLivePosition';
import type { RecordSummary } from '../model/types';

function statusText(record: RecordSummary): string {
  if (record.status === 'draft') {
    return 'Draft';
  }
  if (record.direction === 'received') {
    if (!record.firstPlayedAt) {
      return 'New';
    }
    return record.completedAt ? 'Played to the end' : 'Played';
  }
  return record.completedAt ? 'Heard to the end' : 'Sent';
}

function MiniDisc({ record }: { record: RecordSummary }) {
  return (
    <View
      style={{
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#141210',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          overflow: 'hidden',
          backgroundColor: record.labelColor,
          borderWidth: 2,
          borderColor: '#F6E7C1',
        }}
      >
        {record.coverPhotoUrl ? (
          <Image
            accessible={false}
            source={{ uri: record.coverPhotoUrl }}
            style={{ width: 26, height: 26 }}
          />
        ) : null}
      </View>
    </View>
  );
}

export function RecordCard({
  record,
  onPress,
  onEdit,
}: {
  record: RecordSummary;
  onPress: () => void;
  /** Shown on records I made and already sent, opening the voice recorder. */
  onEdit?: () => void;
}) {
  const theme = useTheme();
  const status = statusText(record);
  const fresh = status === 'New';
  const byline =
    record.direction === 'received'
      ? `From ${record.from.name}`
      : 'Made by you';
  const length =
    record.trackCount === 1 ? '1 track' : `${record.trackCount} tracks`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${record.title}. ${byline}. ${status}.`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        padding: theme.spacing.md,
        borderRadius: theme.radius.lg,
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: fresh ? theme.colors.primary : theme.colors.border,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <MiniDisc record={record} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {record.title}
        </AppText>
        <AppText
          variant="caption"
          color={theme.colors.textSecondary}
          numberOfLines={1}
        >
          {`${byline} · ${length} · ${clock(record.totalDurationMs)}`}
        </AppText>
      </View>
      <View style={{ alignItems: 'flex-end', gap: theme.spacing.xs }}>
        <AppText
          variant="caption"
          color={fresh ? theme.colors.primary : theme.colors.textSecondary}
        >
          {status}
        </AppText>
        {onEdit ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${record.title}`}
            hitSlop={theme.spacing.xs}
            onPress={onEdit}
            style={({ pressed }) => ({
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: 3,
              borderRadius: theme.radius.pill,
              borderWidth: 1,
              borderColor: theme.colors.primary,
              backgroundColor: pressed ? theme.colors.surface : 'transparent',
            })}
          >
            <AppText variant="label" color={theme.colors.primary}>
              Edit
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}
