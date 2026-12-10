import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';
import { AppButton, AppText } from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useRecordList } from '../hooks/useVinylRecords';
import type { RecordBox } from '../model/types';
import { RecordCard } from './RecordCard';

const BOXES: { id: Exclude<RecordBox, 'all'>; label: string }[] = [
  { id: 'received', label: 'For you' },
  { id: 'sent', label: 'Made by you' },
];

export function RecordsSection() {
  const theme = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const [box, setBox] = useState<Exclude<RecordBox, 'all'>>('received');
  // The invite gate only opens the app for a linked backend home, so records are
  // always listed against a home here.
  const records = useRecordList(box, true);

  return (
    <View style={{ gap: theme.spacing.md }}>
      <View style={{ gap: theme.spacing.xs }}>
        <AppText variant="title">Voice records</AppText>
        <AppText variant="caption" color={theme.colors.textSecondary}>
          Press a voice message onto vinyl for your partner, with a photo on the
          label and a surprise at the end.
        </AppText>
      </View>
      <AppButton
        label="Make a record"
        onPress={() => navigation.navigate('RecordComposer', {})}
      />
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
                {option.label}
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
            Your records are out of reach right now.
          </AppText>
          <AppButton
            label="Try again"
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
          {box === 'received'
            ? 'Records from your partner will land here.'
            : 'Records you make will be kept here.'}
        </AppText>
      )}
    </View>
  );
}
