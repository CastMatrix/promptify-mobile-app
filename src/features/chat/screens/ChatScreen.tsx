import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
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
import { formatClockTime } from '../../../localization/formatting';
import { initials } from '../../couple/model/initials';
import { usePartnerHome } from '../../vinyl/hooks/useVinylRecords';
import {
  emitChatTyping,
  useChatMessages,
  useChatSummary,
} from '../hooks/useChat';
import { captureSnapPhoto } from '../../couple/media/pickSnap';
import { uploadSnapMedia } from '../../couple/api/coupleApi';
import { SnapVoicePill } from '../../couple/components/SnapVoicePill';
import { pickPhoto } from '../../vinyl/media/pickPhoto';
import {
  voiceRecorder,
  VOICE_CONTENT_TYPE,
} from '../../vinyl/audio/voiceRecorder';
import {
  canEditMessage,
  tickState,
  withDateSeparators,
  type ChatRow,
} from '../model/chat';
import type { ChatMessage } from '../model/types';

type DisplayRow = ChatRow | { kind: 'typing'; key: string };

const READ_TICK_COLOR = '#53BDEB';

function formatRecordClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function ChatScreen() {
  const theme = useTheme();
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
    const display = withDateSeparators(messages) as DisplayRow[];
    if (partnerTyping) {
      display.push({ kind: 'typing', key: 'typing' });
    }
    return display.reverse();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- locale-reactive memo, see above
  }, [messages, partnerTyping, i18n.language]);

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
      return (
        <View
          style={{ alignItems: 'center', marginVertical: theme.spacing.sm }}
        >
          <View
            style={{
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radius.md,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.xs,
            }}
          >
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {item.label}
            </AppText>
          </View>
        </View>
      );
    }
    if (item.kind === 'typing') {
      return (
        <View
          style={{
            paddingHorizontal: theme.spacing.md,
            marginBottom: theme.spacing.xs,
          }}
        >
          <View
            style={{
              alignSelf: 'flex-start',
              backgroundColor: theme.colors.surface,
              borderWidth: 1,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
              borderBottomLeftRadius: 4,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
            }}
          >
            <AppText variant="body" color={theme.colors.textSecondary}>
              …
            </AppText>
          </View>
        </View>
      );
    }
    const message = item.message;
    const mine = message.senderId === youId;
    const ticks = tickState(message, youId);
    const spokenBody =
      message.mediaType === 'photo'
        ? t('chat.photoMessage')
        : message.mediaType === 'voice'
        ? t('chat.voiceMessage')
        : message.body;
    return (
      <View
        style={{
          alignItems: mine ? 'flex-end' : 'flex-start',
          paddingHorizontal: theme.spacing.md,
          marginBottom: theme.spacing.xs,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            message.deleted
              ? t('chat.deletedLabel')
              : mine
              ? t('chat.youSaid', { body: spokenBody })
              : t('chat.partnerSaid', { name: partnerName, body: spokenBody })
          }
          disabled={!mine || message.deleted}
          onLongPress={() => openMenu(message)}
          onPress={() => {
            if (message.failed) {
              void resend(message);
            }
          }}
          style={{
            maxWidth: '80%',
            backgroundColor: mine ? theme.colors.primary : theme.colors.surface,
            borderWidth: mine ? 0 : 1,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.lg,
            borderBottomRightRadius: mine ? 4 : theme.radius.lg,
            borderBottomLeftRadius: mine ? theme.radius.lg : 4,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
            gap: 2,
          }}
        >
          {message.deleted ? (
            <AppText
              variant="body"
              color={theme.colors.textSecondary}
              style={{ fontStyle: 'italic' }}
            >
              {t('chat.deletedMessage')}
            </AppText>
          ) : (
            <>
              {message.mediaType === 'photo' && message.mediaUrl ? (
                <Image
                  source={{ uri: message.mediaUrl }}
                  style={{
                    width: 200,
                    height: 200,
                    borderRadius: theme.radius.md,
                    marginBottom: message.body ? theme.spacing.sm : 0,
                  }}
                  resizeMode="cover"
                />
              ) : null}
              {message.mediaType === 'voice' && message.mediaUrl ? (
                <View
                  style={{
                    width: 210,
                    marginBottom: message.body ? theme.spacing.sm : 0,
                  }}
                >
                  <SnapVoicePill
                    uri={message.mediaUrl}
                    durationMs={message.voiceDurationMs ?? 0}
                    waveform={[]}
                    inkColor={mine ? theme.colors.onPrimary : theme.colors.text}
                  />
                </View>
              ) : null}
              {message.body ? (
                <AppText
                  variant="body"
                  color={mine ? theme.colors.onPrimary : theme.colors.text}
                >
                  {message.body}
                </AppText>
              ) : null}
            </>
          )}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              alignSelf: mine ? 'flex-end' : 'flex-start',
            }}
          >
            {message.edited && !message.deleted ? (
              <AppText
                variant="caption"
                color={
                  mine ? 'rgba(255,255,255,0.75)' : theme.colors.textSecondary
                }
              >
                {t('chat.edited')}
              </AppText>
            ) : null}
            <AppText
              variant="caption"
              color={
                mine ? 'rgba(255,255,255,0.75)' : theme.colors.textSecondary
              }
            >
              {formatClockTime(message.createdAt)}
            </AppText>
            {mine && !message.deleted ? (
              <AppText
                variant="caption"
                color={
                  ticks === 'read' ? READ_TICK_COLOR : 'rgba(255,255,255,0.75)'
                }
              >
                {ticks === 'read' || ticks === 'delivered' ? '✓✓' : '✓'}
              </AppText>
            ) : null}
          </View>
        </Pressable>
        {message.failed ? (
          <AppText
            variant="caption"
            color={theme.colors.error}
            style={{ marginTop: 2 }}
          >
            {t('chat.failedRetry')}
          </AppText>
        ) : null}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View
        style={{
          paddingTop: insets.top + theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          paddingBottom: theme.spacing.sm,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          backgroundColor: theme.colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: theme.colors.border,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('chat.backLabel')}
          onPress={() => navigation.navigate('Today')}
          hitSlop={12}
        >
          <AppText variant="title">←</AppText>
        </Pressable>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: theme.colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText variant="label" color={theme.colors.onPrimary}>
            {initials(partnerName)}
          </AppText>
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="title" numberOfLines={1}>
            {partnerName}
          </AppText>
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {subtitle}
          </AppText>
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
            data={rows}
            keyExtractor={item => item.key}
            renderItem={renderRow}
            inverted
            onScroll={event => {
              isAtBottomRef.current = event.nativeEvent.contentOffset.y < 80;
            }}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
            onEndReached={() => {
              if (hasOlder) {
                fetchOlder();
              }
            }}
            onEndReachedThreshold={0.1}
            ListHeaderComponent={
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
                  gap: theme.spacing.sm,
                }}
              >
                <AppText variant="title" align="center">
                  {t('chat.emptyTitle', { name: partnerName })}
                </AppText>
                <AppText
                  variant="body"
                  color={theme.colors.textSecondary}
                  align="center"
                >
                  {t('chat.emptyBody')}
                </AppText>
              </View>
            }
            contentContainerStyle={{ paddingVertical: theme.spacing.md }}
          />
        )}

        {editing ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.xs,
              gap: theme.spacing.sm,
            }}
          >
            <AppText
              variant="caption"
              color={theme.colors.textSecondary}
              style={{ flex: 1 }}
            >
              {t('chat.editingMessage')}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('chat.cancelEditing')}
              hitSlop={8}
              onPress={() => {
                setEditing(null);
                setDraft('');
              }}
            >
              <AppText variant="label">✕</AppText>
            </Pressable>
          </View>
        ) : null}

        {recording ? (
          <View
            style={{
              paddingHorizontal: theme.spacing.md,
              paddingBottom: theme.spacing.sm,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.sm,
                backgroundColor: recordingCancel
                  ? theme.colors.error
                  : theme.colors.surface,
                borderWidth: 1,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.xl,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.sm,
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
                variant="body"
                color={
                  recordingCancel ? theme.colors.onPrimary : theme.colors.text
                }
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {formatRecordClock(elapsedMs)}
              </AppText>
              <AppText
                variant="caption"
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
          </View>
        ) : null}

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: theme.spacing.sm,
            paddingHorizontal: theme.spacing.md,
            paddingTop: theme.spacing.sm,
            paddingBottom: insets.bottom + theme.spacing.sm,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('chat.attachLabel')}
            disabled={sendingMedia || recording}
            onPress={() => setAttachOpen(true)}
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              backgroundColor: theme.colors.surface,
              borderWidth: 1,
              borderColor: theme.colors.border,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: sendingMedia || recording ? 0.45 : 1,
            }}
          >
            <AppIcon name="plus" color={theme.colors.text} size="md" />
          </Pressable>
          <View style={{ flex: 1, position: 'relative' }}>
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
                  maxHeight: 120,
                  color: theme.colors.text,
                  backgroundColor: theme.colors.inputBackground,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.xl,
                  paddingHorizontal: theme.spacing.lg,
                  paddingRight: 54,
                  paddingVertical: theme.spacing.sm,
                },
              ]}
            />
            <View
              {...micPanResponder.panHandlers}
              accessibilityRole="button"
              accessibilityLabel={t('chat.voiceLabel')}
              style={{
                position: 'absolute',
                right: 6,
                bottom: 6,
                width: 38,
                height: 38,
                borderRadius: 19,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: recording ? theme.colors.error : 'transparent',
              }}
            >
              <AppIcon
                name="mic"
                color={
                  recording
                    ? theme.colors.onPrimary
                    : theme.colors.textSecondary
                }
                size="md"
              />
              {sendingMedia ? (
                <ActivityIndicator
                  size="small"
                  color={theme.colors.primary}
                  style={{ position: 'absolute' }}
                />
              ) : null}
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              editing ? t('chat.saveEditLabel') : t('chat.sendLabel')
            }
            disabled={draft.trim().length === 0}
            onPress={submit}
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              backgroundColor: theme.colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: draft.trim().length === 0 ? 0.45 : 1,
            }}
          >
            <AppIcon
              name="send"
              color={theme.colors.onPrimary}
              size="md"
              filled
            />
          </Pressable>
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
          <AppButton
            label={t('snapCapture.takePhoto')}
            variant="secondary"
            disabled={sendingMedia}
            onPress={onTakePhoto}
          />
          <AppButton
            label={t('snapCapture.choosePhoto')}
            variant="secondary"
            disabled={sendingMedia}
            onPress={onPickGalleryPhoto}
          />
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
