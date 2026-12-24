import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';

import {
  AppButton,
  AppInput,
  AppText,
  AppTextArea,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { PlayFrame } from '../components/PlayFrame';
import { MemoryMapCanvas } from '../components/MemoryMapCanvas';
import {
  createMapJourney,
  deleteMapJourney,
  updateMapJourney,
} from '../api/memoryMapApi';
import { useMemoryMapBoard } from '../hooks/useMemoryMap';
import { locatedMemories, moveItem } from '../model/memoryMap';
import type { MapCamera } from '../model/memoryMapMath';

export function MemoryMapJourneyScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const client = useQueryClient();
  const board = useMemoryMapBoard('all');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const memories = board.data?.memories ?? [];
  const ordered = selected
    .map(id => memories.find(memory => memory.id === id))
    .filter((memory): memory is (typeof memories)[number] => Boolean(memory));
  const pins = locatedMemories(ordered);
  const camera: MapCamera = pins[0]
    ? { latitude: pins[0].latitude, longitude: pins[0].longitude, zoom: 11 }
    : { latitude: 20.59, longitude: 78.96, zoom: 4 };

  const toggle = (id: string) => {
    setSelected(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id],
    );
  };

  const reset = () => {
    setTitle('');
    setDescription('');
    setSelected([]);
    setEditingId(null);
  };

  const save = () => {
    if (!title.trim() || selected.length < 2) {
      toast.show(t('memoryMap.needJourney'));
      return;
    }
    const payload = {
      title: title.trim(),
      description: description.trim() || undefined,
      memoryIds: selected,
    };
    const request = editingId
      ? updateMapJourney(editingId, payload)
      : createMapJourney(payload);
    request
      .then(() => {
        reset();
        return client.invalidateQueries({
          queryKey: ['couple', 'memory-map'],
        });
      })
      .catch(error =>
        toast.show(
          error instanceof AppError
            ? toUserMessage(error)
            : t('errors.generic'),
        ),
      );
  };

  return (
    <PlayFrame kicker={t('memoryMap.kicker')} title={t('memoryMap.journey')}>
      <ScrollView
        contentContainerStyle={{ gap: theme.spacing.md, paddingBottom: 40 }}
      >
        {(board.data?.journeys ?? []).map(journey => (
          <View
            key={journey.id}
            style={{
              gap: theme.spacing.xs,
              padding: theme.spacing.md,
              borderRadius: theme.radius.lg,
              backgroundColor: theme.colors.surface,
            }}
          >
            <AppText variant="label">{journey.title}</AppText>
            {journey.description ? (
              <AppText color={theme.colors.textSecondary}>
                {journey.description}
              </AppText>
            ) : null}
            <AppText color={theme.colors.textSecondary}>
              {journey.stops.map(stop => stop.title).join(' → ')}
            </AppText>
            {journey.mine ? (
              <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                <AppButton
                  label={t('memoryMap.editJourney')}
                  variant="outline"
                  fullWidth={false}
                  onPress={() => {
                    setEditingId(journey.id);
                    setTitle(journey.title);
                    setDescription(journey.description ?? '');
                    setSelected(journey.stops.map(stop => stop.id));
                  }}
                />
                <AppButton
                  label={t('common.delete')}
                  variant="ghost"
                  fullWidth={false}
                  onPress={() => {
                    deleteMapJourney(journey.id)
                      .then(() =>
                        client.invalidateQueries({
                          queryKey: ['couple', 'memory-map'],
                        }),
                      )
                      .catch(error =>
                        toast.show(
                          error instanceof AppError
                            ? toUserMessage(error)
                            : t('errors.generic'),
                        ),
                      );
                  }}
                />
              </View>
            ) : null}
          </View>
        ))}
        <AppInput
          label={t('memoryMap.journeyTitle')}
          value={title}
          onChangeText={setTitle}
        />
        <AppTextArea
          label={t('memoryMap.journeyDescription')}
          value={description}
          onChangeText={setDescription}
        />
        {memories.map(memory => (
          <AppButton
            key={memory.id}
            label={`${selected.includes(memory.id) ? '✓ ' : ''}${memory.title}`}
            variant={selected.includes(memory.id) ? 'primary' : 'outline'}
            onPress={() => toggle(memory.id)}
          />
        ))}
        {ordered.map((memory, index) => (
          <View
            key={`stop-${memory.id}`}
            style={{
              flexDirection: 'row',
              gap: theme.spacing.sm,
              alignItems: 'center',
            }}
          >
            <AppText style={{ flex: 1 }}>
              {index + 1}. {memory.title}
            </AppText>
            <AppButton
              label={t('memoryMap.moveUp')}
              variant="ghost"
              fullWidth={false}
              onPress={() =>
                setSelected(current => moveItem(current, index, -1))
              }
            />
            <AppButton
              label={t('memoryMap.moveDown')}
              variant="ghost"
              fullWidth={false}
              onPress={() =>
                setSelected(current => moveItem(current, index, 1))
              }
            />
          </View>
        ))}
        <View
          style={{
            height: 220,
            borderRadius: theme.radius.xl,
            overflow: 'hidden',
          }}
        >
          <MemoryMapCanvas
            memories={pins}
            camera={camera}
            onCamera={() => undefined}
            onPressMemory={() => undefined}
            journeyLine={pins.map(pin => ({
              latitude: pin.latitude,
              longitude: pin.longitude,
            }))}
          />
        </View>
        <AppButton
          label={
            editingId
              ? t('memoryMap.updateJourney')
              : t('memoryMap.saveJourney')
          }
          onPress={save}
        />
      </ScrollView>
    </PlayFrame>
  );
}
