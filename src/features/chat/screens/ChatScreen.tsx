import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { MainTabParamList } from '../../../app/navigation/navigationTypes';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import {
  AppButton,
  AppIcon,
  AppModal,
  AppText,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import { QaBackdrop } from '../../couple/components/QaBackdrop';
import { HAND_BOLD } from '../../couple/components/moments/momentUi';
import {
  BeatingHeart,
  PressScale,
} from '../../couple/components/moments/motion';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import {
  emitChatTyping,
  useChatMessages,
  useChatSummary,
} from '../hooks/useChat';
import { captureSnapPhoto } from '../../couple/media/pickSnap';
import { uploadSnapMedia } from '../../couple/api/coupleApi';
import { pickPhoto } from '../../vinyl/media/pickPhoto';
import {
  voiceRecorder,
  VOICE_CONTENT_TYPE,
} from '../../vinyl/audio/voiceRecorder';
import {
  DayDivider,
  MessageBubble,
  PartnerAvatar,
  TypingBubble,
  useWallpaperInk,
} from '../components/ChatPieces';
import {
  canEditMessage,
  groupRows,
  withDateSeparators,
  type GroupedChatRow,
} from '../model/chat';
import type { ChatMessage } from '../model/types';

type DisplayRow = GroupedChatRow | { kind: 'typing'; key: string };

const HELLO_EMOJI = ['👋', '❤️', '🥰', '😘'] as const;

function formatRecordClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function ChatScreen() {
  const theme = useTheme();
  const ink = useWallpaperInk();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<BottomTabNavigationProp<MainTabParamList, 'Chat'>>();
  const toast = useToast();
  const { confirm } = useConfirm();
  const { home } = usePartnerHome();
  const { data: summary } = useChatSummary();
  const {
    messages,
    youId,
    partnerTyping,
    isLoading,
    isFetchingOlder,
    hasOlder,
    fetchOlder,
    send,
    sendMedia,
    resend,
    edit,
    remove,
    markAllRead,
  } = useChatMessages();

  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [menuFor, setMenuFor] = useState<ChatMessage | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [sendingMedia, setSendingMedia] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingCancel, setRecordingCancel] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const recordingRef = useRef(false);
  const slideCancelRef = useRef(false);
  const inputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const listRef = useRef<FlatList<DisplayRow>>(null);
  const isAtBottomRef = useRef(true);
  const lastNewestIdRef = useRef<string | null>(null);
  const lastTypingSignalRef = useRef(0);
  const typingIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingActiveRef = useRef(false);

  const partnerName =
    summary?.partnerName ?? home.data?.partnerName ?? 'Your partner';
  const partnerAvatarUrl = home.data?.partnerAvatarUrl ?? null;
  const partnerOnline = summary?.partnerOnline ?? false;
  const hasDraft = draft.trim().length > 0;
  // One button at the end: send once there is text, otherwise the mic.
  const showSend = (hasDraft || editing !== null) && !recording;
  const subtitle = partnerTyping
    ? t('chat.typing')
    : summary?.partnerOnline
    ? t('chat.online')
    : t('chat.offline');

  useEffect(() => {
    void markAllRead();
  }, [messages, markAllRead]);

  // Keep the newest messages pinned above the input when the keyboard
  // opens: the window resizes, and without this the inverted list
  // keeps its pixel offset and the latest bubbles slide under the
  // input bar instead of riding up with it.
  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const subscription = Keyboard.addListener(showEvent, () => {
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    });
    return () => subscription.remove();
  }, []);

  // Follow new messages to the bottom when already there (or when the
  // newest message is mine), without yanking the list while the user
  // is scrolled up reading history.
  useEffect(() => {
    const newest = messages[messages.length - 1];
    if (!newest) {
      return;
    }
    if (lastNewestIdRef.current === null) {
      lastNewestIdRef.current = newest.id;
      return;
    }
    if (newest.id !== lastNewestIdRef.current) {
      lastNewestIdRef.current = newest.id;
      if (isAtBottomRef.current || newest.senderId === youId) {
        listRef.current?.scrollToOffset({ offset: 0, animated: true });
      }
    }
  }, [messages, youId]);

  useEffect(
    () => () => {
      if (typingIdleTimerRef.current) {
        clearTimeout(typingIdleTimerRef.current);
      }
      if (typingActiveRef.current) {
        emitChatTyping(false);
      }
    },
    [],
  );

  // `i18n.language` is an intentional dependency: withDateSeparators
  // formats day labels in the active locale, so the memoized rows must
  // recompute when the user switches language.
  const rows = useMemo<DisplayRow[]>(() => {
    const display: DisplayRow[] = groupRows(
      withDateSeparators(messages),
      youId,
    );
    if (partnerTyping) {
      display.push({ kind: 'typing', key: 'typing' });
    }
    return display.reverse();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- locale-reactive memo, see above
  }, [messages, partnerTyping, youId, i18n.language]);

  const signalTyping = (text: string) => {
    setDraft(text);
    const now = Date.now();
    if (now - lastTypingSignalRef.current > 1500) {
      lastTypingSignalRef.current = now;
      typingActiveRef.current = true;
      emitChatTyping(true);
    }
    if (typingIdleTimerRef.current) {
      clearTimeout(typingIdleTimerRef.current);
    }
    typingIdleTimerRef.current = setTimeout(() => {
      typingActiveRef.current = false;
      emitChatTyping(false);
    }, 2500);
  };

  const stopTyping = () => {
    if (typingIdleTimerRef.current) {
      clearTimeout(typingIdleTimerRef.current);
    }
    if (typingActiveRef.current) {
      typingActiveRef.current = false;
      emitChatTyping(false);
    }
  };

  const finishRecording = async (forceCancel: boolean) => {
    if (!recordingRef.current) {
      return;
    }
    recordingRef.current = false;
    setRecording(false);
    const cancelled = forceCancel || slideCancelRef.current;
    slideCancelRef.current = false;
    setRecordingCancel(false);
    let clip;
    try {
      clip = await voiceRecorder.stop();
    } catch {
      return;
    }
    if (cancelled || clip.durationMs < 800) {
      return;
    }
    setSendingMedia(true);
    try {
      const key = await uploadSnapMedia({
        fileUri: clip.uri,
        contentType: VOICE_CONTENT_TYPE,
        purpose: 'voice-note',
      });
      await sendMedia({
        mediaType: 'voice',
        mediaKey: key,
        voiceDurationMs: clip.durationMs,
        localUri: clip.uri,
      });
    } catch (error) {
      toast.show(
        error instanceof AppError ? toUserMessage(error) : t('chat.sendFailed'),
      );
    } finally {
      setSendingMedia(false);
    }
  };

  const startRecording = async () => {
    if (recordingRef.current || sendingMedia) {
      return;
    }
    recordingRef.current = true;
    slideCancelRef.current = false;
    setRecordingCancel(false);
    setElapsedMs(0);
    setRecording(true);
    try {
      await voiceRecorder.start(ms => {
        setElapsedMs(ms);
        if (ms >= 600_000) {
          void finishRecording(false);
        }
      });
    } catch (error) {
      recordingRef.current = false;
      setRecording(false);
      toast.show(
        error instanceof AppError ? toUserMessage(error) : t('chat.sendFailed'),
      );
    }
  };

  // Latest handlers for the once-created PanResponder below.
  const recordHandlersRef = useRef({
    start: startRecording,
    finish: finishRecording,
  });
  recordHandlersRef.current = {
    start: startRecording,
    finish: finishRecording,
  };

  const micPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          void recordHandlersRef.current.start();
        },
        onPanResponderMove: (_, gesture) => {
          const cancel = gesture.dx < -60;
          slideCancelRef.current = cancel;
          setRecordingCancel(cancel);
        },
        onPanResponderRelease: () => {
          void recordHandlersRef.current.finish(false);
        },
        onPanResponderTerminate: () => {
          void recordHandlersRef.current.finish(true);
        },
      }),
    [],
  );

  const sendPickedPhoto = async (uri: string, contentType: string) => {
    setAttachOpen(false);
    setSendingMedia(true);
    try {
      const key = await uploadSnapMedia({
        fileUri: uri,
        contentType,
        purpose: 'chat-photo',
      });
      await sendMedia({ mediaType: 'photo', mediaKey: key, localUri: uri });
    } catch (error) {
      toast.show(
        error instanceof AppError ? toUserMessage(error) : t('chat.sendFailed'),
      );
    } finally {
      setSendingMedia(false);
    }
  };

  const onTakePhoto = () => {
    void (async () => {
      try {
        const shot = await captureSnapPhoto();
        if (shot) {
          await sendPickedPhoto(shot.uri, shot.contentType);
        }
      } catch (error) {
        setAttachOpen(false);
        toast.show(
          error instanceof AppError
            ? toUserMessage(error)
            : t('chat.sendFailed'),
        );
      }
    })();
  };

  const onPickGalleryPhoto = () => {
    void (async () => {
      try {
        const picked = await pickPhoto();
        if (picked) {
          await sendPickedPhoto(picked.uri, picked.contentType);
        }
      } catch (error) {
        setAttachOpen(false);
        toast.show(
          error instanceof AppError
            ? toUserMessage(error)
            : t('chat.sendFailed'),
        );
      }
    })();
  };

  const submit = () => {
    const text = draft.trim();
    if (!text) {
      return;
    }
    stopTyping();
    if (editing) {
      const target = editing;
      setDraft('');
      setEditing(null);
      void edit(target.id, text).catch(error => {
        toast.show(
          error instanceof AppError
            ? toUserMessage(error)
            : t('chat.editFailed'),
        );
        setEditing(target);
        setDraft(text);
      });
      return;
    }
    setDraft('');
    void send(text).catch(error => {
      toast.show(
        error instanceof AppError ? toUserMessage(error) : t('chat.sendFailed'),
      );
    });
  };

  const openMenu = (message: ChatMessage) => {
    if (message.senderId === youId && !message.deleted && !message.pending) {
      setMenuFor(message);
    }
  };

  const startEdit = () => {
    if (!menuFor) {
      return;
    }
    setEditing(menuFor);
    setDraft(menuFor.body);
    setMenuFor(null);
    inputRef.current?.focus();
  };

  const confirmDelete = async () => {
    const target = menuFor;
    setMenuFor(null);
    if (!target) {
      return;
    }
    const agreed = await confirm({
      title: t('chat.deleteConfirmTitle'),
      message: t('chat.deleteConfirmBody'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!agreed) {
      return;
    }
    void remove(target.id).catch(error => {
      toast.show(
        error instanceof AppError
          ? toUserMessage(error)
          : t('chat.deleteFailed'),
      );
    });
  };

  const renderRow = ({ item }: { item: DisplayRow }) => {
    if (item.kind === 'day') {
      return <DayDivider label={item.label} />;
    }
    if (item.kind === 'typing') {
      return <TypingBubble name={partnerName} avatarUrl={partnerAvatarUrl} />;
    }
    return (
      <MessageBubble
        row={item}
        youId={youId}
        partnerName={partnerName}
        partnerAvatarUrl={partnerAvatarUrl}
        onOpenMenu={openMenu}
        onRetry={message => {
          void resend(message);
        }}
      />
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <QaBackdrop />
      <View
        style={{
          paddingTop: insets.top + theme.spacing.xs,
          paddingHorizontal: theme.spacing.md,
          paddingBottom: theme.spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          backgroundColor: theme.colors.surface,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          ...theme.shadows.md,
        }}
      >
        <PressScale
          accessibilityLabel={t('chat.backLabel')}
          onPress={() => navigation.navigate('Today')}
          style={{
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppIcon name="chevronLeft" size="lg" color={theme.colors.text} />
        </PressScale>
        <PartnerAvatar
          name={partnerName}
          uri={partnerAvatarUrl}
          size={46}
          online={partnerOnline}
        />
        <View style={{ flex: 1, paddingLeft: theme.spacing.xs }}>
          <AppText
            variant="bodyLarge"
            numberOfLines={1}
            style={{ fontWeight: '700' }}
          >
            {partnerName}
          </AppText>
          <AppText
            variant="caption"
            color={
              partnerTyping
                ? theme.colors.primary
                : partnerOnline
                ? theme.colors.success
                : theme.colors.textSecondary
            }
          >
            {subtitle}
          </AppText>
        </View>
        <View
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={{ paddingRight: theme.spacing.sm }}
        >
          <BeatingHeart size={20} />
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {isLoading ? (
          <View
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
          >
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            style={{ flex: 1 }}
            data={rows}
            keyExtractor={item => item.key}
            renderItem={renderRow}
            inverted
            onScroll={event => {
              isAtBottomRef.current = event.nativeEvent.contentOffset.y < 80;
            }}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
            onEndReached={() => {
              if (hasOlder) {
                fetchOlder();
              }
            }}
            onEndReachedThreshold={0.1}
            // The list is inverted, so its footer is the top of the history.
            ListFooterComponent={
              isFetchingOlder ? (
                <View
                  style={{ padding: theme.spacing.md, alignItems: 'center' }}
                >
                  <ActivityIndicator color={theme.colors.primary} />
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              <View
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: theme.spacing.xl,
                  gap: theme.spacing.md,
                }}
              >
                <PartnerAvatar
                  name={partnerName}
                  uri={partnerAvatarUrl}
                  size={96}
                />
                <AppText
                  align="center"
                  style={{
                    alignSelf: 'stretch',
                    fontFamily: HAND_BOLD,
                    fontWeight: 'normal',
                    fontSize: 34,
                    lineHeight: 40,
                  }}
                >
                  {t('chat.emptyTitle', { name: partnerName })}
                </AppText>
                <AppText color={ink.soft} align="center">
                  {t('chat.emptyBody')}
                </AppText>
                <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
                  {HELLO_EMOJI.map(emoji => (
                    <PressScale
                      key={emoji}
                      accessibilityLabel={emoji}
                      onPress={() => signalTyping(emoji)}
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: 27,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: ink.glass,
                      }}
                    >
                      <AppText style={{ fontSize: 25, lineHeight: 32 }}>
                        {emoji}
                      </AppText>
                    </PressScale>
                  ))}
                </View>
              </View>
            }
            contentContainerStyle={{
              flexGrow: 1,
              paddingVertical: theme.spacing.md,
            }}
          />
        )}

        <View
          style={{
            marginHorizontal: theme.spacing.md,
            marginTop: theme.spacing.xs,
            marginBottom: insets.bottom + theme.spacing.sm,
            borderRadius: 29,
            backgroundColor: theme.colors.surface,
            ...theme.shadows.md,
          }}
        >
          {editing ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.md,
                paddingTop: theme.spacing.md,
                paddingHorizontal: theme.spacing.lg,
              }}
            >
              <View
                style={{
                  width: 3,
                  alignSelf: 'stretch',
                  borderRadius: 2,
                  backgroundColor: theme.colors.primary,
                }}
              />
              <View style={{ flex: 1 }}>
                <AppText variant="caption" color={theme.colors.primary}>
                  {t('chat.editingMessage')}
                </AppText>
                <AppText
                  variant="caption"
                  numberOfLines={1}
                  color={theme.colors.textSecondary}
                >
                  {editing.body}
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('chat.cancelEditing')}
                hitSlop={12}
                onPress={() => {
                  setEditing(null);
                  setDraft('');
                }}
              >
                <AppIcon
                  name="close"
                  size="sm"
                  color={theme.colors.textSecondary}
                />
              </Pressable>
            </View>
          ) : null}

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              padding: 6,
              gap: 4,
            }}
          >
            <PressScale
              accessibilityLabel={t('chat.attachLabel')}
              disabled={sendingMedia || recording}
              onPress={() => setAttachOpen(true)}
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: theme.mode === 'dark' ? '#3A2A55' : '#F0E7FF',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: sendingMedia ? 0.5 : 1,
              }}
            >
              <AppIcon name="plus" color={theme.colors.primary} size="md" />
            </PressScale>
            <TextInput
              ref={inputRef}
              accessibilityLabel={t('chat.inputLabel')}
              value={draft}
              onChangeText={signalTyping}
              placeholder={t('chat.placeholder')}
              placeholderTextColor={theme.colors.textSecondary}
              multiline
              maxLength={4000}
              style={[
                theme.typography.body,
                {
                  flex: 1,
                  minHeight: 46,
                  maxHeight: 126,
                  color: theme.colors.text,
                  paddingHorizontal: theme.spacing.sm,
                  paddingVertical: 11,
                  textAlignVertical: 'center',
                },
              ]}
            />
            {/* Covers the input while recording, so the keyboard stays put. */}
            {recording ? (
              <View
                style={{
                  position: 'absolute',
                  left: 6,
                  right: 58,
                  top: 6,
                  bottom: 6,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.sm,
                  paddingHorizontal: theme.spacing.md,
                  borderRadius: 23,
                  backgroundColor: recordingCancel
                    ? theme.colors.error
                    : theme.mode === 'dark'
                    ? '#3A2A55'
                    : '#F0E7FF',
                }}
              >
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: recordingCancel
                      ? theme.colors.onPrimary
                      : theme.colors.error,
                  }}
                />
                <AppText
                  variant="label"
                  color={
                    recordingCancel ? theme.colors.onPrimary : theme.colors.text
                  }
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatRecordClock(elapsedMs)}
                </AppText>
                <AppText
                  variant="caption"
                  numberOfLines={2}
                  color={
                    recordingCancel
                      ? theme.colors.onPrimary
                      : theme.colors.textSecondary
                  }
                  style={{ flex: 1 }}
                >
                  {recordingCancel
                    ? t('chat.recordingCancel')
                    : t('chat.recordingHint')}
                </AppText>
              </View>
            ) : null}
            {showSend ? (
              <PressScale
                key="send"
                accessibilityLabel={
                  editing ? t('chat.saveEditLabel') : t('chat.sendLabel')
                }
                disabled={!hasDraft}
                onPress={submit}
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  backgroundColor: theme.colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: hasDraft ? 1 : 0.45,
                }}
              >
                <AppIcon
                  name={editing ? 'check' : 'send'}
                  color={theme.colors.onPrimary}
                  size="md"
                  filled={!editing}
                />
              </PressScale>
            ) : (
              <View
                key="mic"
                {...micPanResponder.panHandlers}
                accessible
                accessibilityRole="button"
                accessibilityLabel={t('chat.voiceLabel')}
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: recording
                    ? theme.colors.error
                    : theme.colors.primary,
                  transform: [{ scale: recording ? 1.15 : 1 }],
                }}
              >
                {sendingMedia ? (
                  <ActivityIndicator
                    size="small"
                    color={theme.colors.onPrimary}
                  />
                ) : (
                  <AppIcon
                    name="mic"
                    color={theme.colors.onPrimary}
                    size="md"
                  />
                )}
              </View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>

      <AppModal
        visible={menuFor !== null}
        title={t('chat.optionsTitle')}
        onClose={() => setMenuFor(null)}
      >
        <View style={{ gap: theme.spacing.md }}>
          {menuFor ? (
            <AppText
              variant="body"
              color={theme.colors.textSecondary}
              numberOfLines={3}
            >
              {menuFor.mediaType === 'photo'
                ? t('chat.photoMessage')
                : menuFor.mediaType === 'voice'
                ? t('chat.voiceMessage')
                : menuFor.body}
            </AppText>
          ) : null}
          {menuFor && canEditMessage(menuFor, youId) ? (
            <AppButton
              label={t('chat.editMessage')}
              variant="secondary"
              onPress={startEdit}
            />
          ) : null}
          <AppButton
            label={t('chat.deleteMessage')}
            variant="danger"
            onPress={() => {
              void confirmDelete();
            }}
          />
          <AppButton
            label={t('common.cancel')}
            variant="outline"
            onPress={() => setMenuFor(null)}
          />
        </View>
      </AppModal>

      <AppModal
        visible={attachOpen}
        title={t('chat.attachLabel')}
        onClose={() => setAttachOpen(false)}
      >
        <View style={{ gap: theme.spacing.md }}>
          <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
            {[
              {
                emoji: '📷',
                label: t('snapCapture.takePhoto'),
                tint: theme.mode === 'dark' ? '#4A3220' : '#FFE9CF',
                onPress: onTakePhoto,
              },
              {
                emoji: '🖼️',
                label: t('snapCapture.choosePhoto'),
                tint: theme.mode === 'dark' ? '#3A2A55' : '#EFE5FF',
                onPress: onPickGalleryPhoto,
              },
            ].map(option => (
              <PressScale
                key={option.emoji}
                accessibilityLabel={option.label}
                disabled={sendingMedia}
                onPress={option.onPress}
                containerStyle={{ flex: 1 }}
                style={{
                  minHeight: 116,
                  borderRadius: 24,
                  padding: theme.spacing.md,
                  gap: theme.spacing.sm,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: option.tint,
                }}
              >
                <AppText style={{ fontSize: 32, lineHeight: 42 }}>
                  {option.emoji}
                </AppText>
                <AppText variant="label" align="center">
                  {option.label}
                </AppText>
              </PressScale>
            ))}
          </View>
          <AppButton
            label={t('common.cancel')}
            variant="outline"
            onPress={() => setAttachOpen(false)}
          />
        </View>
      </AppModal>
    </View>
  );
}
