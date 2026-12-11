import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useRecordList } from '../hooks/useVinylRecords';
import { formatNumber } from '../../../localization/formatting';
import { useVinylLimits } from '../model/limits';
import type { RecordBox } from '../model/types';
import { RecordCard } from './RecordCard';

const BOXES: { id: Exclude<RecordBox, 'all'>; labelKey: string }[] = [
  { id: 'received', labelKey: 'vinyl.boxReceived' },
  { id: 'sent', labelKey: 'vinyl.boxSent' },
];

export function RecordsSection() {
  const theme = useTheme();
  const { t } = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const [box, setBox] = useState<Exclude<RecordBox, 'all'>>('received');
  // The invite gate only opens the app for a linked backend home, so records are
  // always listed against a home here.
  const records = useRecordList(box, true);
  // A couple can keep up to maxRecordsPerHome records in total (enforced by
  // the server); the button disables ahead of that so the limit is clear.
  const limits = useVinylLimits();
  const allRecords = useRecordList('all', true);
  const atRecordCap =
    (allRecords.data?.length ?? 0) >= limits.maxRecordsPerHome;

  return (
    <View style={{ gap: theme.spacing.md }}>
      <View style={{ gap: theme.spacing.xs }}>
        <AppText variant="title">{t('vinyl.sectionTitle')}</AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('vinyl.sectionSubtitle')}
        </AppText>
      </View>
      <AppButton
        label={t('vinyl.makeRecord')}
        disabled={atRecordCap}
        onPress={() => navigation.navigate('RecordComposer', {})}
      />
      {atRecordCap ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {t('vinyl.recordsFull', {
            max: formatNumber(limits.maxRecordsPerHome),
          })}
        </AppText>
      ) : null}
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {BOXES.map(option => {
          const selected = option.id === box;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setBox(option.id)}
              style={{
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.sm,
                borderRadius: theme.radius.pill,
                backgroundColor: selected
                  ? theme.colors.primary
                  : theme.colors.surface,
                borderWidth: 1,
                borderColor: selected
                  ? theme.colors.primary
                  : theme.colors.border,
              }}
            >
              <AppText
                variant="label"
                color={selected ? theme.colors.onPrimary : theme.colors.text}
              >
                {t(option.labelKey)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {records.isLoading ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : records.isError ? (
        <View style={{ gap: theme.spacing.sm }}>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {t('vinyl.listUnavailable')}
          </AppText>
          <AppButton
            label={t('common.retry')}
            variant="outline"
            fullWidth={false}
            onPress={() => {
              records.refetch().catch(() => undefined);
            }}
          />
        </View>
      ) : records.data && records.data.length > 0 ? (
        <View style={{ gap: theme.spacing.sm }}>
          {records.data.map(record => (
            <RecordCard
              key={record.id}
              record={record}
              onPress={() =>
                record.status === 'draft'
                  ? navigation.navigate('RecordComposer', {
                      recordId: record.id,
                    })
                  : navigation.navigate('RecordPlayer', {
                      recordId: record.id,
                    })
              }
              onEdit={
                record.direction === 'sent' && record.status === 'sent'
                  ? () =>
                      navigation.navigate('RecordComposer', {
                        recordId: record.id,
                      })
                  : undefined
              }
            />
          ))}
        </View>
      ) : (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {box === 'received' ? t('vinyl.emptyReceived') : t('vinyl.emptySent')}
        </AppText>
      )}
    </View>
  );
}
