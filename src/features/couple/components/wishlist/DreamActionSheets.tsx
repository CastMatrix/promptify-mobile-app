import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppBottomSheet,
  AppButton,
  AppCalendar,
  AppText,
} from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import type { PickedPhoto } from '../../../vinyl/media/pickPhoto';
import type { SurpriseStatus } from '../../model/wishlist';

const HOURS = [18, 19, 20, 21];

export function DreamOverflowSheet({
  visible,
  canEdit,
  canDelete,
  onClose,
  onEdit,
  onDelete,
}: {
  visible: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      title={t('wishlist.moreActions')}
      onClose={onClose}
    >
      {canEdit ? (
        <AppButton
          label={t('wishlist.editDream')}
          variant="outline"
          onPress={onEdit}
        />
      ) : null}
      {canDelete ? (
        <AppButton
          label={t('wishlist.deleteWish')}
          variant="danger"
          onPress={onDelete}
        />
      ) : null}
    </AppBottomSheet>
  );
}

export function DreamDateSheet({
  visible,
  initial,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  initial: Date;
  onClose: () => void;
  onConfirm: (when: Date) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [day, setDay] = useState(initial);
  const initialHour = HOURS.includes(initial.getHours())
    ? initial.getHours()
    : 20;
  const [hour, setHour] = useState(initialHour);

  return (
    <AppBottomSheet
      visible={visible}
      title={t('wishlist.dateTitle')}
      onClose={onClose}
    >
      <AppCalendar value={day} onChange={setDay} minDate={new Date()} />
      <AppText variant="label">{t('wishlist.dateTime')}</AppText>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {HOURS.map(option => {
          const selected = hour === option;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setHour(option)}
              style={{
                flex: 1,
                minHeight: 44,
                borderRadius: theme.radius.lg,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected
                  ? theme.colors.primary
                  : theme.colors.surface,
              }}
            >
              <AppText
                variant="label"
                color={selected ? theme.colors.onPrimary : theme.colors.text}
              >
                {`${option}:00`}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <AppText color={theme.colors.textSecondary}>
        {new Date(
          day.getFullYear(),
          day.getMonth(),
          day.getDate(),
          hour,
          0,
          0,
          0,
        ).toLocaleString()}
      </AppText>
      <AppButton
        label={t('wishlist.dateConfirm')}
        onPress={() => {
          const when = new Date(day);
          when.setHours(hour, 0, 0, 0);
          onConfirm(when);
        }}
      />
    </AppBottomSheet>
  );
}

export function DreamCompleteSheet({
  visible,
  photo,
  saving,
  onClose,
  onPickPhoto,
  onClearPhoto,
  onComplete,
}: {
  visible: boolean;
  photo: PickedPhoto | null;
  saving: boolean;
  onClose: () => void;
  onPickPhoto: () => void;
  onClearPhoto: () => void;
  onComplete: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      title={t('wishlist.completeTitle')}
      onClose={onClose}
    >
      <AppText color={theme.colors.textSecondary}>
        {t('wishlist.completeBody')}
      </AppText>
      {photo ? (
        <Pressable onPress={onClearPhoto} accessibilityRole="button">
          <Image
            source={{ uri: photo.uri }}
            style={{
              width: '100%',
              height: 160,
              borderRadius: theme.radius.lg,
            }}
          />
          <AppText variant="caption">{t('wishlist.removePhoto')}</AppText>
        </Pressable>
      ) : (
        <AppButton
          label={t('wishlist.completeWithPhoto')}
          variant="outline"
          onPress={onPickPhoto}
        />
      )}
      <AppButton
        label={t('wishlist.completeWithoutPhoto')}
        loading={saving}
        onPress={onComplete}
      />
      <AppButton
        label={t('wishlist.completeCancel')}
        variant="ghost"
        onPress={onClose}
      />
    </AppBottomSheet>
  );
}

export function SurprisePlannerSheet({
  visible,
  status,
  onClose,
  onStart,
  onUpdate,
  onEnd,
}: {
  visible: boolean;
  status: SurpriseStatus | null;
  onClose: () => void;
  onStart: () => void;
  onUpdate: (status: SurpriseStatus) => void;
  onEnd: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const steps: SurpriseStatus[] = ['planning', 'purchased', 'ready'];

  return (
    <AppBottomSheet
      visible={visible}
      title={t('wishlist.surpriseTitle')}
      onClose={onClose}
    >
      <AppText color={theme.colors.textSecondary}>
        {t('wishlist.surpriseCaption')}
      </AppText>
      {status ? (
        <>
          {steps.map((step, index) => {
            const reached = steps.indexOf(status) >= index;
            return (
              <Pressable
                key={step}
                accessibilityRole="button"
                onPress={() => onUpdate(step)}
                style={{
                  minHeight: 48,
                  borderRadius: theme.radius.lg,
                  paddingHorizontal: theme.spacing.lg,
                  justifyContent: 'center',
                  backgroundColor: reached
                    ? theme.mode === 'dark'
                      ? '#3A2A55'
                      : '#EDE4FC'
                    : theme.colors.surface,
                  borderWidth: 1,
                  borderColor:
                    status === step
                      ? theme.colors.primary
                      : theme.colors.border,
                }}
              >
                <AppText variant={status === step ? 'bodyStrong' : 'body'}>
                  {t(`wishlist.surprise.${step}`)}
                </AppText>
              </Pressable>
            );
          })}
          <AppButton
            label={t('wishlist.surpriseEnd')}
            variant="ghost"
            onPress={onEnd}
          />
        </>
      ) : (
        <AppButton label={t('wishlist.surpriseStart')} onPress={onStart} />
      )}
    </AppBottomSheet>
  );
}
