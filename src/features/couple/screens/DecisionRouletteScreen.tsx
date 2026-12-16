import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  AppButton,
  AppIcon,
  AppInput,
  AppModal,
  AppText,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import {
  acceptDecision,
  addDecisionIdea,
  askDecision,
  deleteDecisionIdea,
  resetDecision,
  spinDecision,
} from '../api/decisionApi';
import { DecisionWheel, type WheelChoice } from '../components/DecisionWheel';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import {
  decisionKeys,
  useDecisionSync,
  useDecisionView,
} from '../hooks/useDecide';
import { decideWinnerIndex, type DecideView } from '../model/decision';
import { useCoupleStore } from '../store/useCoupleStore';

const YOU_FILL = '#FF6B6B';
const PARTNER_FILL = '#8E54F8';
const NAME_INK = '#FFF8F2';

type RouletteAction = {
  label: string;
  disabled: boolean;
  onPress: () => void;
  variant: 'primary' | 'secondary' | 'outline';
};

/**
 * Decide: both partners add secret ideas, ask/accept a spin, and the server
 * settles the winner — both phones then animate the same spin and the title
 * is revealed to everyone. Reset follows the same ask/accept ceremony.
 */
export function DecisionRouletteScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const client = useQueryClient();
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  useDecisionSync();
  const viewQuery = useDecisionView();
  const view = viewQuery.data;

  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [spinId, setSpinId] = useState(0);
  const [resetId, setResetId] = useState(0);
  const [target, setTarget] = useState<number | null>(null);
  const [landedRound, setLandedRound] = useState(0);
  const handledRoundRef = useRef<number | null>(null);
  const prevWinnerRef = useRef<string | null>(null);

  const applyView = (next: DecideView) =>
    client.setQueryData(decisionKeys.view, next);
  const invalidate = () =>
    void client.invalidateQueries({ queryKey: decisionKeys.view });

  const addMutation = useMutation({
    mutationFn: addDecisionIdea,
    onSuccess: applyView,
  });
  const deleteMutation = useMutation({
    mutationFn: deleteDecisionIdea,
    onSuccess: applyView,
  });
  const askMutation = useMutation({
    mutationFn: askDecision,
    onSuccess: applyView,
  });
  const acceptMutation = useMutation({
    mutationFn: acceptDecision,
    onSuccess: applyView,
  });
  const spinMutation = useMutation({
    mutationFn: spinDecision,
    onSuccess: applyView,
    onError: invalidate,
  });
  const resetMutation = useMutation({
    mutationFn: resetDecision,
    onSuccess: applyView,
    onError: invalidate,
  });

  const ideas = useMemo(() => view?.ideas ?? [], [view]);
  const choices: WheelChoice[] = useMemo(
    () =>
      ideas.map(idea => ({
        label: idea.mine ? you : partner,
        secret: idea.title ?? undefined,
        fill: idea.mine ? YOU_FILL : PARTNER_FILL,
        ink: NAME_INK,
      })),
    [ideas, you, partner],
  );
  const ready = choices.length >= 2;
  const yours = theme.mode === 'dark' ? '#3A2428' : '#FFF1F0';
  const theirs = theme.mode === 'dark' ? '#2A2440' : '#F6F1FF';
  const ask = view?.ask ?? null;
  const spinRound = view?.spinRound ?? 0;
  const winnerIndex = view ? decideWinnerIndex(view) : -1;
  const winnerIdea = winnerIndex >= 0 ? ideas[winnerIndex] : undefined;
  const winnerChoice = winnerIndex >= 0 ? choices[winnerIndex] : undefined;
  const showWinner = !!winnerIdea && spinRound > 0 && landedRound === spinRound;

  // Every settled round animates on both phones; reopening replays the last
  // settle once so the wheel is already pointing at the current winner.
  useEffect(() => {
    if (!view) {
      return;
    }
    if (handledRoundRef.current === null) {
      handledRoundRef.current = view.spinRound;
      const index = decideWinnerIndex(view);
      if (view.spinRound > 0 && index >= 0) {
        setBusy(true);
        setTarget(index);
        setSpinId(current => current + 1);
      }
      return;
    }
    if (view.spinRound !== handledRoundRef.current) {
      handledRoundRef.current = view.spinRound;
      const index = decideWinnerIndex(view);
      if (index >= 0) {
        setBusy(true);
        setTarget(index);
        setSpinId(current => current + 1);
      }
    }
  }, [view]);

  // A settled reset clears the winner; send the wheel back home.
  useEffect(() => {
    if (prevWinnerRef.current && view && !view.lastWinnerId) {
      setResetId(current => current + 1);
    }
    prevWinnerRef.current = view?.lastWinnerId ?? null;
  }, [view]);

  const decideActions = (): RouletteAction[] => {
    const noop = () => undefined;
    const askSpin = () => askMutation.mutate('spin');
    const askReset = () => askMutation.mutate('reset');
    const accept = () => acceptMutation.mutate();
    const doSpin = () => spinMutation.mutate();
    const doReset = () => resetMutation.mutate();
    const waitingLabel = t('roulette.waitingFor', { partner });
    const acceptLabel = t('roulette.accepts', { partner: you });

    if (busy) {
      return [
        {
          label: t('roulette.spinning'),
          disabled: true,
          onPress: noop,
          variant: 'primary',
        },
        {
          label: t('roulette.askToReset'),
          disabled: false,
          onPress: askReset,
          variant: 'outline',
        },
      ];
    }
    if (ask?.kind === 'spin' && ask.accepted) {
      return [
        {
          label: t('roulette.spin'),
          disabled: !ready,
          onPress: doSpin,
          variant: 'primary',
        },
        {
          label: t('roulette.askToReset'),
          disabled: false,
          onPress: askReset,
          variant: 'outline',
        },
      ];
    }
    if (ask?.kind === 'spin' && !ask.accepted) {
      return ask.byMe
        ? [
            {
              label: waitingLabel,
              disabled: true,
              onPress: noop,
              variant: 'secondary',
            },
            {
              label: t('roulette.askToReset'),
              disabled: false,
              onPress: askReset,
              variant: 'outline',
            },
          ]
        : [
            {
              label: t('roulette.askToReset'),
              disabled: false,
              onPress: askReset,
              variant: 'outline',
            },
            {
              label: acceptLabel,
              disabled: false,
              onPress: accept,
              variant: 'primary',
            },
          ];
    }
    if (ask?.kind === 'reset' && ask.accepted) {
      return [
        {
          label: t('roulette.reset'),
          disabled: false,
          onPress: doReset,
          variant: 'primary',
        },
        {
          label: t('roulette.askToSpin'),
          disabled: true,
          onPress: noop,
          variant: 'outline',
        },
      ];
    }
    if (ask?.kind === 'reset' && !ask.accepted) {
      return ask.byMe
        ? [
            {
              label: waitingLabel,
              disabled: true,
              onPress: noop,
              variant: 'secondary',
            },
            {
              label: t('roulette.spin'),
              disabled: true,
              onPress: noop,
              variant: 'outline',
            },
          ]
        : [
            {
              label: t('roulette.askToSpin'),
              disabled: true,
              onPress: noop,
              variant: 'outline',
            },
            {
              label: acceptLabel,
              disabled: false,
              onPress: accept,
              variant: 'primary',
            },
          ];
    }
    if (showWinner) {
      return [
        {
          label: t('roulette.askToReset'),
          disabled: false,
          onPress: askReset,
          variant: 'primary',
        },
        {
          label: t('roulette.reset'),
          disabled: true,
          onPress: noop,
          variant: 'outline',
        },
      ];
    }
    return [
      {
        label: t('roulette.askToSpin'),
        disabled: !ready,
        onPress: askSpin,
        variant: 'primary',
      },
      {
        label: t('roulette.spin'),
        disabled: true,
        onPress: noop,
        variant: 'outline',
      },
    ];
  };

  const save = () => {
    const title = draft.trim();
    if (title.length === 0) {
      return;
    }
    addMutation.mutate(title, {
      onSuccess: () => {
        setDraft('');
        setAdding(false);
      },
    });
  };

  const askedByName = ask?.byMe ? you : partner;
  const otherName = ask?.byMe ? partner : you;
  const acceptorName = ask?.byMe ? partner : you;

  return (
    <PlayFrame kicker={t('play.segments.fun')} title={t('roulette.frameTitle')}>
      <AppText variant="body" color={theme.colors.textSecondary}>
        {t('roulette.intro')}
      </AppText>
      {!view ? (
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
      ) : (
        <>
          {ready ? (
            <DecisionWheel
              choices={choices}
              spinId={spinId}
              resetId={resetId}
              targetIndex={target}
              onLand={() => {
                setBusy(false);
                setLandedRound(spinRound);
              }}
            />
          ) : (
            <SoftCard>
              <AppText variant="label">{t('roulette.addOneMore')}</AppText>
              <AppText color={theme.colors.textSecondary}>
                {t('roulette.needsTwo')}
              </AppText>
            </SoftCard>
          )}
          {ask ? (
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {ask.accepted
                ? t('roulette.acceptedOn', {
                    partner: acceptorName,
                    action:
                      ask.kind === 'reset'
                        ? t('roulette.reset')
                        : t('roulette.spin'),
                  })
                : t('roulette.askedLine', {
                    askedBy: askedByName,
                    partner: otherName,
                    action:
                      ask.kind === 'reset'
                        ? t('roulette.actionReset')
                        : t('roulette.actionSpin'),
                  })}
            </AppText>
          ) : null}
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            {decideActions().map(action => (
              <View key={action.label} style={{ flex: 1 }}>
                <AppButton
                  label={action.label}
                  variant={action.variant}
                  disabled={action.disabled}
                  onPress={action.onPress}
                />
              </View>
            ))}
          </View>
          {showWinner && winnerIdea && winnerChoice ? (
            <SoftCard style={{ backgroundColor: winnerChoice.fill }}>
              <AppText variant="caption" color={winnerChoice.ink}>
                {t('roulette.winnerCaption', { label: winnerChoice.label })}
              </AppText>
              <AppText
                variant="headline"
                color={winnerChoice.ink}
                accessibilityLiveRegion="polite"
              >
                {winnerIdea.title ?? winnerChoice.label}
              </AppText>
            </SoftCard>
          ) : null}
          {ideas.map(idea => {
            const showTitle = idea.mine || idea.revealed;
            const caption = !showTitle
              ? t('roulette.hiddenFromYou')
              : idea.mine && !idea.revealed
              ? t('roulette.onlyYouCaption', { name: you })
              : t('roulette.bothSeeCaption', {
                  name: idea.mine ? you : partner,
                });
            return (
              <View
                key={idea.id}
                style={{
                  minHeight: 56,
                  justifyContent: 'center',
                  padding: theme.spacing.md,
                  borderRadius: theme.radius.lg,
                  backgroundColor: idea.mine ? yours : theirs,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <View style={{ flex: 1 }}>
                  <AppText variant="label">
                    {showTitle ? idea.title ?? '' : idea.mine ? you : partner}
                  </AppText>
                  <AppText variant="caption" color={theme.colors.textSecondary}>
                    {caption}
                  </AppText>
                </View>
                {idea.mine ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('common.delete')}
                    hitSlop={10}
                    disabled={busy || deleteMutation.isPending}
                    onPress={() => deleteMutation.mutate(idea.id)}
                    style={{ padding: theme.spacing.xs }}
                  >
                    <AppIcon
                      name="close"
                      size="sm"
                      color={theme.colors.textSecondary}
                    />
                  </Pressable>
                ) : null}
              </View>
            );
          })}
          <AppButton
            label={t('roulette.addIdea')}
            variant="outline"
            disabled={busy}
            onPress={() => setAdding(true)}
          />
        </>
      )}
      <AppModal
        visible={adding}
        title={t('roulette.newIdeaModal')}
        onClose={() => setAdding(false)}
      >
        <AppInput
          label={t('roulette.ideaField')}
          value={draft}
          onChangeText={setDraft}
          helperText={t('roulette.ideaHelper')}
        />
        <AppButton
          label={t('common.save')}
          disabled={addMutation.isPending}
          onPress={save}
        />
      </AppModal>
    </PlayFrame>
  );
}
