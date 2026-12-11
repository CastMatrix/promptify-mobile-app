import { useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppText } from '../../../design-system/components';
import { createStroke } from '../model/doodle';
import type { Point, Stroke } from '../model/types';
import { StrokeSketch } from './StrokeSketch';

interface DoodleCanvasProps {
  strokes: Stroke[];
  color: string;
  brush: number;
  height: number;
  onStrokeEnd: (stroke: Stroke) => void;
}

export function DoodleCanvas({
  strokes,
  color,
  brush,
  height,
  onStrokeEnd,
}: DoodleCanvasProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [livePoints, setLivePoints] = useState<Point[]>([]);
  const pointsRef = useRef<Point[]>([]);
  const colorRef = useRef(color);
  const brushRef = useRef(brush);
  const onStrokeEndRef = useRef(onStrokeEnd);
  colorRef.current = color;
  brushRef.current = brush;
  onStrokeEndRef.current = onStrokeEnd;

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: event => {
        const next = [
          { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY },
        ];
        pointsRef.current = next;
        setLivePoints(next);
      },
      onPanResponderMove: event => {
        const next = [
          ...pointsRef.current,
          { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY },
        ];
        pointsRef.current = next;
        setLivePoints(next);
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

  return (
    <View
      accessibilityLabel={t('widgets.drawingCanvasA11y')}
      accessibilityHint={t('widgets.drawingCanvasHint')}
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
      <StrokeSketch strokes={strokes} live={live} />
      {strokes.length === 0 && livePoints.length === 0 ? (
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
