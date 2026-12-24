import { useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { AppButton, AppText } from '../../../design-system/components';
import { useToast } from '../../../design-system/components/AppToast';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { realtimeClient } from '../../../core/realtime/socketClient';
import { DoodleCanvas } from './DoodleCanvas';
import { PlayFrame } from './PlayFrame';
import { DrawTools } from './DrawTools';
import { DOODLE_COLORS } from '../model/doodle';
import { clipLivePoints, type CoDrawView } from '../model/codraw';
import type { Point, Stroke } from '../model/types';
import { downsampleStrokes } from '../model/memoryParse';
import {
  addCoDrawStroke,
  clearCoDraw,
  undoCoDrawStroke,
} from '../api/codrawApi';
import { coDrawKeys, useCoDrawSync, useCoDrawView } from '../hooks/useCoDraw';
import { useCreateDoodle } from '../hooks/useMemories';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { useCoupleStore } from '../store/useCoupleStore';

export function CoDrawCanvasModal() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const navigation = useNavigation();
  const responsive = useResponsive();
  const reducedMotion = useReducedMotion();
  const queryClient = useQueryClient();
  const partner = useCoupleStore(state => state.partner);
  const { home } = usePartnerHome();
  const displayPartner = home.data?.partnerName ?? partner;
  const createDoodle = useCreateDoodle();
  const viewQuery = useCoDrawView();
  const { live } = useCoDrawSync();
  const view = viewQuery.data ?? null;

  const [color, setColor] = useState<string>(DOODLE_COLORS[0] ?? '#FF6B6B');
  const [brush, setBrush] = useState(6);
  const pulse = useRef(new Animated.Value(1)).current;
  const lastLiveAt = useRef(0);
  const liveId = useRef(`live-${Date.now()}`);

  const canvasHeight = responsive.isLandscape
    ? Math.min(280, Math.round(responsive.height * 0.42))
    : Math.min(420, Math.round(responsive.size(320)));

  const applyView = (next: CoDrawView) =>
    queryClient.setQueryData(coDrawKeys.view, next);
  const onMutationError = (error: unknown) => {
    void queryClient.invalidateQueries({ queryKey: coDrawKeys.view });
    toast.show(
      error instanceof AppError
        ? toUserMessage(error)
        : t('coDraw.errorFallback'),
    );
  };

  const strokeMutation = useMutation({
    mutationFn: addCoDrawStroke,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const undoMutation = useMutation({
    mutationFn: undoCoDrawStroke,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const clearMutation = useMutation({
    mutationFn: clearCoDraw,
    onSuccess: applyView,
    onError: onMutationError,
  });

  const partnerPresent = view?.partnerPresent === true;

  if (partnerPresent && !reducedMotion) {
    pulse.setValue(1);
  }

  const sendLive = (points: Point[]) => {
    const now = Date.now();
    if (now - lastLiveAt.current < 80) {
      return;
    }
    lastLiveAt.current = now;
    realtimeClient.emit('codraw:live', {
      id: liveId.current,
      color,
      width: brush,
      points: clipLivePoints(points),
    });
  };

  const finishStroke = (stroke: Stroke) => {
    realtimeClient.emit('codraw:live-end');
    liveId.current = `live-${Date.now()}`;
    const [ready] = downsampleStrokes([stroke]);
    if (ready) {
      strokeMutation.mutate(ready);
    }
  };

  const save = async () => {
    const strokes = (view?.strokes ?? []).map(
      ({ mine: _mine, ...stroke }) => stroke,
    );
    if (strokes.length === 0) {
      toast.show(t('coDraw.drawTogetherToast'));
      return;
    }
    try {
      await createDoodle.mutateAsync({ strokes });
    } catch {
      toast.show(t('errors.doodleSendFailed'));
      return;
    }
    toast.show(t('coDraw.savedToast'));
    navigation.goBack();
  };

  const pendingAny =
    strokeMutation.isPending ||
    undoMutation.isPending ||
    clearMutation.isPending;

  return (
    <PlayFrame
      kicker={t('play.segments.sync')}
      title={t('play.tiles.coDraw.title')}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          alignSelf: 'flex-start',
          minHeight: 44,
          paddingHorizontal: theme.spacing.lg,
          borderRadius: theme.radius.pill,
          backgroundColor: partnerPresent
            ? theme.colors.secondary
            : 'rgba(255,255,255,0.55)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.7)',
        }}
      >
        <Animated.View
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            opacity: pulse,
            backgroundColor: partnerPresent
              ? theme.colors.success
              : theme.colors.border,
          }}
        />
        <AppText variant="label">
          {partnerPresent
            ? t('coDraw.drawingWithYou', { partner: displayPartner })
            : t('coDraw.waitingPartner', { partner: displayPartner })}
        </AppText>
      </View>
      {!view?.hasPartner ? (
        <AppText color={theme.colors.textSecondary}>
          {t('coDraw.noPartner')}
        </AppText>
      ) : null}
      <View style={{ height: canvasHeight }}>
        <DoodleCanvas
          strokes={view?.strokes ?? []}
          color={color}
          brush={brush}
          height={canvasHeight}
          board
          partnerLive={
            live
              ? {
                  id: 'partner-live',
                  color: live.color,
                  width: live.width,
                  points: live.points,
                }
              : null
          }
          onStrokeMove={sendLive}
          onStrokeEnd={finishStroke}
        />
      </View>
      <DrawTools
        color={color}
        brush={brush}
        onColor={setColor}
        onBrush={setBrush}
        onUndo={() => {
          if (!pendingAny) {
            undoMutation.mutate();
          }
        }}
        onClear={() => {
          if (!pendingAny) {
            clearMutation.mutate();
          }
        }}
      />
      <AppButton
        label={t('coDraw.saveButton')}
        disabled={pendingAny}
        onPress={() => {
          void save();
        }}
      />
    </PlayFrame>
  );
}
