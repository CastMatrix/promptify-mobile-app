import { useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppText } from '../../../design-system/components';
import { useToast } from '../../../design-system/components/AppToast';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { useResponsive } from '../../../shared/hooks/useResponsive';
import { ComposeHeader } from '../components/ComposeHeader';
import { PlayTileIcon } from '../components/PlayTileIcon';
import { SnapVoicePill } from '../components/SnapVoicePill';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import { useMemories, useReactToMemory } from '../hooks/useMemories';
import { formatRelativeTime } from '../../../localization/formatting';
import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';

// Mirrors the backend REACTION_EMOJI set (see VaultScreen).
const SNAP_REACTIONS = ['❤️', '🔥', '🥰', '😂', '😢'];

export function SnapScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const responsive = useResponsive();
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();
  const route = useRoute<RouteProp<CoupleStackParamList, 'Snap'>>();
  const focusMemoryId = route.params?.memoryId;
  const insets = useSafeAreaInsets();
  const { home } = usePartnerHome();
  const snapThreadQuery = useMemories('snap');
  const reactToSnap = useReactToMemory();

  const snapScrollRef = useRef<{
    scrollToEnd: (options?: { animated?: boolean }) => void;
  } | null>(null);
  const [fullPhotoUri, setFullPhotoUri] = useState<string | null>(null);
  // API returns newest first; chat reads oldest → newest.
  const snapThread = [...(snapThreadQuery.data ?? [])].reverse();
  const focusedMemory = focusMemoryId
    ? snapThread.find(memory => memory.id === focusMemoryId) ?? null
    : null;

  const pageDark = theme.mode === 'dark';
  const glass = {
    backgroundColor: pageDark
      ? 'rgba(12,16,28,0.38)'
      : 'rgba(255,255,255,0.55)',
    borderColor: pageDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)',
  };
  const glassInk = pageDark ? '#FAF7F2' : '#2C2420';
  const glassMuted = pageDark ? 'rgba(250,247,242,0.76)' : '#5C534C';

  const handleReactSnap = (memoryId: string, emoji: string) => {
    reactToSnap.mutate(
      { memoryId, emoji },
      {
        onError: () => toast.show(t('errors.reactionFailed')),
      },
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={{ flex: 1, backgroundColor: 'transparent' }}
      >
        <ComposeHeader
          title={t('modes.snap').replace(/[^\p{L}]+/u, '')}
          onBack={() => navigation.goBack()}
          showClose={false}
        />
        <ScrollView
          key={`snap-${snapThread.length}`}
          contentOffset={{ x: 0, y: 100000 }}
          ref={node => {
            snapScrollRef.current = node as unknown as {
              scrollToEnd: (options?: { animated?: boolean }) => void;
            } | null;
          }}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            if (!focusMemoryId) {
              snapScrollRef.current?.scrollToEnd({ animated: false });
            }
          }}
          contentContainerStyle={{
            width: '100%',
            maxWidth: responsive.contentMaxWidth,
            alignSelf: 'center',
            paddingHorizontal: responsive.horizontalPadding,
            paddingVertical: theme.spacing.lg,
            gap: theme.spacing.lg,
          }}
        >
          <View style={{ gap: theme.spacing.md }}>
            {focusedMemory ? (
              <View
                style={{
                  alignSelf: 'center',
                  width: '100%',
                  gap: theme.spacing.sm,
                  padding: theme.spacing.md,
                  borderRadius: theme.radius.xl,
                  borderWidth: 1.5,
                  borderColor: theme.colors.primary,
                  backgroundColor: glass.backgroundColor,
                }}
              >
                <AppText variant="caption" color={glassMuted}>
                  {t('wishlist.openMemory')}
                </AppText>
                {focusedMemory.snap?.photoUrl ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={focusedMemory.title}
                    onPress={() =>
                      setFullPhotoUri(focusedMemory.snap?.photoUrl ?? null)
                    }
                  >
                    <Image
                      source={{ uri: focusedMemory.snap.photoUrl }}
                      style={{
                        width: '100%',
                        height: 220,
                        borderRadius: theme.radius.lg,
                      }}
                    />
                  </Pressable>
                ) : (
                  <AppText color={glassInk}>{focusedMemory.title}</AppText>
                )}
                {focusedMemory.note ? (
                  <AppText color={glassInk}>{focusedMemory.note}</AppText>
                ) : null}
              </View>
            ) : focusMemoryId && !snapThreadQuery.isPending ? (
              <AppText variant="caption" color={glassMuted} align="center">
                {t('wishlist.memoryMissing')}
              </AppText>
            ) : null}
            {snapThreadQuery.isPending ? (
              <AppText variant="caption" color={glassMuted} align="center">
                {t('vault.loading')}
              </AppText>
            ) : snapThreadQuery.isError ? (
              <AppText variant="caption" color={glassMuted} align="center">
                {t('vault.loadFailed')}
              </AppText>
            ) : snapThread.length === 0 ? (
              <AppText align="center" color={glassMuted}>
                {t('snapCapture.hint')}
              </AppText>
            ) : (
              snapThread.map(memory => {
                const mine =
                  home.data?.youId != null &&
                  memory.authorId === home.data.youId;
                return (
                  <View
                    key={memory.id}
                    style={{
                      alignSelf: mine ? 'flex-end' : 'flex-start',
                      maxWidth: '82%',
                      gap: theme.spacing.xs,
                    }}
                  >
                    <View
                      style={{
                        backgroundColor: glass.backgroundColor,
                        borderWidth: 1,
                        borderColor: glass.borderColor,
                        borderRadius: theme.radius.xl,
                        padding: 6,
                        gap: 4,
                        // Keep caption + voice pill within the
                        // 160dp photo above them (160 + padding).
                        width: memory.snap?.photoUrl ? 172 : undefined,
                      }}
                    >
                      {memory.snap?.photoUrl ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={memory.title}
                          onPress={() =>
                            setFullPhotoUri(memory.snap?.photoUrl ?? null)
                          }
                        >
                          <Image
                            source={{ uri: memory.snap.photoUrl }}
                            style={{
                              width: 160,
                              height: 160,
                              borderRadius: theme.radius.lg,
                            }}
                          />
                        </Pressable>
                      ) : (
                        <AppText color={glassInk}>{memory.title}</AppText>
                      )}
                      {memory.note ? (
                        <AppText color={glassInk}>{memory.note}</AppText>
                      ) : null}
                      {memory.snap?.voice?.url ? (
                        <SnapVoicePill
                          uri={memory.snap.voice.url}
                          durationMs={memory.snap.voice.durationMs}
                          waveform={memory.snap.voice.waveform}
                          inkColor={glassInk}
                        />
                      ) : null}
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: theme.spacing.xs,
                        }}
                      >
                        <AppText
                          variant="caption"
                          color={glassMuted}
                          style={{ fontSize: 10, lineHeight: 12 }}
                        >
                          {formatRelativeTime(memory.createdAt)}
                        </AppText>
                        {memory.reactionEmoji ? (
                          <AppText>{memory.reactionEmoji}</AppText>
                        ) : null}
                      </View>
                    </View>
                    {!mine ? (
                      <View
                        style={{
                          flexDirection: 'row',
                          gap: theme.spacing.xs,
                        }}
                      >
                        {SNAP_REACTIONS.map(emoji => (
                          <Pressable
                            key={emoji}
                            accessibilityRole="button"
                            accessibilityLabel={emoji}
                            accessibilityState={{
                              selected: memory.reactionEmoji === emoji,
                            }}
                            onPress={() => handleReactSnap(memory.id, emoji)}
                            style={{
                              minWidth: 32,
                              minHeight: 32,
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderRadius: theme.radius.pill,
                              backgroundColor:
                                memory.reactionEmoji === emoji
                                  ? theme.colors.lavender
                                  : glass.backgroundColor,
                              borderWidth: 1,
                              borderColor: glass.borderColor,
                            }}
                          >
                            <AppText>{emoji}</AppText>
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
        <View
          style={{
            paddingHorizontal: responsive.horizontalPadding,
            paddingTop: theme.spacing.sm,
            paddingBottom: theme.spacing.sm,
            alignItems: 'center',
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('snapCapture.addPhoto')}
            onPress={() => navigation.navigate('SnapCamera')}
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#6D28D9',
            }}
          >
            <PlayTileIcon
              name="camera"
              size={30}
              color={theme.colors.onPrimary}
            />
          </Pressable>
        </View>
      </SafeAreaView>
      <Modal
        visible={fullPhotoUri != null}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setFullPhotoUri(null)}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={() => setFullPhotoUri(null)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.92)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {fullPhotoUri ? (
            <Image
              source={{ uri: fullPhotoUri }}
              resizeMode="contain"
              style={{ width: responsive.width, height: responsive.height }}
            />
          ) : null}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: insets.top + theme.spacing.sm,
              right: insets.right + theme.spacing.md,
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.18)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.35)',
            }}
          >
            <AppText color="#FFFFFF">{'✕'}</AppText>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
