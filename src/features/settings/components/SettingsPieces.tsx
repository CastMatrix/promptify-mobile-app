import { Children, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  Switch,
  View,
  type ViewStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { AppText } from '../../../design-system/components';
import {
  AppIcon,
  type IconName,
} from '../../../design-system/components/AppIcon';
import { Dimensions } from '../../../design-system/tokens/dimensions';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import type { SupportedLanguage } from '../../../localization/i18n';
import { PORTRAIT_LOOKS } from '../../couple/components/CouplePortrait';
import { HAND_BOLD } from '../../couple/components/moments/momentUi';
import {
  BeatingHeart,
  PressScale,
} from '../../couple/components/moments/motion';
import { initials } from '../../couple/model/initials';
import type { PortraitId } from '../../couple/model/types';

const HEART =
  'M12 20.2c-4.8-3.2-7.6-6.3-7.6-9.6 0-2.6 2.1-4.6 4.6-4.6 1.4 0 2.4.8 3 2 .6-1.2 1.6-2 3-2 2.5 0 4.6 2 4.6 4.6 0 3.3-2.8 6.4-7.6 9.6Z';
const SPARKLE = 'M0 -7 Q1 -1 7 0 Q1 1 0 7 Q-1 1 -7 0 Q-1 -1 0 -7Z';

export function useSettingsInk() {
  const theme = useTheme();
  const dark = theme.mode === 'dark';
  return {
    dark,
    ink: theme.colors.text,
    soft: dark ? '#C4B6AA' : '#6F5D66',
    /** Secondary text that sits straight on the lavender wallpaper. */
    onWallpaper: dark ? '#C4B6AA' : '#5A4766',
    panel: dark ? '#1F1D27' : '#FFFFFF',
    line: dark ? 'rgba(255,255,255,0.08)' : 'rgba(90,60,110,0.1)',
    pressed: dark ? 'rgba(255,255,255,0.06)' : 'rgba(142,84,248,0.08)',
    danger: dark ? '#F87171' : '#D12F3A',
  };
}

export function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: 12 }}>
      <AppText
        variant="title"
        accessibilityRole="header"
        style={{ fontSize: 19, lineHeight: 25, marginLeft: 4 }}
      >
        {title}
      </AppText>
      {children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// The two of you, as a pair of prints leaning together.

interface Person {
  name: string;
  portrait: PortraitId;
  imageUrl?: string | null;
  onPress: () => void;
}

export function CouplePrints({
  you,
  partner,
  width,
  busy,
  caption,
  removeLabel,
  onRemove,
}: {
  you: Person;
  partner: Person;
  width: number;
  busy: boolean;
  caption: string;
  removeLabel: string;
  onRemove?: () => void;
}) {
  const { t } = useTranslation();
  const ui = useSettingsInk();
  const printWidth = Math.min(Math.floor(width * 0.43), 164);
  const halo = Math.min(width, 380);

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width, alignItems: 'center', paddingVertical: 14 }}>
        <Svg
          width={halo}
          height={printWidth + 60}
          viewBox="0 0 360 220"
          style={{ position: 'absolute', top: 0 }}
        >
          <Ellipse
            cx={180}
            cy={112}
            rx={150}
            ry={100}
            fill={ui.dark ? 'rgba(176,135,250,0.14)' : 'rgba(255,255,255,0.4)'}
          />
          <Path
            d={HEART}
            fill="#FF8FA3"
            transform="translate(8 30) rotate(-14 12 12) scale(1.5)"
          />
          <Path
            d={HEART}
            fill={ui.dark ? '#B087FA' : '#A77BF5'}
            transform="translate(322 150) rotate(14 12 12) scale(1.3)"
          />
          <Path
            d={SPARKLE}
            fill="#F5B83D"
            transform="translate(334 44) scale(1.5)"
          />
          <Path d={SPARKLE} fill="#F5B83D" transform="translate(24 170)" />
          <Path
            d={SPARKLE}
            fill="#FF8FA3"
            transform="translate(182 12) scale(0.9)"
          />
        </Svg>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ transform: [{ rotate: '-6deg' }], zIndex: 2 }}>
            <Print
              person={you}
              width={printWidth}
              label={t('widgets.yourPhotoA11y')}
              editable
              busy={busy}
            />
          </View>
          <View
            style={{
              marginLeft: -8,
              marginTop: 14,
              transform: [{ rotate: '6deg' }],
            }}
          >
            <Print
              person={partner}
              width={printWidth}
              label={t('widgets.namePhotoA11y', { name: partner.name })}
            />
          </View>
        </View>
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={{
            position: 'absolute',
            top: 14 + printWidth * 0.36,
            zIndex: 3,
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#5A2D6E',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.2,
            shadowRadius: 6,
            elevation: 5,
          }}
        >
          <BeatingHeart size={18} />
        </View>
      </View>
      <AppText
        variant="caption"
        align="center"
        color={ui.onWallpaper}
        style={{ alignSelf: 'stretch', paddingHorizontal: 24, marginTop: 6 }}
      >
        {caption}
      </AppText>
      {onRemove ? (
        <PressScale
          accessibilityLabel={removeLabel}
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          hitSlop={6}
          onPress={onRemove}
          containerStyle={{ marginTop: 10 }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            minHeight: 34,
            paddingHorizontal: 14,
            borderRadius: 17,
            backgroundColor: ui.dark
              ? 'rgba(255,255,255,0.1)'
              : 'rgba(255,255,255,0.6)',
          }}
        >
          {busy ? (
            <ActivityIndicator size="small" color={ui.soft} />
          ) : (
            <AppIcon name="trash" size="sm" color={ui.soft} />
          )}
          <AppText variant="caption" color={ui.soft}>
            {removeLabel}
          </AppText>
        </PressScale>
      ) : null}
    </View>
  );
}

function Print({
  person,
  width,
  label,
  editable = false,
  busy = false,
}: {
  person: Person;
  width: number;
  label: string;
  editable?: boolean;
  busy?: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const look =
    PORTRAIT_LOOKS.find(item => item.id === person.portrait) ??
    PORTRAIT_LOOKS[0];
  const photo = width - 16;
  const showImage = Boolean(person.imageUrl) && failedUrl !== person.imageUrl;
  // The handwriting face only covers Latin letters.
  const handwritten = /^[\u0020-\u024F\s]*$/.test(person.name);

  return (
    <PressScale
      accessibilityLabel={label}
      onPress={person.onPress}
      style={{
        width,
        padding: 8,
        paddingBottom: 6,
        borderRadius: 10,
        backgroundColor: '#FFFDF9',
        shadowColor: '#4A2A66',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.18,
        shadowRadius: 10,
        elevation: 4,
      }}
    >
      <View
        style={{
          width: photo,
          height: photo,
          borderRadius: 5,
          overflow: 'hidden',
          backgroundColor: look?.color ?? '#FF6B6B',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppText variant="display" color={look?.ink ?? '#FFF8F2'}>
          {initials(person.name)}
        </AppText>
        {showImage ? (
          <Image
            source={{ uri: person.imageUrl ?? undefined }}
            onError={() => setFailedUrl(person.imageUrl ?? null)}
            resizeMode="cover"
            style={{ position: 'absolute', width: photo, height: photo }}
          />
        ) : null}
        {busy ? (
          <View
            style={{
              position: 'absolute',
              width: photo,
              height: photo,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(30,20,40,0.4)',
            }}
          >
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : null}
      </View>
      {editable ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 14,
            left: 14,
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: '#FF6B6B',
            borderWidth: 2,
            borderColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
            <Path
              d="M4 20l1.4-5L16.2 4.2a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L9 18.6 4 20Z"
              stroke="#FFFFFF"
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      ) : null}
      <View style={{ height: 34, justifyContent: 'center', marginTop: 4 }}>
        <AppText
          variant="label"
          align="center"
          color="#3A2A40"
          numberOfLines={1}
          maxFontSizeMultiplier={1.1}
          style={
            handwritten
              ? {
                  alignSelf: 'stretch',
                  fontFamily: HAND_BOLD,
                  fontWeight: 'normal',
                  fontSize: 24,
                  lineHeight: 30,
                }
              : { alignSelf: 'stretch' }
          }
        >
          {person.name}
        </AppText>
      </View>
    </PressScale>
  );
}

// ---------------------------------------------------------------------------
// Preferences: two illustrated tiles.

const SCENE_HEIGHT = 104;

export function PreferenceTile({
  title,
  value,
  width,
  scene,
  onPress,
}: {
  title: string;
  value: string;
  width: number;
  scene: ReactNode;
  onPress: () => void;
}) {
  const ui = useSettingsInk();
  return (
    <PressScale
      accessibilityLabel={`${title}, ${value}`}
      onPress={onPress}
      containerStyle={{ width }}
      style={{
        flexGrow: 1,
        borderRadius: 26,
        overflow: 'hidden',
        backgroundColor: ui.panel,
      }}
    >
      <View style={{ width, height: SCENE_HEIGHT, overflow: 'hidden' }}>
        {scene}
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingLeft: 16,
          paddingRight: 10,
          paddingVertical: 12,
        }}
      >
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong" color={ui.ink} numberOfLines={2}>
            {title}
          </AppText>
          <AppText variant="caption" color={ui.soft} numberOfLines={2}>
            {value}
          </AppText>
        </View>
        <AppIcon name="chevronRight" size="sm" color={ui.soft} />
      </View>
    </PressScale>
  );
}

const GLYPHS: Record<SupportedLanguage, string> = {
  en: 'A',
  es: 'Ñ',
  hi: 'अ',
  ta: 'அ',
  ml: 'അ',
  te: 'అ',
  kn: 'ಅ',
  zh: '文',
  ja: 'あ',
};

export function LanguageScene({
  language,
  width,
}: {
  language: SupportedLanguage;
  width: number;
}) {
  const ui = useSettingsInk();
  const front = GLYPHS[language];
  const back = language === 'en' || language === 'es' ? GLYPHS.hi : GLYPHS.en;
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{
        width,
        height: SCENE_HEIGHT,
        backgroundColor: ui.dark ? '#3A2A66' : '#8E5CF0',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={width} height={SCENE_HEIGHT} style={{ position: 'absolute' }}>
        <Circle cx={width - 10} cy={8} r={46} fill="rgba(255,255,255,0.12)" />
        <Circle cx={6} cy={SCENE_HEIGHT} r={36} fill="rgba(255,255,255,0.1)" />
        <Path
          d={SPARKLE}
          fill="#FFD98A"
          transform={`translate(${width - 22} 24)`}
        />
      </Svg>
      <View style={{ width: 112, height: 76 }}>
        <SpeechBubble
          glyph={back}
          fill="#FFC7D4"
          ink="#8A2F4C"
          size={48}
          style={{ position: 'absolute', right: 0, top: 0 }}
          flip
        />
        <SpeechBubble
          glyph={front}
          fill="#FFFFFF"
          ink="#6D3BD1"
          size={58}
          style={{ position: 'absolute', left: 0, bottom: 0 }}
        />
      </View>
    </View>
  );
}

function SpeechBubble({
  glyph,
  fill,
  ink,
  size,
  flip = false,
  style,
}: {
  glyph: string;
  fill: string;
  ink: string;
  size: number;
  flip?: boolean;
  style: ViewStyle;
}) {
  return (
    <View
      style={[
        {
          width: size + 8,
          height: size,
          borderRadius: 18,
          borderBottomLeftRadius: flip ? 18 : 4,
          borderBottomRightRadius: flip ? 4 : 18,
          backgroundColor: fill,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ rotate: flip ? '8deg' : '-6deg' }],
        },
        style,
      ]}
    >
      <AppText
        variant="title"
        color={ink}
        allowFontScaling={false}
        style={{ fontSize: size * 0.44, lineHeight: size * 0.7 }}
      >
        {glyph}
      </AppText>
    </View>
  );
}

/** A tiny landscape: daytime in light mode, night in dark mode. */
export function AppearanceScene({ width }: { width: number }) {
  const { dark } = useSettingsInk();
  const h = SCENE_HEIGHT;
  const orbX = width * 0.62;
  return (
    <Svg width={width} height={h}>
      <Defs>
        <LinearGradient id="settingsSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={dark ? '#141A3F' : '#7CC4F5'} />
          <Stop offset="1" stopColor={dark ? '#3D3A78' : '#FFE3C2'} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={h} fill="url(#settingsSky)" />
      {dark ? (
        <G>
          <Circle cx={orbX} cy={38} r={30} fill="rgba(255,236,180,0.12)" />
          <Path
            d={`M ${orbX + 4} 20 A 18 18 0 1 0 ${orbX + 18} 46 A 15 15 0 0 1 ${
              orbX + 4
            } 20 Z`}
            fill="#FFE7A3"
          />
          <Path
            d={SPARKLE}
            fill="#FFF3CC"
            transform={`translate(${width * 0.2} 28)`}
          />
          <Path
            d={SPARKLE}
            fill="#FFF3CC"
            transform={`translate(${width * 0.38} 52) scale(0.6)`}
          />
          <Circle cx={width * 0.88} cy={22} r={1.8} fill="#FFFFFF" />
          <Circle cx={width * 0.36} cy={16} r={1.5} fill="#FFFFFF" />
          <Circle cx={width * 0.12} cy={56} r={1.5} fill="#FFFFFF" />
        </G>
      ) : (
        <G>
          <Circle cx={orbX} cy={40} r={32} fill="rgba(255,240,180,0.35)" />
          <Circle cx={orbX} cy={40} r={19} fill="#FFC94A" />
          <G fill="#FFFFFF" opacity={0.92}>
            <Circle cx={width * 0.2} cy={44} r={9} />
            <Circle cx={width * 0.2 + 11} cy={39} r={12} />
            <Circle cx={width * 0.2 + 23} cy={45} r={8} />
            <Rect x={width * 0.2} y={43} width={23} height={10} />
          </G>
        </G>
      )}
      <Path
        d={`M 0 ${h - 22} Q ${width * 0.3} ${h - 46} ${width * 0.62} ${
          h - 20
        } T ${width} ${h - 30} V ${h} H 0 Z`}
        fill={dark ? '#2A2A5C' : '#9ED9A8'}
      />
      <Path
        d={`M 0 ${h - 8} Q ${width * 0.55} ${h - 34} ${width} ${
          h - 12
        } V ${h} H 0 Z`}
        fill={dark ? '#1E1F45' : '#6CC08B'}
      />
    </Svg>
  );
}

// ---------------------------------------------------------------------------
// Privacy: a little map that lights up while sharing is on.

const MAP_HEIGHT = 112;

export function LocationMap({
  width,
  title,
  status,
  distance,
  enabled,
  disabled,
  onChange,
}: {
  width: number;
  title: string;
  status: string;
  distance: string | null;
  enabled: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}) {
  const ui = useSettingsInk();
  const land = enabled
    ? ui.dark
      ? '#1D3A30'
      : '#DDF3E3'
    : ui.dark
    ? '#2A2833'
    : '#EEEAF2';
  const patch = enabled
    ? ui.dark
      ? '#26493B'
      : '#C3E8CD'
    : ui.dark
    ? '#33303D'
    : '#E3DDEA';
  const road = ui.dark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.9)';
  const route = enabled
    ? ui.dark
      ? '#6EE7A0'
      : '#1F9D55'
    : ui.dark
    ? '#6B6578'
    : '#B3A9BF';
  const left = width * 0.16;
  const right = width * 0.84;
  const base = 86;

  return (
    <View
      style={{
        width,
        borderRadius: 26,
        overflow: 'hidden',
        backgroundColor: ui.panel,
      }}
    >
      <View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={{ width, height: MAP_HEIGHT }}
      >
        <Svg width={width} height={MAP_HEIGHT}>
          <Rect width={width} height={MAP_HEIGHT} fill={land} />
          <Rect
            x={-10}
            y={-10}
            width={width * 0.34}
            height={48}
            rx={18}
            fill={patch}
          />
          <Rect
            x={width * 0.7}
            y={-12}
            width={width * 0.4}
            height={44}
            rx={18}
            fill={patch}
          />
          <Rect
            x={width * 0.36}
            y={78}
            width={width * 0.28}
            height={50}
            rx={16}
            fill={patch}
          />
          <Path
            d={`M 0 58 C ${width * 0.3} 40 ${width * 0.6} 80 ${width} 50 M ${
              width * 0.3
            } 0 L ${width * 0.24} ${MAP_HEIGHT} M ${width * 0.64} 0 L ${
              width * 0.72
            } ${MAP_HEIGHT}`}
            stroke={road}
            strokeWidth={7}
            fill="none"
          />
          <Path
            d={`M ${left} ${base} Q ${width / 2} ${-6} ${right} ${base}`}
            stroke={route}
            strokeWidth={3}
            strokeDasharray="2 9"
            strokeLinecap="round"
            fill="none"
          />
          <MapPin x={left} y={base} color={enabled ? '#FF6B6B' : route} />
          <MapPin x={right} y={base} color={enabled ? '#8E54F8' : route} />
          {distance ? null : (
            <G transform={`translate(${width / 2 - 14} 24) scale(1.17)`}>
              <Circle cx={12} cy={13} r={14} fill={land} />
              <Path d={HEART} fill={enabled ? '#FF6B6B' : route} />
            </G>
          )}
        </Svg>
        {distance ? (
          <View
            style={{
              position: 'absolute',
              top: 22,
              left: 0,
              right: 0,
              alignItems: 'center',
            }}
          >
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 4,
                borderRadius: 18,
                backgroundColor: ui.panel,
              }}
            >
              <AppText
                variant="bodyStrong"
                color={ui.dark ? '#6EE7A0' : '#17803F'}
                maxFontSizeMultiplier={1.2}
              >
                {distance}
              </AppText>
            </View>
          </View>
        ) : null}
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          padding: 16,
        }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodyStrong" color={ui.ink}>
            {title}
          </AppText>
          {status ? (
            <AppText variant="caption" color={ui.soft}>
              {status}
            </AppText>
          ) : null}
        </View>
        <Switch
          accessibilityLabel={distance ? `${title}, ${distance}` : title}
          value={enabled}
          disabled={disabled}
          onValueChange={onChange}
          trackColor={{
            false: ui.dark ? '#4A4655' : '#D5CCDD',
            true: '#22A45D',
          }}
          thumbColor="#FFFFFF"
          ios_backgroundColor={ui.dark ? '#4A4655' : '#D5CCDD'}
        />
      </View>
    </View>
  );
}

function MapPin({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Ellipse cx={0} cy={2} rx={10} ry={3.5} fill="rgba(0,0,0,0.14)" />
      <Path
        d="M0 0 C-5 -8 -14 -15 -14 -25 A14 14 0 0 1 14 -25 C14 -15 5 -8 0 0Z"
        fill={color}
      />
      <Circle cx={0} cy={-25} r={5.5} fill="#FFFFFF" />
    </G>
  );
}

// ---------------------------------------------------------------------------
// Widgets: wide strips, each with a small preview of what it changes.

export function WidgetStrip({
  title,
  kind,
  onPress,
}: {
  title: string;
  kind: 'themes' | 'stack';
  onPress: () => void;
}) {
  const ui = useSettingsInk();
  const themes = kind === 'themes';
  const fill = themes
    ? ui.dark
      ? '#43243A'
      : '#FFE1EC'
    : ui.dark
    ? '#262C52'
    : '#DCE6FF';
  const ink = themes
    ? ui.dark
      ? '#FFD9E8'
      : '#7A1F4B'
    : ui.dark
    ? '#D9E1FF'
    : '#24357A';

  return (
    <PressScale
      accessibilityLabel={title}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 10,
        paddingRight: 14,
        borderRadius: 26,
        backgroundColor: fill,
      }}
    >
      <View
        style={{
          width: 84,
          height: 72,
          borderRadius: 18,
          overflow: 'hidden',
          backgroundColor: ui.dark
            ? 'rgba(255,255,255,0.08)'
            : 'rgba(255,255,255,0.65)',
        }}
      >
        <Svg width={84} height={72}>
          {themes ? (
            <G>
              <Rect
                x={27}
                y={14}
                width={30}
                height={46}
                rx={8}
                fill="#A77BF5"
                transform="rotate(-24 42 62)"
              />
              <Rect
                x={27}
                y={14}
                width={30}
                height={46}
                rx={8}
                fill="#FFC94A"
                transform="rotate(24 42 62)"
              />
              <Rect
                x={26}
                y={12}
                width={32}
                height={48}
                rx={9}
                fill="#F0629A"
              />
              <Path d={HEART} fill="#FFFFFF" transform="translate(30 21)" />
            </G>
          ) : (
            <G>
              <Rect
                x={28}
                y={10}
                width={28}
                height={20}
                rx={7}
                fill="#B7C3FF"
              />
              <Rect
                x={23}
                y={16}
                width={38}
                height={24}
                rx={8}
                fill="#8C9BF5"
              />
              <Rect
                x={18}
                y={23}
                width={48}
                height={38}
                rx={10}
                fill="#5B6BE8"
              />
              <Rect
                x={26}
                y={32}
                width={20}
                height={5}
                rx={2.5}
                fill="#FFFFFF"
              />
              <Rect
                x={26}
                y={42}
                width={32}
                height={5}
                rx={2.5}
                fill="rgba(255,255,255,0.55)"
              />
              <Circle cx={55} cy={34.5} r={4} fill="#FFD98A" />
            </G>
          )}
        </Svg>
      </View>
      <AppText variant="bodyStrong" color={ink} style={{ flex: 1 }}>
        {title}
      </AppText>
      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: 15,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: ui.dark
            ? 'rgba(255,255,255,0.1)'
            : 'rgba(255,255,255,0.75)',
        }}
      >
        <AppIcon name="chevronRight" size="sm" color={ink} />
      </View>
    </PressScale>
  );
}

// ---------------------------------------------------------------------------
// Account: who is signed in, with the ways out underneath.

export function AccountPanel({
  kicker,
  name,
  email,
  role,
  children,
}: {
  kicker: string;
  name: string;
  email: string;
  role: string | null;
  children: ReactNode;
}) {
  const ui = useSettingsInk();
  const accent = ui.dark ? '#C4A6FF' : '#7440D8';
  return (
    <View
      style={{
        borderRadius: 26,
        overflow: 'hidden',
        backgroundColor: ui.panel,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          padding: 16,
        }}
      >
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: ui.dark ? '#33284F' : '#F0E8FF',
          }}
        >
          <AppIcon name="profile" size="lg" color={accent} filled />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={accent}>
            {kicker}
          </AppText>
          <AppText variant="bodyStrong" color={ui.ink} style={{ fontSize: 18 }}>
            {name}
          </AppText>
          <AppText variant="caption" color={ui.soft}>
            {email}
          </AppText>
          {role ? (
            <View
              style={{
                alignSelf: 'flex-start',
                marginTop: 6,
                paddingHorizontal: 10,
                paddingVertical: 2,
                borderRadius: 10,
                backgroundColor: ui.dark ? 'rgba(255,255,255,0.08)' : '#F4F0F7',
              }}
            >
              <AppText variant="caption" color={ui.soft}>
                {role}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
      {Children.toArray(children).map((row, index) => (
        <View key={index}>
          <View
            style={{
              height: 1,
              marginHorizontal: 16,
              backgroundColor: ui.line,
            }}
          />
          {row}
        </View>
      ))}
    </View>
  );
}

export function AccountAction({
  icon,
  title,
  danger = false,
  busy = false,
  disabled = false,
  onPress,
}: {
  icon: IconName;
  title: string;
  danger?: boolean;
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const ui = useSettingsInk();
  const color = danger ? ui.danger : ui.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: Dimensions.touchTarget + 14,
        paddingHorizontal: 16,
        paddingVertical: 10,
        opacity: disabled ? 0.55 : 1,
        backgroundColor: pressed ? ui.pressed : 'transparent',
      })}
    >
      <View
        style={{
          width: 36,
          height: 36,
          marginHorizontal: 6,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: danger
            ? ui.dark
              ? 'rgba(248,113,113,0.14)'
              : '#FDECEC'
            : ui.dark
            ? 'rgba(255,255,255,0.08)'
            : '#F4F0F7',
        }}
      >
        <AppIcon name={icon} size="md" color={danger ? ui.danger : ui.soft} />
      </View>
      <AppText variant="label" color={color} style={{ flex: 1, fontSize: 15 }}>
        {title}
      </AppText>
      {busy ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <AppIcon name="chevronRight" size="sm" color={ui.soft} />
      )}
    </Pressable>
  );
}

export function SettingsFooter({ label }: { label: string }) {
  const ui = useSettingsInk();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
      }}
    >
      <AppIcon name="today" size="sm" color="#FF7A8A" filled />
      <AppText variant="caption" color={ui.onWallpaper}>
        {label}
      </AppText>
    </View>
  );
}
