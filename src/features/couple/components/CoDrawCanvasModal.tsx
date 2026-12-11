import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { AppButton, AppText } from '../../../design-system/components';
import { useToast } from '../../../design-system/components/AppToast';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { DoodleCanvas } from './DoodleCanvas';
import { PlayFrame } from './PlayFrame';
import { DrawTools } from './DrawTools';
import { DOODLE_COLORS, createStroke } from '../model/doodle';
import type { Point, Stroke } from '../model/types';
import { useCreateDoodle } from '../hooks/useMemories';
import { useCoupleStore } from '../store/useCoupleStore';

export function CoDrawCanvasModal() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const navigation = useNavigation();
  const responsive = useResponsive();
  const reducedMotion = useReducedMotion();
  const partner = useCoupleStore(state => state.partner);
  const session = useCoupleStore(state => state.coDrawSession);
  const setPartnerDrawing = useCoupleStore(state => state.setPartnerDrawing);
  const setPartnerCursor = useCoupleStore(state => state.setPartnerCursor);
  const addPartnerStroke = useCoupleStore(state => state.addPartnerStroke);
  const undoPartnerStroke = useCoupleStore(state => state.undoPartnerStroke);
  const clearCoDraw = useCoupleStore(state => state.clearCoDraw);
  const setCoDrawMode = useCoupleStore(state => state.setCoDrawMode);
  const createDoodle = useCreateDoodle();
  const [color, setColor] = useState<string>(DOODLE_COLORS[0] ?? '#FF6B6B');
  const [brush, setBrush] = useState(6);
  const [localStrokes, setLocalStrokes] = useState<Stroke[]>([]);
  const pulse = useRef(new Animated.Value(1)).current;
  const pointsRef = useRef<Point[]>([]);

  const canvasHeight = responsive.isLandscape
    ? Math.min(280, Math.round(responsive.height * 0.42))
    : Math.min(420, Math.round(responsive.size(320)));

  useEffect(() => {
    setCoDrawMode('codraw');
    return () => setCoDrawMode('solo');
  }, [setCoDrawMode]);

  useEffect(() => {
    if (!session.isPartnerActive || reducedMotion) {
      pulse.setValue(1);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.35,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reducedMotion, session.isPartnerActive]);

  useEffect(() => {
    if (!session.isPartnerActive) {
      pointsRef.current = [];
      return undefined;
    }
    let frame = 0;
    const timer = setInterval(() => {
      frame += 1;
      const turn = frame / 8;
      const x = 150 + Math.cos(turn) * 78;
      const y = 120 + Math.sin(turn * 1.6) * 48;
      setPartnerCursor({ x, y, color: '#A78BFA' });
      pointsRef.current = [...pointsRef.current, { x, y }];
      if (pointsRef.current.length >= 16) {
        addPartnerStroke(createStroke('#A78BFA', 6, pointsRef.current));
        pointsRef.current = [];
      }
    }, 90);
    return () => {
      clearInterval(timer);
      if (pointsRef.current.length > 1) {
        addPartnerStroke(createStroke('#A78BFA', 6, pointsRef.current));
        pointsRef.current = [];
      }
    };
  }, [addPartnerStroke, session.isPartnerActive, setPartnerCursor]);

  const undo = () => {
    if (localStrokes.length > 0) {
      setLocalStrokes(strokes => strokes.slice(0, -1));
      return;
    }
    undoPartnerStroke();
  };

  const clear = () => {
    setLocalStrokes([]);
    clearCoDraw();
  };

  const save = async () => {
    const strokes = [...session.partnerStrokes, ...localStrokes];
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

  return (
    <PlayFrame
      kicker={t('play.segments.sync')}
      title={t('play.tiles.coDraw.title')}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: session.isPartnerActive }}
        onPress={() => setPartnerDrawing(!session.isPartnerActive)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          alignSelf: 'flex-start',
          minHeight: 44,
          paddingHorizontal: theme.spacing.lg,
          borderRadius: theme.radius.pill,
          backgroundColor: session.isPartnerActive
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
            backgroundColor: session.isPartnerActive
              ? theme.colors.success
              : theme.colors.border,
          }}
        />
        <AppText variant="label">
          {session.isPartnerActive
            ? t('coDraw.drawingWithYou', { partner })
            : t('coDraw.inviteToDraw', { partner })}
        </AppText>
      </Pressable>
      <View style={{ height: canvasHeight }}>
        <DoodleCanvas
          strokes={[...session.partnerStrokes, ...localStrokes]}
          color={color}
          brush={brush}
          height={canvasHeight}
          onStrokeEnd={stroke =>
            setLocalStrokes(strokes => [...strokes, stroke])
          }
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: session.partnerCursor.x,
            top: session.partnerCursor.y,
          }}
        >
          <View
            style={{
              marginLeft: -28,
              marginTop: -28,
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: theme.spacing.xs,
              borderRadius: theme.radius.pill,
              backgroundColor: theme.colors.lavender,
            }}
          >
            <AppText variant="caption" color="#2C2420">
              {partner}
            </AppText>
          </View>
        </View>
      </View>
      <DrawTools
        color={color}
        brush={brush}
        onColor={setColor}
        onBrush={setBrush}
        onUndo={undo}
        onClear={clear}
      />
      <AppButton
        label={t('coDraw.saveButton')}
        onPress={() => {
          void save();
        }}
      />
    </PlayFrame>
  );
}
