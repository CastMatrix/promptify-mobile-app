import { useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppText } from '../../../design-system/components';
import { createStroke } from '../model/doodle';
import { CODRAW_CANVAS, toBoardPoint } from '../model/codraw';
import type { Point, Stroke } from '../model/types';
import { StrokeSketch } from './StrokeSketch';

interface DoodleCanvasProps {
  strokes: Stroke[];
  color: string;
  brush: number;
  height: number;
  onStrokeEnd: (stroke: Stroke) => void;
  onStrokeMove?: (points: Point[]) => void;
  partnerLive?: Stroke | null;
  /** When true, points are stored on the shared 0–1000 co-draw board. */
  board?: boolean;
}

export function DoodleCanvas({
  strokes,
  color,
  brush,
  height,
  onStrokeEnd,
  onStrokeMove,
  partnerLive,
  board = false,
}: DoodleCanvasProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [livePoints, setLivePoints] = useState<Point[]>([]);
  const [layout, setLayout] = useState({ width: 1, height: 1 });
  const pointsRef = useRef<Point[]>([]);
  const colorRef = useRef(color);
  const brushRef = useRef(brush);
  const onStrokeEndRef = useRef(onStrokeEnd);
  const onStrokeMoveRef = useRef(onStrokeMove);
  const layoutRef = useRef(layout);
  const boardRef = useRef(board);
  colorRef.current = color;
  brushRef.current = brush;
  onStrokeEndRef.current = onStrokeEnd;
  onStrokeMoveRef.current = onStrokeMove;
  layoutRef.current = layout;
  boardRef.current = board;

  const mapPoint = (x: number, y: number): Point => {
    if (!boardRef.current) {
      return { x, y };
    }
    return toBoardPoint(
      x,
      y,
      layoutRef.current.width,
      layoutRef.current.height,
    );
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: event => {
        const next = [
          mapPoint(event.nativeEvent.locationX, event.nativeEvent.locationY),
        ];
        pointsRef.current = next;
        setLivePoints(next);
        onStrokeMoveRef.current?.(next);
      },
      onPanResponderMove: event => {
        const next = [
          ...pointsRef.current,
          mapPoint(event.nativeEvent.locationX, event.nativeEvent.locationY),
        ];
        pointsRef.current = next;
        setLivePoints(next);
        onStrokeMoveRef.current?.(next);
      },
      onPanResponderRelease: () => {
        const finished = pointsRef.current;
        pointsRef.current = [];
        setLivePoints([]);
        if (finished.length > 0) {
          onStrokeEndRef.current(
            createStroke(colorRef.current, brushRef.current, finished),
          );
        }
      },
      onPanResponderTerminate: () => {
        pointsRef.current = [];
        setLivePoints([]);
      },
    }),
  ).current;

  const live =
    livePoints.length > 0
      ? { id: 'live', color, width: brush, points: livePoints }
      : null;
  const visibleLive = live ?? partnerLive ?? null;
  const viewBox = board ? `0 0 ${CODRAW_CANVAS} ${CODRAW_CANVAS}` : undefined;
  const drawnStrokes = board
    ? strokes.map(stroke => ({
        ...stroke,
        width: stroke.width * (CODRAW_CANVAS / Math.max(layout.width, 1)),
      }))
    : strokes;
  const drawnLive = visibleLive
    ? board
      ? {
          ...visibleLive,
          width:
            visibleLive.width * (CODRAW_CANVAS / Math.max(layout.width, 1)),
        }
      : visibleLive
    : null;

  return (
    <View
      accessibilityLabel={t('widgets.drawingCanvasA11y')}
      accessibilityHint={t('widgets.drawingCanvasHint')}
      onLayout={event => {
        const { width: nextWidth, height: nextHeight } =
          event.nativeEvent.layout;
        setLayout({ width: nextWidth, height: nextHeight });
      }}
      style={{
        height,
        borderRadius: theme.radius.xl,
        backgroundColor: theme.mode === 'dark' ? '#17171C' : '#FFFCF8',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: theme.colors.border,
      }}
      {...responder.panHandlers}
    >
      <StrokeSketch strokes={drawnStrokes} live={drawnLive} viewBox={viewBox} />
      {strokes.length === 0 && livePoints.length === 0 && !partnerLive ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText color={theme.colors.textSecondary}>
            Sketch something small
          </AppText>
        </View>
      ) : null}
    </View>
  );
}
