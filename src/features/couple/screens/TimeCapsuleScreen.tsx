import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  AppButton,
  AppIcon,
  AppText,
  Screen,
  useConfirm,
  useToast,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { Dimensions as UiDimensions } from '../../../design-system/tokens/dimensions';
import { AppError, toUserMessage } from '../../../core/errors/AppError';
import LottieView from 'lottie-react-native';

import { CapsuleMail } from '../components/CapsuleMail';
import {
  CapsuleFilterTabs,
  CapsuleTimeline,
  type CapsuleListTab,
} from '../components/CapsuleTimeline';
import { CreateCapsuleFlow } from '../components/CreateCapsuleFlow';
import { PlayFrame } from '../components/PlayFrame';
import { QaBackdrop } from '../components/QaBackdrop';
import { SoftCard } from '../components/SoftCard';
import { deleteCapsule, openCapsule } from '../api/capsuleApi';
import {
  capsuleDaysRemaining,
  type CapsuleViewItem,
  type CapsulesView,
} from '../model/capsule';
import {
  capsuleKeys,
  useCapsuleSync,
  useCapsulesView,
} from '../hooks/useCapsules';
import { useCoupleStore } from '../store/useCoupleStore';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';

const LETTER_ART = require('../assets/lottie/letter.json');

function formatDay(when: Date, language: string): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(
    when,
  );
}

function unlockDateLabel(item: CapsuleViewItem, language: string): string {
  const when = new Date(item.unlockAt);
  if (!Number.isFinite(when.getTime())) {
    return '';
  }
  return formatDay(when, language);
}

function errorText(error: unknown): string {
  return error instanceof AppError
    ? toUserMessage(error)
    : 'Could not reach the server. Try again.';
}

export function TimeCapsuleScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const partner = useCoupleStore(state => state.partner);
  const reducedMotion = useReducedMotion();

  useCapsuleSync();
  const viewQuery = useCapsulesView();
  const capsules = viewQuery.data?.capsules ?? [];

  const applyView = (next: CapsulesView) =>
    queryClient.setQueryData(capsuleKeys.view, next);
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: capsuleKeys.view });

  const openMutation = useMutation({
    mutationFn: openCapsule,
    onSuccess: applyView,
    onError: invalidate,
  });
  const deleteMutation = useMutation({
    mutationFn: deleteCapsule,
    onSuccess: view => {
      applyView(view);
      setOpenId(null);
    },
    onError: error => {
      invalidate();
      toast.show(errorText(error));
    },
  });

  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState<CapsuleListTab>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const opened = capsules.find(item => item.id === openId) ?? null;
  const visibleCapsules = capsules
    .filter(item => {
      if (tab === 'locked') {
        return !item.unlocked;
      }
      if (tab === 'unlocked') {
        return item.unlocked;
      }
      return true;
    })
    .slice()
    .sort((a, b) => Date.parse(a.unlockAt) - Date.parse(b.unlockAt));

  const stampOpened = (item: CapsuleViewItem) => {
    if (item.unlocked && !item.openedAt) {
      openMutation.mutate(item.id);
    }
  };

  const confirmDelete = async (item: CapsuleViewItem) => {
    const agreed = await confirm({
      title: t('capsule.deleteTitle'),
      message: t('capsule.deleteMessage'),
      confirmLabel: t('capsule.deleteAction'),
      destructive: true,
    });
    if (agreed) {
      deleteMutation.mutate(item.id);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!openId) {
      return;
    }
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        setOpenId(null);
        return true;
      },
    );
    return () => subscription.remove();
  }, [openId]);

  if (creating) {
    return (
      <CreateCapsuleFlow partner={partner} onClose={() => setCreating(false)} />
    );
  }

  if (opened) {
    return (
      <Screen
        scroll={false}
        edges={['top', 'left', 'right', 'bottom']}
        backdrop={<QaBackdrop />}
        style={{ flex: 1 }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.goBack')}
            onPress={() => setOpenId(null)}
            style={{
              minWidth: UiDimensions.touchTarget,
              minHeight: UiDimensions.touchTarget,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon name="chevronLeft" size="lg" color={theme.colors.text} />
          </Pressable>
          <AppText variant="title" style={{ flex: 1 }} numberOfLines={1}>
            {opened.title}
          </AppText>
          {opened.mine ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('capsule.deleteAction')}
              disabled={deleteMutation.isPending}
              onPress={() => {
                void confirmDelete(opened);
              }}
              style={{
                minWidth: UiDimensions.touchTarget,
                minHeight: UiDimensions.touchTarget,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: deleteMutation.isPending ? 0.4 : 1,
              }}
            >
              <AppIcon name="trash" size="lg" color={theme.colors.danger} />
            </Pressable>
          ) : (
            <View
              style={{
                minWidth: UiDimensions.touchTarget,
                minHeight: UiDimensions.touchTarget,
              }}
            />
          )}
        </View>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingBottom: theme.spacing.xxl,
          }}
          showsVerticalScrollIndicator={false}
        >
          <CapsuleMail
            capsule={opened}
            partner={partner}
            unlockDateLabel={unlockDateLabel(opened, i18n.language)}
            daysRemaining={capsuleDaysRemaining(opened, nowMs)}
            onOpened={() => stampOpened(opened)}
          />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <PlayFrame
      kicker={t('play.segments.dates')}
      title={t('play.tiles.timeCapsules.title')}
    >
      {!viewQuery.data ? (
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
        </SoftCard>
      ) : capsules.length === 0 ? (
        <View
          style={{
            alignItems: 'center',
            paddingVertical: theme.spacing.xxl,
            gap: theme.spacing.md,
          }}
        >
          <LottieView
            source={LETTER_ART}
            autoPlay={!reducedMotion}
            loop={!reducedMotion}
            progress={reducedMotion ? 0.6 : undefined}
            style={{ width: 120, height: 120 }}
          />
          <AppText variant="title" align="center">
            {t('capsule.emptyTitle')}
          </AppText>
          <AppText color={theme.colors.textSecondary} align="center">
            {t('capsule.emptyBody')}
          </AppText>
          <AppButton
            label={t('capsule.createTitle')}
            onPress={() => setCreating(true)}
          />
        </View>
      ) : (
        <>
          <CapsuleFilterTabs tab={tab} onChange={setTab} />
          {visibleCapsules.length === 0 ? (
            <SoftCard>
              <AppText color={theme.colors.textSecondary}>
                {tab === 'locked'
                  ? t('capsule.emptyLocked')
                  : t('capsule.emptyUnlocked')}
              </AppText>
            </SoftCard>
          ) : (
            <CapsuleTimeline
              items={visibleCapsules}
              partner={partner}
              nowMs={nowMs}
              language={i18n.language}
              onOpen={setOpenId}
            />
          )}
          <AppButton
            label={t('capsule.createTitle')}
            onPress={() => setCreating(true)}
          />
        </>
      )}
    </PlayFrame>
  );
}
