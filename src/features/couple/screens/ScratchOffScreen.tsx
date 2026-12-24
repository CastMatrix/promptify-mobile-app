import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Svg, { Defs, Mask, Path, Rect } from 'react-native-svg';

import {
  AppButton,
  AppText,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { formatNumber } from '../../../localization/formatting';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { FOIL_THEMES, type ScratchView } from '../model/scratch';
import {
  estimateScratchPercent,
  interpolateSegment,
  shouldRevealScratch,
  strokeToPath,
  SCRATCH_BRUSH_RADIUS,
  type ScratchPoint,
} from '../model/scratchMath';
import { FOIL_COLOR } from '../model/viralCopy';
import { hapticWheelLand } from '../model/haptics';
import {
  dealScratch,
  reportScratchProgress,
  resetScratchCard,
  revealScratch,
  setScratchFoil,
} from '../api/scratchApi';
import {
  scratchKeys,
  useScratchSync,
  useScratchView,
} from '../hooks/useScratch';
import { useCoupleStore } from '../store/useCoupleStore';

const CANVAS_HEIGHT = 220;
const PROGRESS_THROTTLE_MS = 500;
const ESTIMATE_THROTTLE_MS = 150;

type Stroke = ScratchPoint[];

/**
 * Scratch-off: the server deals a hidden surprise under a coloured foil.
 * Each partner rubs the foil away with a real finger drag — the strokes
 * erase holes in an SVG mask — and the phone continuously estimates how
 * much foil is gone, reporting progress so the partner sees the percent
 * climb. At half gone the card reveals for both.
 */
export function ScratchOffScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const partner = useCoupleStore(state => state.partner);

  useScratchSync();
  const viewQuery = useScratchView();
  const view = viewQuery.data ?? null;

  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [localPercent, setLocalPercent] = useState(0);

  const strokesRef = useRef<Stroke[]>([]);
  const sizeRef = useRef({ width: 0, height: 0 });
  const lastReportRef = useRef({ at: 0, percent: 0 });
  const revealSentRef = useRef(false);
  const prevPhaseRef = useRef<string>('loading');

  const applyView = (next: ScratchView) =>
    queryClient.setQueryData(scratchKeys.view, next);
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: scratchKeys.view });
  const onMutationError = (error: unknown) => {
    invalidate();
    toast.show(
      error instanceof AppError
        ? toUserMessage(error)
        : t('scratchOff.errorFallback'),
    );
  };

  const dealMutation = useMutation({
    mutationFn: dealScratch,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const progressMutation = useMutation({
    mutationFn: reportScratchProgress,
    onSuccess: applyView,
    // Progress is best-effort chatter while scratching; stay silent.
    onError: () => undefined,
  });
  const revealMutation = useMutation({
    mutationFn: revealScratch,
    onSuccess: next => {
      hapticWheelLand();
      applyView(next);
    },
    onError: onMutationError,
  });
  const foilMutation = useMutation({
    mutationFn: setScratchFoil,
    onSuccess: applyView,
    onError: onMutationError,
  });
  const resetMutation = useMutation({
    mutationFn: resetScratchCard,
    onSuccess: applyView,
    onError: onMutationError,
  });

  const pendingAny =
    dealMutation.isPending ||
    revealMutation.isPending ||
    foilMutation.isPending ||
    resetMutation.isPending;

  // Fresh foil (and fresh local bookkeeping) whenever a new card is dealt.
  const phase = view?.phase ?? 'loading';
  useEffect(() => {
    if (phase === 'active' && prevPhaseRef.current !== 'active') {
      strokesRef.current = [];
      setStrokes([]);
      setLocalPercent(0);
      lastReportRef.current = { at: 0, percent: 0 };
      revealSentRef.current = false;
    }
    prevPhaseRef.current = phase;
  }, [phase]);

  const maybeReport = (percent: number, force: boolean) => {
    if (revealSentRef.current) {
      return;
    }
    if (shouldRevealScratch(percent)) {
      revealSentRef.current = true;
      revealMutation.mutate(percent);
      return;
    }
    const now = Date.now();
    const last = lastReportRef.current;
    if (
      percent > last.percent &&
      (force || now - last.at >= PROGRESS_THROTTLE_MS)
    ) {
      lastReportRef.current = { at: now, percent };
      progressMutation.mutate(percent);
    }
  };

  const handlersRef = useRef({
    onProgress: (_percent: number, _force: boolean): void => undefined,
    onRevealCheck: (_percent: number): void => undefined,
  });
  handlersRef.current = {
    onProgress: maybeReport,
    onRevealCheck: percent => maybeReport(percent, true),
  };

  const clampPoint = (event: GestureResponderEvent): ScratchPoint => {
    const { width, height } = sizeRef.current;
    const x = Math.min(
      Math.max(event.nativeEvent.locationX, 0),
      Math.max(width, 0),
    );
    const y = Math.min(
      Math.max(event.nativeEvent.locationY, 0),
      Math.max(height, 0),
    );
    return { x, y };
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: event => {
          const point = clampPoint(event);
          const next = [...strokesRef.current, [point]];
          strokesRef.current = next;
          setStrokes(next);
        },
        onPanResponderMove: event => {
          const strokesNow = strokesRef.current;
          const current = strokesNow[strokesNow.length - 1];
          if (!current || current.length === 0) {
            return;
          }
          const last = current[current.length - 1] as ScratchPoint;
          const target = clampPoint(event);
          const added = interpolateSegment(last, target);
          if (added.length === 0) {
            return;
          }
          const nextStroke = [...current, ...added];
          const next = [...strokesNow.slice(0, -1), nextStroke];
          strokesRef.current = next;
          setStrokes(next);
          const now = Date.now();
          if (now - lastReportRef.current.at >= ESTIMATE_THROTTLE_MS) {
            const percent = estimateScratchPercent(
              next,
              sizeRef.current.width,
              sizeRef.current.height,
            );
            setLocalPercent(percent);
            handlersRef.current.onProgress(percent, false);
          }
        },
        onPanResponderRelease: () => {
          const percent = estimateScratchPercent(
            strokesRef.current,
            sizeRef.current.width,
            sizeRef.current.height,
          );
          setLocalPercent(percent);
          handlersRef.current.onRevealCheck(percent);
        },
        onPanResponderTerminate: () => {
          const percent = estimateScratchPercent(
            strokesRef.current,
            sizeRef.current.width,
            sizeRef.current.height,
          );
          setLocalPercent(percent);
          handlersRef.current.onRevealCheck(percent);
        },
      }),
    [],
  );

  const maskId = `scratchMask${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    sizeRef.current = { width, height };
    setSize({ width, height });
  };

  const frame = (children: React.ReactNode) => (
    <PlayFrame
      kicker={t('play.segments.fun')}
      title={t('play.tiles.scratchOff.title')}
    >
      {children}
    </PlayFrame>
  );

  if (!view) {
    return frame(
      <SoftCard>
        <AppText variant="label">{t('common.loading')}</AppText>
        {viewQuery.isError ? (
          <AppButton
            label={t('common.retry')}
            variant="outline"
            onPress={() => {
              void viewQuery.refetch();
            }}
          />
        ) : null}
      </SoftCard>,
    );
  }

  const scratchWash = theme.mode === 'dark' ? '#3D3220' : '#FBF3E2';
  const displayPercent =
    view.phase === 'active'
      ? Math.max(localPercent, view.scratchPercent)
      : view.scratchPercent;

  const foilRow = (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.sm,
      }}
    >
      {FOIL_THEMES.map(foilTheme => (
        <AppButton
          key={foilTheme}
          label={t(`scratchOff.foils.${foilTheme}`, {
            defaultValue: foilTheme,
          })}
          variant={view.foilTheme === foilTheme ? 'secondary' : 'outline'}
          fullWidth={false}
          disabled={pendingAny}
          onPress={() => foilMutation.mutate(foilTheme)}
        />
      ))}
    </View>
  );

  const canvas =
    view.phase === 'active' ? (
      <View>
        <View
          accessibilityLabel={t('scratchOff.scratchA11y')}
          accessibilityRole="image"
          onLayout={onLayout}
          {...panResponder.panHandlers}
          style={{
            height: CANVAS_HEIGHT,
            borderRadius: theme.radius.xl,
            overflow: 'hidden',
            backgroundColor: theme.colors.surfaceElevated,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText variant="display" color={theme.colors.textSecondary}>
            {'?'}
          </AppText>
          {view.surpriseCategory ? (
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {view.surpriseCategory}
            </AppText>
          ) : null}
          {size.width > 0 ? (
            <Svg
              width={size.width}
              height={size.height}
              style={{ position: 'absolute', left: 0, top: 0 }}
              pointerEvents="none"
            >
              <Defs>
                <Mask
                  id={maskId}
                  maskUnits="userSpaceOnUse"
                  x={0}
                  y={0}
                  width={size.width}
                  height={size.height}
                >
                  <Rect
                    x={0}
                    y={0}
                    width={size.width}
                    height={size.height}
                    fill="#ffffff"
                  />
                  {strokes.map((stroke, index) => (
                    <Path
                      key={index}
                      d={strokeToPath(stroke)}
                      stroke="#000000"
                      strokeWidth={SCRATCH_BRUSH_RADIUS * 2}
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                </Mask>
              </Defs>
              <Rect
                x={0}
                y={0}
                width={size.width}
                height={size.height}
                fill={FOIL_COLOR[view.foilTheme]}
                mask={`url(#${maskId})`}
              />
            </Svg>
          ) : null}
        </View>
        <AppText variant="label">{`${formatNumber(displayPercent)}%`}</AppText>
        {displayPercent === 0 ? (
          <AppText color={theme.colors.textSecondary}>
            {t('scratchOff.scratchHint')}
          </AppText>
        ) : null}
      </View>
    ) : null;

  return frame(
    <>
      <SoftCard style={{ backgroundColor: scratchWash }}>
        <AppText variant="label">
          {t('scratchOff.surprisesLine', {
            count: formatNumber(view.roundsPlayed),
          })}
        </AppText>
      </SoftCard>

      {view.phase === 'idle' ? (
        <SoftCard style={{ backgroundColor: scratchWash }}>
          <AppText>{t('scratchOff.dealHint')}</AppText>
          {!view.hasPartner ? (
            <AppText color={theme.colors.textSecondary}>
              {t('scratchOff.noPartner')}
            </AppText>
          ) : null}
          {foilRow}
          <AppButton
            label={t('scratchOff.dealButton')}
            disabled={!view.hasPartner || pendingAny}
            onPress={() => dealMutation.mutate()}
          />
        </SoftCard>
      ) : null}

      {view.phase === 'active' ? (
        <SoftCard style={{ backgroundColor: scratchWash }}>
          {view.surpriseCategory ? (
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {view.surpriseCategory}
            </AppText>
          ) : null}
          <AppText color={theme.colors.textSecondary}>
            {view.dealtByMe
              ? t('scratchOff.dealtByYou')
              : t('scratchOff.dealtByPartner', { partner })}
          </AppText>
          {foilRow}
          {canvas}
          <AppButton
            label={t('scratchOff.resetButton')}
            variant="ghost"
            disabled={pendingAny}
            onPress={() => resetMutation.mutate()}
          />
        </SoftCard>
      ) : null}

      {view.phase === 'revealed' ? (
        <SoftCard style={{ backgroundColor: scratchWash }}>
          {view.surpriseCategory ? (
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {view.surpriseCategory}
            </AppText>
          ) : null}
          <AppText variant="title">{view.surpriseText ?? ''}</AppText>
          <AppButton
            label={t('scratchOff.newSurpriseButton')}
            disabled={!view.hasPartner || pendingAny}
            onPress={() => dealMutation.mutate()}
          />
          <AppButton
            label={t('scratchOff.resetButton')}
            variant="ghost"
            disabled={pendingAny}
            onPress={() => resetMutation.mutate()}
          />
        </SoftCard>
      ) : null}
    </>,
  );
}
